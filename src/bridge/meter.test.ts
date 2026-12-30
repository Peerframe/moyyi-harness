import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, it, vi } from "vitest";
import { type ModelRequest, type SessionId, UNKNOWN_USAGE } from "../contracts/index.ts";
import { createRuntime, type RuntimeOptions } from "../runtime/index.ts";
import { guardModelClient, guardSend } from "../runtime/providers/model-dispatch.ts";
import { RequestMeter } from "./meter.ts";

it("distinguishes local rejection, missing usage, partial reports and explicit zero", () => {
  const meter = new RequestMeter();
  meter.dispatch("http", 3, "check");
  expect(meter.record(UNKNOWN_USAGE)).toMatchObject({
    requests: 0,
    attempts: 1,
    inputTokens: null,
    unknownRequests: 0,
  });
  meter.dispatch("http", 3, "send");
  expect(meter.record(UNKNOWN_USAGE)).toMatchObject({
    requests: 1,
    attempts: 2,
    inputTokens: null,
    unknownRequests: 1,
  });
  meter.dispatch("http", 3, "send");
  const partial = meter.record({
    ...UNKNOWN_USAGE,
    status: "partial",
    inputTokens: 8,
    cacheReadTokens: 3,
  });
  meter.dispatch("http", 3, "send");
  const final = meter.record({
    ...UNKNOWN_USAGE,
    status: "final",
    inputTokens: 10,
    outputTokens: 0,
    cacheWriteTokens: 2,
  });
  expect(partial).toMatchObject({ inputTokens: 8, outputTokens: null });
  expect(final).toEqual({
    source: "http",
    attempts: 4,
    requests: 3,
    unknownRequests: 1,
    partialRequests: 1,
    inputTokens: 18,
    outputTokens: 0,
    cacheReadTokens: 3,
    cacheWriteTokens: 2,
    reasoningTokens: null,
  });
  expect(meter.exhausted).toBe(false);
});

it("rechecks the last slot after two credential lookups and never refunds a rejected fetch", async () => {
  const notify = vi.fn();
  const meter = new RequestMeter(notify);
  const fetch = vi.fn(async () => {
    throw Error("simulated network rejection");
  });
  const send = guardSend(fetch, "http", meter.dispatch, 1);
  expect(meter.dispatch("http", 1, "check")).toBe(true);
  expect(meter.dispatch("http", 1, "check")).toBe(true);
  await expect(send()).rejects.toThrow("simulated");
  expect(() => send()).toThrow("budget");
  expect(notify).toHaveBeenCalledExactlyOnceWith(1);
  expect(fetch).toHaveBeenCalledTimes(1);
  expect(meter.exhausted).toBe(true);
});

it("caps opaque client calls without labelling them HTTP sends", async () => {
  const meter = new RequestMeter();
  const stream = vi.fn(async function* () {
    yield {
      type: "completed" as const,
      stopReason: "end_turn" as const,
      providerStopReason: null,
      usage: UNKNOWN_USAGE,
    };
  });
  const client = guardModelClient({ stream }, meter.dispatch, "client", 1);
  const request: ModelRequest = {
    origin: { provider: "test", model: "test" },
    system: [],
    messages: [],
    tools: [],
    maxOutputTokens: 10,
  };
  const next = async () => {
    const events = [];
    for await (const event of client.stream(request, new AbortController().signal))
      events.push(event);
    return events;
  };
  await next();
  expect(await next()).toMatchObject([{ type: "error", error: { kind: "invalid_request" } }]);
  expect(stream).toHaveBeenCalledTimes(1);
  expect(meter.snapshot()).toMatchObject({ source: "client", requests: 1 });
});

const names = { deepseek: "deepseek-flash", kimi: "kimi-k3.1-pro", anthropic: "claude-sonnet-5-5" };
it.each(["deepseek", "kimi", "anthropic"] as const)(
  "meters %s only after local validation and credential lookup",
  async (provider) => {
    const trace: string[] = [];
    const meter = new RequestMeter((n) => trace.push(`dispatch-${n}`));
    const root = mkdtempSync(join(tmpdir(), "moyyi-dispatch-"));
    const getApiKey = vi
      .fn(() => {
        trace.push("key");
        return "fixture";
      })
      .mockImplementationOnce(() => {
        trace.push("invalid");
        return "";
      });
    const fetch = vi.fn<typeof globalThis.fetch>(async () => {
      trace.push("fetch");
      return new Response(null, { status: 401 });
    });
    const connection = { getApiKey, fetch, region: "cn" as const, accountScope: "fixture" };
    const options: RuntimeOptions = {
      dataDirectory: join(root, "db"),
      model: { provider, model: names[provider] },
      limits: { maxModelRequests: 1, maxRetries: 0 },
      [provider]: connection,
    };
    const runtime = await createRuntime(options, { modelDispatch: meter.dispatch });
    try {
      let sessionId: SessionId | undefined;
      runtime.subscribe((event) => {
        if (event.type === "session.ready") sessionId = event.sessionId;
        if (event.type === "entry.appended" && event.entry.body.kind === "assistant_message")
          meter.record(event.entry.body.usage);
      });
      await runtime.send({ type: "session.create", workspaceRoot: root });
      if (!sessionId) throw Error("No synthetic session");
      for (let i = 0; i < 3; i++) {
        await runtime.send({
          type: "run.start",
          sessionId,
          input: [{ type: "text", text: "Test." }],
        });
        await runtime.idle();
        if (i === 0)
          expect(meter.snapshot()).toMatchObject({ attempts: 1, requests: 0, unknownRequests: 0 });
      }
      expect(trace).toEqual(["invalid", "key", "dispatch-1", "fetch"]);
      expect(meter.exhausted).toBe(true);
      expect(meter.snapshot()).toMatchObject({
        source: "http",
        attempts: 3,
        requests: 1,
        unknownRequests: 1,
      });
    } finally {
      await runtime.close();
      rmSync(root, { recursive: true, force: true });
    }
  },
);
