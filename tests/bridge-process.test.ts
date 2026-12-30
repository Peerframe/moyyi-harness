import { type ChildProcess, spawn } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { afterAll, describe, expect, it } from "vitest";
import type { BridgeMessage, WindowMessage } from "../src/bridge/protocol.ts";
import { parseWindowMessage } from "../src/bridge/protocol.ts";

const main = join(import.meta.dirname, "../src/bridge/main.ts");
const cleanups: (() => void)[] = [];
afterAll(() => {
  for (const cleanup of cleanups.splice(0).reverse()) cleanup();
});

/**
 * The model is a function of the last user text, in a host file like the owner's. The process,
 * store, permissions and sandbox are real; nothing reaches a network or a credential.
 */
const host = `
const usage = { status: "final", inputTokens: 100, outputTokens: 10, cacheReadTokens: 0, cacheWriteTokens: 0, reasoningTokens: 0 };
const origin = { provider: "fake", model: "fake-model" };
let n = 0;
const text = (m) => m.content.filter((p) => p.type === "text" && !p.text.startsWith("Runtime notice")).map((p) => p.text).join("\\n").split("\\nRuntime notice")[0];
async function* stream(request, signal) {
  const users = request.messages.filter((m) => m.role === "user" && text(m).trim());
  const at = request.messages.lastIndexOf(users.at(-1)), said = text(users.at(-1));
  const used = request.messages.slice(at).flatMap((m) => m.content).filter((p) => p.type === "tool_result").length;
  const say = async function* (t) {
    yield { type: "text_delta", index: 0, text: t.slice(0, 2) };
    yield { type: "text_delta", index: 0, text: t.slice(2) };
    yield { type: "part_completed", index: 0, part: { type: "text", text: t } };
    yield { type: "completed", stopReason: "end_turn", providerStopReason: null, usage };
  };
  const call = async function* (name, args) {
    const id = "call_" + process.pid + "_" + n++;
    yield { type: "part_completed", index: 0, part: { type: "tool_call", callId: id, providerCallId: id, providerItemId: null, name, rawArguments: JSON.stringify(args), argumentsSource: "verbatim" } };
    yield { type: "completed", stopReason: "tool_use", providerStopReason: null, usage };
  };
  if (/slow/.test(said)) await new Promise((r) => { const t = setTimeout(r, 1500); signal.addEventListener("abort", () => { clearTimeout(t); r(); }, { once: true }); });
  if (signal.aborted) return yield { type: "error", error: { kind: "cancelled", message: "aborted", partialOutput: false, usage } };
  if (/balance/.test(said)) return yield { type: "error", error: { kind: "auth", message: "DeepSeek account balance is unavailable", partialOutput: false, usage } };
  if (/badkey/.test(said)) return yield { type: "error", error: { kind: "auth", message: "DeepSeek HTTP 401", partialOutput: false, usage } };
  if (said.includes("literal catalog")) return yield* say(JSON.stringify({system:request.system,tools:request.tools}));
  if (said.includes("mkdir intended")) {
    if (!used && !said.includes("batch")) return yield* call("shell",{command:"mkdir intended; mkdir other"});
    if (!used) {
      for(const [index,command] of ["mkdir intended-batch","mkdir other"].entries()){
        const id="multi_"+index;
        yield { type:"part_completed",index,part:{type:"tool_call",callId:id,providerCallId:id,providerItemId:null,name:"shell",rawArguments:JSON.stringify({command}),argumentsSource:"verbatim"} };
      }
      return yield {type:"completed",stopReason:"tool_use",providerStopReason:null,usage};
    }
    if (used===1 || (used===2 && said.includes("batch"))) return yield* call("shell",{command:said.includes("batch")?"mkdir intended-batch":"mkdir intended"});
    return yield* say(request.toolChoice ?? "auto");
  }
  if (said.includes("exit 7") && !used) return yield* call("shell",{command:"exit 7"});
  if (said.includes("exit 7") || said.includes("list tools")) return yield* say(request.tools.map(t=>t.name).join(","));
  if (said.includes("echo once") && !used) return yield* call("shell", {command:"echo once"});
  if (said.includes("echo once") && used) return yield* call("shell", {command:"mkdir unexpected"});
  if (said.includes("echo ok") && !used) return yield* call("shell", {command:"echo ok"});
  if (said.includes("echo ok") || said.includes("also verify")) return yield* say(request.toolChoice ?? "auto");
  if (/batch/.test(said) && !used) {
    for (const [index, command] of ["mkdir first", "mkdir second"].entries()) {
      const id = "batch_" + index;
      yield { type: "part_completed", index, part: { type: "tool_call", callId: id, providerCallId: id, providerItemId: null, name: "shell", rawArguments: JSON.stringify({command}), argumentsSource: "verbatim" } };
    }
    return yield { type: "completed", stopReason: "tool_use", providerStopReason: null, usage };
  }
  if (/violate/.test(said) && used) return yield* call("shell", { command: "mkdir third" });
  if (/batch|choice/.test(said) && used) return yield* say((request.toolChoice ?? "auto") + ":" + used);
  if (/loop/.test(said) && !request.toolChoice) return yield* call("list", { path: "." });
  if (/create/.test(said) && !used) return yield* call("create", { path: "made.txt", text: "one\\n" });
  if (/shell/.test(said) && !used) return yield* call("shell", { command: "echo hi > shell.txt && cat shell.txt" });
  if (said === "missing handle" && !used) return yield* call("shell_stop", { handle: "bg_1" });
  if (said.startsWith("undo ") && !used) return yield* call("undo", { snapshotId: said.slice(5) });
  if (said.endsWith("catalog bytes")) return yield* say(JSON.stringify(request.tools));
  if (/tools/.test(said)) return yield* say(request.tools.map((t) => t.name).join(","));
  if (/system/.test(said)) return yield* say(request.system.map((p) => p.text).join("\\n"));
  if (/recall/.test(said)) return yield* say(users.map(text).join("|"));
  yield* say("heard " + said);
}
const profile = { origin, contextWindowTokens: 200000, maxOutputTokens: 8000, parallelToolCalls: true, reasoning: "none", promptCache: "none", editFormat: "search_replace" };
export default {
  model: origin,
  limits: { maxModelRequests: 4 },
  plugins: [{ plugin: { name: "provider-fake", apiVersion: 1, setup(h) { h.registerModelProvider({ id: "fake", models: [profile], createClient: () => ({ stream }) }); } } }],
};
`;

