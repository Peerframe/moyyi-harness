import { randomBytes } from "node:crypto";
import {
  existsSync,
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  renameSync,
  writeFileSync,
} from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import type {
  ActionDigest,
  EffectId,
  Plugin,
  RunId,
  RunOutcome,
  RuntimeEvent,
  SessionId,
} from "../contracts/index.ts";
import { configureCliHost, loadCliHost } from "../runtime/cli-host.ts";
import { createRuntime, type Runtime, type RuntimeOptions } from "../runtime/index.ts";
import type { BridgeMessage, FailureCode, WindowMessage } from "./protocol.ts";

/** Paid requests per turn unless the owner's host file sets its own limit. */
export const DEFAULT_REQUESTS = 30;
/** Waiting for an approval counts as run time, so spending is bounded by requests, not time. */
const TURN_TIMEOUT_MS = 24 * 60 * 60 * 1000;
const RESULT_LIMIT = 8000;

export const bridgeHome = () => join(homedir(), ".moyyi-harness");

type Start = Extract<WindowMessage, { type: "start" }>;

export interface BridgeStatus {
  readonly ready: boolean;
  readonly reason?: "missing" | "invalid";
  readonly provider?: string;
  readonly model?: string;
  readonly requests?: number;
}

/** Reads the owner's host file. It never touches a credential or the network. */
export async function bridgeStatus(home: string): Promise<BridgeStatus> {
  const file = join(home, "host.mjs");
  if (!existsSync(file)) return { ready: false, reason: "missing" };
  try {
    const host = await loadCliHost(file);
    if (!host.model) return { ready: false, reason: "invalid" };
    return {
      ready: true,
      provider: host.model.provider,
      model: host.model.model,
      requests: host.limits?.maxModelRequests ?? DEFAULT_REQUESTS,
    };
  } catch {
    // Trusted configuration can throw secrets; report only that it does not load.
    return { ready: false, reason: "invalid" };
  }
}

/** Each conversation has its own private store, so several can run at the same time. */
interface SessionFile {
  readonly session: string;
  readonly workspace: string;
}
const KEY = /^[a-f0-9]{32}$/;

function sessionsDirectory(home: string): string {
  const directory = join(home, "sessions");
  mkdirSync(directory, { recursive: true, mode: 0o700 });
  const stat = lstatSync(directory);
  if (!stat.isDirectory() || stat.isSymbolicLink()) throw Error("Invalid sessions directory");
  return directory;
}

function readSession(directory: string, key: string): SessionFile | null {
  if (!KEY.test(key)) return null;
  try {
    const value = JSON.parse(readFileSync(join(directory, `${key}.json`), "utf8"));
    return typeof value?.session === "string" && typeof value?.workspace === "string"
      ? value
      : null;
  } catch {
    return null;
  }
}

function writeSession(directory: string, key: string, value: SessionFile): void {
  const file = join(directory, `${key}.json`);
  writeFileSync(`${file}.new`, JSON.stringify(value), { mode: 0o600 });
  renameSync(`${file}.new`, file);
}

const windowGuidance = (note: string): Plugin => ({
  name: "window-guidance",
  apiVersion: 1,
  setup(host) {
    host.registerContextSource({
      id: "window-guidance",
      async collect() {
        return [
          {
            id: "window-guidance",
            stability: "static",
            content: [{ type: "text", text: note }],
          },
        ];
      },
    });
  },
});

async function optionsFor(host: RuntimeOptions, start: Start, workspace: string, data: string) {
  if (host.store || host.policy) throw Error("The window needs its own store and policy");
  const write = start.permission !== "view";
  const configured = await configureCliHost(
    host,
    {
      workspaceRoot: workspace,
      allowWrite: write,
      allowShellWrite: write,
      ...(write ? { shellToolchain: "node" as const } : {}),
      autoCompact: true,
      maxRequests: host.limits?.maxModelRequests ?? DEFAULT_REQUESTS,
      timeoutSeconds: TURN_TIMEOUT_MS / 1000,
    },
    false,
  );
  return {
    ...configured,
    dataDirectory: data,
    plugins: [
      ...(configured.plugins ?? []),
      ...(start.note ? [{ plugin: windowGuidance(start.note) }] : []),
    ],
    ...(start.tools
      ? {
          mcp: {
            servers: [
              ...(configured.mcp?.servers ?? []),
              // The window decides and asks for these calls itself, and may wait for its user.
              { name: "moyyi", ...start.tools, approval: "allow" as const, timeoutMs: 600_000 },
            ],
          },
        }
      : {}),
  } satisfies RuntimeOptions;
}