function setup(source: string | null = host) {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "moyyi-bridge-")));
  cleanups.push(() => rmSync(root, { recursive: true, force: true }));
  const home = join(root, "home");
  const workspace = join(root, "ws");
  mkdirSync(home, { mode: 0o700 });
  mkdirSync(workspace);
  writeFileSync(join(workspace, "README.md"), "hello\n");
  if (source !== null) writeFileSync(join(home, "host.mjs"), source);
  return { root, home, workspace };
}

function open(home: string) {
  const child: ChildProcess = spawn(process.execPath, [main, "serve", "--home", home], {
    stdio: ["pipe", "pipe", "inherit"],
  });
  const seen: BridgeMessage[] = [];
  const waiting: (() => void)[] = [];
  createInterface({ input: child.stdout as NodeJS.ReadableStream }).on("line", (line) => {
    seen.push(JSON.parse(line));
    for (const wake of waiting.splice(0)) wake();
  });
  const exited = new Promise<number | null>((resolve) => child.on("exit", resolve));
  cleanups.push(() => child.kill("SIGKILL"));
  const until = async <T extends BridgeMessage["type"]>(type: T, count = 1) => {
    for (;;) {
      const found = seen.filter((m) => m.type === type);
      const last = found[count - 1];
      if (last) return last as Extract<BridgeMessage, { type: T }>;
      await new Promise<void>((resolve) => waiting.push(resolve));
    }
  };
  const send = (message: WindowMessage) => child.stdin?.write(`${JSON.stringify(message)}\n`);
  const text = () => seen.map((m) => (m.type === "text" ? m.text : "")).join("");
  const close = () => {
    child.stdin?.end();
    return exited;
  };
  return { seen, until, send, text, close, exited, child };
}

// Each case starts one or two Node processes with a real store; startup dominates under load.
const slow = { timeout: 20_000 };