const clip = (text: string) =>
  text.length > RESULT_LIMIT ? `${text.slice(0, RESULT_LIMIT)}\n…` : text;

function parsed(text: string | undefined): Record<string, unknown> {
  try {
    const value = JSON.parse(text ?? "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch {
    return {};
  }
}

function failure(outcome: RunOutcome): { code: FailureCode; detail: string } | null {
  if (outcome.kind === "completed" || outcome.kind === "cancelled") return null;
  if (outcome.kind === "budget_exhausted") return { code: "limit", detail: outcome.budget };
  const detail = outcome.reason;
  const code: FailureCode = /balance is unavailable/i.test(detail)
    ? "balance"
    : /HTTP 40[13]\b|credential/i.test(detail)
      ? "auth"
      : /HTTP (429|5\d\d)\b|rate|overloaded/i.test(detail)
        ? "busy"
        : "other";
  return { code, detail };
}

/**
 * One turn. Every write and command is reported as an `ask` and waits for the window's `answer`;
 * the window shows it to the user or, where the chosen permission allows, answers at once. In
 * `view` no write or command grant exists, so the policy denies every such call unasked.
 */
export class Bridge {
  readonly #home: string;
  readonly #emit: (message: BridgeMessage) => void;
  #runtime: Runtime | undefined;
  #session: SessionId | undefined;
  #run: RunId | undefined;
  #heard = 0;
  /** Repeats the latest end, for a message counted just after its run had finished. */
  #last: () => void = () => {};
  #streamed = false;
  #over = false;
  #stopped = false;
  #usage = { requests: 0, inputTokens: 0, outputTokens: 0 };
  readonly #asks = new Map<string, ActionDigest>();
  readonly #effects = new Map<string, { call: string; tool: string }>();
  /** Runs a command at a time, so a message sent while the turn ends is never dropped. */
  #queue: Promise<void> = Promise.resolve();

  constructor(home: string, emit: (message: BridgeMessage) => void) {
    this.#home = home;
    this.#emit = emit;
  }

  get over(): boolean {
    return this.#over;
  }

  receive(message: WindowMessage): Promise<void> {
    // Stop and answers must not wait behind a start or message that is still in progress.
    if (message.type === "stop") return this.#stop();
    if (message.type === "answer") return this.#answer(message.id, message.allow);
    this.#queue = this.#queue.then(() =>
      message.type === "start" ? this.#start(message) : this.#say(message.text),
    );
    return this.#queue;
  }

  async close(): Promise<void> {
    this.#over = true;
    await this.#runtime?.close();
  }

  #end(outcome: "completed" | "cancelled" | "failed", code?: FailureCode, detail?: string): void {
    if (this.#over) return;
    this.#last = () => this.#end(outcome, code, detail);
    this.#emit({
      type: "done",
      heard: this.#heard,
      outcome,
      ...(code ? { code } : {}),
      ...(detail ? { detail } : {}),
    });
  }

  async #start(start: Start): Promise<void> {
    if (this.#runtime) return this.#end("failed", "setup", "Already started");
    let workspace: string;
    let key: string;
    let known: SessionFile | null = null;
    let directory: string;
    try {
      workspace = realpathSync(start.workspace);
      directory = sessionsDirectory(this.#home);
      key = start.resume ?? randomBytes(16).toString("hex");
      if (start.resume !== undefined) {
        known = readSession(directory, start.resume);
        // Grants are bound to the recorded workspace; a moved folder starts a new session.
        if (known?.workspace !== workspace) return this.#end("failed", "lost");
      }
      const host = await loadCliHost(join(this.#home, "host.mjs"));
      this.#runtime = await createRuntime(
        await optionsFor(host, start, workspace, join(directory, key)),
      );
      const broken = this.#runtime.plugins.find((plugin) => plugin.state === "failed");
      if (broken) return this.#end("failed", "setup", `Plugin ${broken.name} did not load`);
      if (this.#stopped) return this.#end("cancelled");
      this.#runtime.subscribe((event) => this.#observe(event));
      await this.#runtime.send(
        known
          ? { type: "session.load", sessionId: known.session as SessionId }
          : { type: "session.create", workspaceRoot: workspace },
      );
      if (!this.#session) return this.#end("failed", known ? "lost" : "setup");
      if (!known) writeSession(directory, key, { session: this.#session, workspace });
      this.#emit({
        type: "ready",
        session: key,
        model: host.model?.model ?? "",
        limit: host.limits?.maxModelRequests ?? DEFAULT_REQUESTS,
      });
    } catch {
      return this.#end("failed", "setup", "The host file, workspace or private data is not usable");
    }
    await this.#begin(start.text);
  }

  async #begin(text: string): Promise<void> {
    if (this.#stopped) return this.#end("cancelled");
    await this.#runtime?.send({
      type: "run.start",
      sessionId: this.#session as SessionId,
      input: [{ type: "text", text }],
    });
    if (!this.#run) this.#end("failed", "other", "The message was not accepted");
  }

  async #say(text: string): Promise<void> {
    if (!this.#runtime || !this.#session || this.#over || this.#stopped) {
      this.#heard++;
      if (!this.#run) this.#last();
      return;
    }
    if (this.#run) {
      let refused = false;
      const off = this.#runtime.subscribe((event) => {
        if (event.type === "command.rejected" && event.command === "run.steer") refused = true;
      });
      await this.#runtime.send({
        type: "run.steer",
        runId: this.#run,
        input: [{ type: "text", text }],
      });
      off();
      if (!refused) {
        this.#heard++;
        if (!this.#run) this.#last();
        return;
      }
      // The run was already finishing; the message becomes the next run.
      await this.#runtime.idle();
    }
    this.#heard++;
    await this.#begin(text);
  }

  async #answer(id: string, allow: boolean): Promise<void> {
    const digest = this.#asks.get(id);
    if (!digest || !this.#asks.delete(id)) return;
    await this.#runtime?.send({
      type: "approval.respond",
      effectId: id as EffectId,
      digest,
      decision: allow ? "approve" : "deny",
    });
  }

  async #stop(): Promise<void> {
    this.#stopped = true;
    if (this.#run) await this.#runtime?.send({ type: "run.cancel", runId: this.#run });
    else if (this.#session) this.#end("cancelled");
  }

  #observe(event: RuntimeEvent): void {
    switch (event.type) {
      case "session.ready":
        this.#session = event.sessionId;
        break;
      case "run.started":
        this.#run = event.runId;
        this.#streamed = false;
        break;
      case "assistant.delta":
        if (!this.#streamed) this.#emit({ type: "block" });
        this.#streamed = true;
        this.#emit({ type: "text", text: event.text });
        break;
      case "entry.appended":
        // Loading a session replays its recorded entries; only this turn's run is new.
        if (this.#run && event.entry.runId === this.#run) this.#entry(event.entry.body);
        break;
      case "effect.updated": {
        const { id, callId, tool, state } = event.effect;
        this.#effects.set(id, { call: callId, tool });
        if (state !== "awaiting_approval" && state !== "approved" && this.#asks.delete(id))
          this.#emit({ type: "unask", id });
        break;
      }
      case "approval.requested": {
        const effect = this.#effects.get(event.effectId);
        this.#asks.set(event.effectId, event.digest);
        this.#emit({
          type: "ask",
          id: event.effectId,
          tool: effect?.tool ?? "",
          call: effect?.call ?? "",
          summary: event.summary,
          detail: parsed(event.preview),
        });
        break;
      }
      case "run.finished": {
        if (event.runId !== this.#run) break;
        this.#run = undefined;
        const failed = failure(event.outcome);
        if (failed) this.#end("failed", failed.code, failed.detail);
        else this.#end(event.outcome.kind === "cancelled" ? "cancelled" : "completed");
        break;
      }
      default:
    }
  }

  #entry(body: Extract<RuntimeEvent, { type: "entry.appended" }>["entry"]["body"]): void {
    if (body.kind === "assistant_message") {
      for (const part of body.content) {
        if ((part.type === "text" || part.type === "refusal") && !this.#streamed) {
          this.#emit({ type: "block" });
          this.#emit({ type: "text", text: part.text });
        } else if (part.type === "tool_call")
          this.#emit({
            type: "tool",
            id: part.callId,
            name: part.name,
            args: parsed(part.rawArguments),
          });
      }
      this.#streamed = false;
      this.#usage = {
        requests: this.#usage.requests + 1,
        inputTokens: this.#usage.inputTokens + (body.usage.inputTokens ?? 0),
        outputTokens: this.#usage.outputTokens + (body.usage.outputTokens ?? 0),
      };
      this.#emit({ type: "usage", ...this.#usage });
    } else if (body.kind === "tool_results")
      for (const result of body.results)
        this.#emit({
          type: "result",
          id: result.callId,
          status: result.status,
          text: clip(
            result.content.map((part) => (part.type === "text" ? part.text : "")).join("\n"),
          ),
        });
  }
}