describe.concurrent("window bridge", slow, () => {
  it("creates a file only after the window allows it", async () => {
    const { home, workspace } = setup();
    const b = open(home);
    b.send({ type: "start", workspace, permission: "work", text: "create" });
    const ask = await b.until("ask");
    expect(ask).toMatchObject({ tool: "create", detail: { path: "made.txt", after: "one\n" } });
    expect(existsSync(join(workspace, "made.txt"))).toBe(false);
    b.send({ type: "answer", id: ask.id, allow: true });
    expect(await b.until("done")).toMatchObject({ outcome: "completed", heard: 0 });
    expect(readFileSync(join(workspace, "made.txt"), "utf8")).toBe("one\n");
    const tool = await b.until("tool");
    expect(ask.call).toBe(tool.id);
    expect(await b.until("result")).toMatchObject({ id: tool.id, status: "succeeded" });
    expect(await b.until("usage", 2)).toMatchObject({ requests: 2, inputTokens: 200 });
    expect(b.text()).toBe("heard create");
    expect(await b.close()).toBe(0);
  });

  it("keeps the exact work catalog across a write and respects the resumed permission", async () => {
    const { home, workspace } = setup();
    const b = open(home);
    b.send({ type: "start", workspace, permission: "work", text: "catalog bytes" });
    const { session } = await b.until("ready");
    await b.until("done");
    const initial = b.text();
    const offered = JSON.parse(initial).map((tool: { name: string }) => tool.name);
    expect(offered).toEqual(
      expect.arrayContaining(["read", "search", "create", "edit", "undo", "shell"]),
    );
    for (const name of ["shell_stop", "shell_output", "read_tool_output"])
      expect(offered).toContain(name);
    b.send({ type: "say", text: "create catalog bytes" });
    const ask = await b.until("ask");
    b.send({ type: "answer", id: ask.id, allow: true });
    expect(await b.until("done", 2)).toMatchObject({ outcome: "completed" });
    expect(b.text()).toBe(initial + initial);
    const id = (await b.until("result")).snapshot?.id;
    if (!id) throw Error("missing snapshot");
    await b.close();
    for (const permission of ["work", "view"] as const) {
      const next = open(home);
      next.send({ type: "start", workspace, permission, text: "tools", resume: session });
      expect(await next.until("done")).toMatchObject({ outcome: "completed" });
      const names = next.text().split(",");
      expect(names).toContain("read_tool_output");
      for (const tool of ["shell", "shell_output", "shell_stop", "undo"])
        expect(names.includes(tool)).toBe(permission === "work");
      await next.close();
    }
    const undo = open(home);
    undo.send({
      type: "start",
      workspace,
      permission: "work",
      text: `undo ${id}`,
      resume: session,
    });
    const approval = await undo.until("ask");
    expect(approval.tool).toBe("undo");
    expect(existsSync(join(workspace, "made.txt"))).toBe(true);
    undo.send({ type: "answer", id: approval.id, allow: true });
    expect((await undo.until("result")).status).toBe("succeeded");
    await undo.until("done");
    expect(existsSync(join(workspace, "made.txt"))).toBe(false);
    await undo.close();
  });

  it("rejects an unknown stop target before approval", async () => {
    const { home, workspace } = setup();
    const b = open(home);
    b.send({ type: "start", workspace, permission: "work", text: "missing handle" });
    const result = await b.until("result");
    expect(result.status).toBe("failed");
    expect(result.text).toMatch(/background handle/);
    await b.until("done");
    expect(b.seen.some((event) => event.type === "ask")).toBe(false);
    await b.close();
  });

  it("rejects a premature undo before approval or execution", async () => {
    const { home, workspace } = setup();
    const b = open(home);
    b.send({ type: "start", workspace, permission: "work", text: "undo made-up-id" });
    const result = await b.until("result");
    expect(result.status).toBe("failed");
    expect(result.text).toMatch(/successful write in this session/);
    await b.until("done");
    expect(b.seen.some((event) => event.type === "ask")).toBe(false);
    expect(readdirSync(workspace)).toEqual(["README.md"]);
    await b.close();
  });

  it("does not run a refused command, and runs an allowed one in the workspace", async () => {
    const { home, workspace } = setup();
    for (const allow of [false, true]) {
      const b = open(home);
      b.send({ type: "start", workspace, permission: "work", text: "shell" });
      const ask = await b.until("ask");
      expect(ask.detail.command).toContain("shell.txt");
      b.send({ type: "answer", id: ask.id, allow });
      await b.until("done");
      expect((await b.until("result")).status).toBe(allow ? "succeeded" : "denied");
      expect(existsSync(join(workspace, "shell.txt"))).toBe(allow);
      await b.close();
    }
  });

  it.each([false, true])(
    "closes the rest of the batch on explicit decline (violation %s)",
    async (violate) => {
      const { home, workspace } = setup();
      const b = open(home);
      b.send({
        type: "start",
        workspace,
        permission: "work",
        text: violate ? "batch violate" : "batch",
      });
      const ask = await b.until("ask");
      b.send({ type: "answer", id: ask.id, allow: false, finish: true });
      const done = await b.until("done");
      expect(b.seen.filter((m) => m.type === "ask")).toHaveLength(1);
      expect(b.seen.filter((m) => m.type === "result").map((m) => m.status)).toEqual(
        violate ? ["denied", "denied", "denied"] : ["denied", "denied"],
      );
      expect(b.seen.filter((m) => m.type === "dispatch")).toHaveLength(2);
      if (violate) {
        expect(done.outcome).toBe("failed");
        expect(done.code).not.toBe("limit");
      } else {
        expect(done.outcome).toBe("completed");
        expect(b.text()).toBe("none:2");
      }
      expect(readdirSync(workspace)).toEqual(["README.md"]);
      await b.close();
    },
  );

  it.each([
    ["@Harness 请执行以下命令，简短说明结果。", false, "none"],
    ["请执行以下命令，再检查实际效果。", false, "auto"],
    ["请执行以下命令，简短说明结果。", true, "auto"],
  ] as const)(
    "finishes only an exact, unsteered request (%s, steering %s)",
    async (header, steer, choice) => {
      const { home, workspace } = setup();
      const b = open(home);
      b.send({ type: "start", workspace, permission: "work", text: `${header}\necho ok` });
      const ask = await b.until("ask");
      if (steer) b.send({ type: "say", text: "also verify" });
      b.send({ type: "answer", id: ask.id, allow: true });
      expect(await b.until("done")).toMatchObject({ outcome: "completed" });
      expect(b.text()).toBe(choice);
      expect(b.seen.filter((m) => m.type === "ask")).toHaveLength(1);
      await b.close();
    },
  );

  it.each([false, true])(
    "rejects altered calls before approval and then accepts a correction (batch %s)",
    async (batch) => {
      const { home, workspace } = setup();
      const b = open(home);
      const command = batch ? "mkdir intended-batch" : "mkdir intended";
      b.send({ type: "start", workspace, permission: "work", text: `@Harness Run:\n${command}` });
      const ask = await b.until("ask");
      expect(ask.detail.command).toBe(command);
      expect(b.seen.filter((m) => m.type === "result").map((m) => m.status)).toEqual(
        batch ? ["failed", "failed"] : ["failed"],
      );
      expect(readdirSync(workspace)).toEqual(["README.md"]);
      b.send({ type: "answer", id: ask.id, allow: true });
      expect(await b.until("done")).toMatchObject({ outcome: "completed" });
      expect(b.seen.filter((m) => m.type === "ask")).toHaveLength(1);
      expect(b.seen.filter((m) => m.type === "dispatch")).toHaveLength(3);
      expect(b.text()).toBe("none");
      expect(readdirSync(workspace).sort()).toEqual([
        "README.md",
        batch ? "intended-batch" : "intended",
      ]);
      await b.close();
    },
  );

  it("reuses a stable shell catalog across fresh roots without widening view access", async () => {
    const catalogs = [];
    for (const permission of ["work", "work", "view"] as const) {
      const { home, workspace } = setup();
      const b = open(home);
      b.send({ type: "start", workspace, permission, text: "@Harness Run:\necho literal catalog" });
      await b.until("done");
      const names = JSON.parse(b.text()).tools.map((t: { name: string }) => t.name);
      if (permission === "view") {
        expect(names).not.toContain("shell");
        expect(b.text()).toContain(workspace);
      } else {
        expect(names).toEqual(["shell"]);
        expect(b.text()).not.toContain(workspace);
        expect(b.text()).toContain("Workspace: .");
        catalogs.push(b.text());
      }
      await b.close();
    }
    expect(catalogs[0]).toBe(catalogs[1]);
  });

  it("permits inspection after a failed process and restores the full view after new input", async () => {
    const { home, workspace } = setup();
    const b = open(home);
    b.send({ type: "start", workspace, permission: "work", text: "Run:\nexit 7" });
    const ask = await b.until("ask");
    b.send({ type: "answer", id: ask.id, allow: true });
    expect(await b.until("done")).toMatchObject({ outcome: "completed" });
    const previous = b.text();
    expect(previous).toContain("list");
    expect(previous.split(",")).not.toContain("shell");
    expect(previous).not.toContain("create");
    b.send({ type: "say", text: "list tools" });
    await b.until("done", 2);
    expect(b.text().slice(previous.length).split(",")).toContain("shell");
    await b.close();
  });

  it("pairs but never runs a tool requested after a successful command report", async () => {
    const { home, workspace } = setup();
    const b = open(home);
    b.send({ type: "start", workspace, permission: "work", text: "Run this command:\necho once" });
    const ask = await b.until("ask");
    b.send({ type: "answer", id: ask.id, allow: true });
    const done = await b.until("done");
    expect(done.outcome).toBe("failed");
    expect(done.code).not.toBe("limit");
    expect(b.seen.filter((m) => m.type === "ask")).toHaveLength(1);
    expect(b.seen.filter((m) => m.type === "dispatch")).toHaveLength(2);
    expect(b.seen.filter((m) => m.type === "result").map((m) => m.status)).toEqual([
      "succeeded",
      "denied",
    ]);
    expect(existsSync(join(workspace, "unexpected"))).toBe(false);
    await b.close();
  });

  it("keeps tools for a non-final refusal", async () => {
    const { home, workspace } = setup();
    const b = open(home);
    b.send({ type: "start", workspace, permission: "work", text: "shell choice" });
    const ask = await b.until("ask");
    b.send({ type: "answer", id: ask.id, allow: false });
    expect(await b.until("done")).toMatchObject({ outcome: "completed" });
    expect(b.text()).toBe("auto:1");
    await b.close();
  });

  it("denies writes and commands in view without asking", async () => {
    const { home, workspace } = setup();
    const b = open(home);
    b.send({ type: "start", workspace, permission: "view", text: "create" });
    await b.until("done");
    expect(b.seen.some((m) => m.type === "ask")).toBe(false);
    expect((await b.until("result")).status).not.toBe("succeeded");
    expect(existsSync(join(workspace, "made.txt"))).toBe(false);
    await b.close();
  });

  it("continues a session, and reports a missing or moved one as lost", async () => {
    const { root, home, workspace } = setup();
    const first = open(home);
    first.send({ type: "start", workspace, permission: "view", text: "blue whale" });
    const { session, model } = await first.until("ready");
    expect(model).toBe("fake-model");
    await first.until("done");
    await first.close();
    const again = open(home);
    again.send({ type: "start", workspace, permission: "view", text: "recall", resume: session });
    await again.until("done");
    expect(again.text()).toContain("blue whale|recall");
    // Replayed history is not reported as new activity.
    expect(again.seen.filter((m) => m.type === "usage")).toHaveLength(1);
    await again.close();
    const other = join(root, "other");
    mkdirSync(other);
    for (const start of [
      { workspace: other, resume: session },
      { workspace, resume: "0".repeat(32) },
      { workspace, resume: "../../etc" },
    ]) {
      const b = open(home);
      b.send({ type: "start", permission: "view", text: "recall", ...start });
      expect(await b.until("done")).toMatchObject({ outcome: "failed", code: "lost" });
      await b.close();
    }
    for (const name of readdirSync(join(home, "sessions")))
      expect(statSync(join(home, "sessions", name)).mode & 0o077).toBe(0);
  });

  it("runs two conversations at the same time", async () => {
    const { home, workspace } = setup();
    const both = [open(home), open(home)];
    for (const [i, b] of both.entries())
      b.send({ type: "start", workspace, permission: "view", text: `slow ${i}` });
    for (const [i, b] of both.entries()) {
      expect(await b.until("done")).toMatchObject({ outcome: "completed" });
      expect(b.text()).toBe(`heard slow ${i}`);
      await b.close();
    }
  });

  it("hears a message sent during and just after a run", async () => {
    const { home, workspace } = setup();
    const b = open(home);
    b.send({ type: "start", workspace, permission: "view", text: "slow" });
    await b.until("ready");
    b.send({ type: "say", text: "during" });
    expect(await b.until("done")).toMatchObject({ outcome: "completed", heard: 1 });
    expect(b.text()).toContain("heard during");
    b.send({ type: "say", text: "after" });
    expect(await b.until("done", 2)).toMatchObject({ outcome: "completed", heard: 2 });
    expect(b.text()).toContain("heard after");
    await b.close();
  });

  it("stops at once, also while an approval is open", async () => {
    const { home, workspace } = setup();
    const b = open(home);
    b.send({ type: "start", workspace, permission: "work", text: "create" });
    await b.until("ask");
    b.send({ type: "stop" });
    expect(await b.until("done")).toMatchObject({ outcome: "cancelled" });
    expect(b.seen.some((m) => m.type === "unask")).toBe(true);
    expect(existsSync(join(workspace, "made.txt"))).toBe(false);
    await b.close();
  });

  it("answers within the owner's request limit", async () => {
    const { home, workspace } = setup();
    const b = open(home);
    b.send({ type: "start", workspace, permission: "view", text: "loop" });
    expect(await b.until("ready")).toMatchObject({ limit: 4 });
    // The core reserves the last request for an answer without tools.
    expect(await b.until("done")).toMatchObject({ outcome: "completed" });
    expect(b.seen.filter((m) => m.type === "usage").at(-1)).toMatchObject({ requests: 4 });
    await b.close();
  });

  it("names account failures", async () => {
    const { home, workspace } = setup();
    for (const [text, code] of [
      ["balance", "balance"],
      ["badkey", "auth"],
    ] as const) {
      const b = open(home);
      b.send({ type: "start", workspace, permission: "view", text });
      expect(await b.until("done")).toMatchObject({ outcome: "failed", code });
      await b.close();
    }
  });

  it("adds the window's guidance to the system context", async () => {
    const { home, workspace } = setup();
    const b = open(home);
    b.send({ type: "start", workspace, permission: "view", text: "system", note: "WINDOW NOTE" });
    await b.until("done");
    expect(b.text()).toContain("WINDOW NOTE");
    expect(b.text()).toContain("Workspace: .");
    expect(b.text()).not.toContain(workspace);
    await b.close();
  });

  it("fails clearly without a usable host file, without echoing it", async () => {
    for (const source of [null, 'throw Error("sk-secret")', "export default { model: null }"]) {
      const { home, workspace } = setup(source);
      const b = open(home);
      b.send({ type: "start", workspace, permission: "view", text: "hi" });
      const done = await b.until("done");
      expect(done).toMatchObject({ outcome: "failed", code: "setup" });
      expect(JSON.stringify(b.seen)).not.toContain("sk-secret");
      await b.close();
    }
  });

  it("ends when the window goes away", async () => {
    const { home, workspace } = setup();
    const b = open(home);
    b.send({ type: "start", workspace, permission: "work", text: "create" });
    await b.until("ask");
    expect(await b.close()).toBe(0);
  });
});

describe("window messages", () => {
  it("accepts only exact known shapes", () => {
    const start = { type: "start", workspace: "/w", permission: "work", text: "x" };
    expect(parseWindowMessage(JSON.stringify(start))).toEqual(start);
    for (const bad of [
      "",
      "[]",
      "null",
      '{"type":"grant"}',
      '{"type":"answer","id":"a","allow":"yes"}',
      '{"type":"answer","id":"a","allow":true,"finish":true}',
      '{"type":"answer","id":"a","allow":false,"finish":"true"}',
      JSON.stringify({ ...start, permission: "root" }),
      JSON.stringify({ ...start, tools: { command: "x", args: [1] } }),
      JSON.stringify({ ...start, tools: null }),
    ])
      expect(parseWindowMessage(bad)).toBeNull();
  });
});
