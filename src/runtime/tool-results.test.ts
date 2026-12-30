import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  canonicalizeJson,
  type EntryId,
  presentToolOutput,
  pruneToolOutput,
  type RunId,
  type SessionId,
  type Timestamp,
  type ToolCallId,
  type ToolCallPart,
  type ToolContext,
  type ToolResultPart,
  type TranscriptEntry,
  toolOutputHandle,
} from "../contracts/index.ts";
import { SqliteSessionStore } from "../store/index.ts";
import { RuntimeToolResults, readToolDeadlines } from "./tool-results.ts";

const stores: SqliteSessionStore[] = [];
const directories: string[] = [];
const runId = "output-run" as RunId;
const sessionId = "output-session" as SessionId;
const callId = "output-call" as ToolCallId;
const now = "2026-10-29T00:00:00Z" as Timestamp;
const bytes = (value: unknown) => Buffer.byteLength(canonicalizeJson(value));
function call(id: string, rawArguments = '{"path":"a","range":{"start":1,"end":2}}'): ToolCallPart {
  return {
    type: "tool_call",
    callId: id as ToolCallId,
    providerCallId: id,
    providerItemId: null,
    name: "read",
    rawArguments,
    argumentsSource: "verbatim",
  };
}
function result(id: ToolCallId, text = "Observed evidence"): ToolResultPart {
  return {
    type: "tool_result",
    callId: id,
    status: "succeeded",
    content: [{ type: "text", text }],
  };
}
function open(directory: string) {
  const store = new SqliteSessionStore(directory);
  stores.push(store);
  return store;
}
function fixture() {
  const directory = mkdtempSync(join(tmpdir(), "moyyi-runtime-output-"));
  directories.push(directory);
  const store = open(directory);
  return { directory, store, processor: new RuntimeToolResults(store) };
}
const context = (id = sessionId): ToolContext => ({
  runId,
  sessionId: id,
  workspaceRoot: "/synthetic",
  signal: new AbortController().signal,
  limits: { maxOutputBytes: 1024 },
});
async function savedOutput(text: string, maxOutputBytes = 512) {
  const f = fixture();
  const processed = await f.processor.process({
    runId,
    sessionId,
    result: result(callId, text),
    maxOutputBytes,
  });
  if (!processed.outputBlob) throw Error("Expected spill");
  const entry: TranscriptEntry = {
    id: "output-entry" as EntryId,
    sessionId,
    runId,
    parentId: null,
    createdAt: now,
    body: {
      kind: "tool_results",
      results: [processed.result],
      outputBlobs: [processed.outputBlob],
    },
  };
  await f.store.commit({
    entries: [entry],
    effects: [],
    durability: "normal",
    sessions: [
      { sessionId, workspaceRoot: f.directory, headEntryId: entry.id },
      { sessionId: "other-session" as SessionId, workspaceRoot: f.directory, headEntryId: null },
    ],
    runs: [{ sessionId, runId, status: "active" }],
  });
  await f.store.commit({
    entries: [],
    effects: [],
    durability: "normal",
    runs: [{ sessionId, runId, status: "completed" }],
  });
  const { outputBlob } = processed;
  return {
    ...f,
    result: processed.result,
    outputBlob,
    entry,
    handle: toolOutputHandle(outputBlob),
  };
}
afterEach(() => {
  for (const store of stores.splice(0)) store.close();
  for (const directory of directories.splice(0))
    rmSync(directory, { recursive: true, force: true });
});

describe("runtime tool result presentation", () => {
  it("does not apply the preview budget to inline results or failure diagnostics", async () => {
    const { processor } = fixture();
    const maxOutputBytes = 32 * 1024;
    const inline = result(callId, "x".repeat(8192));
    expect(await processor.process({ runId, sessionId, result: inline, maxOutputBytes })).toEqual({
      result: inline,
    });
    const failure = {
      ...result(callId, `${"x".repeat(4096)}error location${"z".repeat(maxOutputBytes)}`),
      status: "failed" as const,
    };
    const saved = await processor.process({ runId, sessionId, result: failure, maxOutputBytes });
    expect(saved.outputBlob).toBeDefined();
    expect(JSON.stringify(saved.result.content)).toContain("error location");
    expect(bytes(saved.result.content)).toBeLessThanOrEqual(maxOutputBytes);
  });

  it.each([64, 128, 1024])(
    "keeps a bounded observation without spilling when reminder space is %s bytes",
    async (limit) => {
      const { processor, store } = fixture();
      const put = vi.spyOn(store, "putBlob");
      processor.begin(runId, [call("one"), call("two"), call(callId)]);
      const original = result(callId, "Done");
      const processed = await processor.process({
        runId,
        sessionId,
        result: original,
        maxOutputBytes: limit,
      });
      expect(processed.result.status).toBe("succeeded");
      expect(processed.result.content[0]).toEqual(original.content[0]);
      expect(processed.outputBlob).toBeUndefined();
      expect(put).not.toHaveBeenCalled();
      expect(bytes(processed.result.content)).toBeLessThanOrEqual(limit);
      if (limit === 64) expect(processed.result.content).toEqual(original.content);
      if (limit === 128)
        expect(processed.result.content.at(-1)).toEqual({
          type: "text",
          text: "Runtime reminder: repeated call; check existing evidence.",
        });
      if (limit === 1024)
        expect(processed.result.content.at(-1)).toEqual({
          type: "text",
          text: "Runtime reminder: this identical tool call has repeated. Check the evidence already returned and whether another call will add information.",
        });
    },
  );

  it("preserves the observation when there is no room even for the short reminder", async () => {
    const { processor, store } = fixture();
    const original = result(callId, "x".repeat(32));
    expect(bytes(original.content)).toBeLessThanOrEqual(64);
    const put = vi.spyOn(store, "putBlob");
    processor.begin(runId, [call("one"), call("two"), call(callId)]);
    expect(
      await processor.process({ runId, sessionId, result: original, maxOutputBytes: 64 }),
    ).toEqual({ result: original });
    expect(put).not.toHaveBeenCalled();
  });

  it.each([250, 300, 1024])(
    "keeps a real spill retrievable when only %s bytes are available for preview and advice",
    async (limit) => {
      const { processor, store } = fixture();
      const text = `HEAD ${"complete evidence ".repeat(1000)} TAIL`;
      processor.begin(
        runId,
        Array.from({ length: 5 }, (_, index) => call(index === 4 ? callId : `call-${index}`)),
      );
      const processed = await processor.process({
        runId,
        sessionId,
        result: result(callId, text),
        maxOutputBytes: limit,
      });
      if (!processed.outputBlob) throw Error("Expected full observation");
      expect(
        Buffer.from((await store.getBlob(processed.outputBlob.blob)) ?? []).toString("utf8") ===
          text,
      ).toBe(true);
      expect(processed.outputBlob.bytes).toBe(Buffer.byteLength(text));
      expect(bytes(processed.result.content)).toBeLessThanOrEqual(limit);
      expect(processed.result.content[0]).toMatchObject({
        type: "text",
        text: expect.stringContaining(toolOutputHandle(processed.outputBlob)),
      });
      if (limit === 250) expect(processed.result.content).toHaveLength(1);
      if (limit === 300)
        expect(processed.result.content.at(-1)).toEqual({
          type: "text",
          text: "Runtime reminder: repeated call; check existing evidence.",
        });
      if (limit === 1024)
        expect(processed.result.content.at(-1)).toMatchObject({
          type: "text",
          text: expect.stringContaining("repeated 5 times"),
        });
    },
  );

  it("still refuses a genuine oversized output when even its handle cannot fit", async () => {
    const { processor } = fixture();
    processor.begin(runId, [call("one"), call("two"), call(callId)]);
    await expect(
      processor.process({
        runId,
        sessionId,
        result: result(callId, "x".repeat(1000)),
        maxOutputBytes: 64,
      }),
    ).rejects.toThrow("Tool output limit cannot fit an output retrieval handle");
  });

  it("normalizes object keys, reminds at 3/5/8 only, and never blocks the observation", async () => {
    const { processor } = fixture();
    for (let index = 1; index <= 9; index++) {
      const value = call(
        `call-${index}`,
        index % 2
          ? '{"path":"a","range":{"end":2,"start":1}}'
          : ' { "range": {"start":1,"end":2}, "path":"a" } ',
      );
      processor.begin(runId, [value]);
      const processed = await processor.process({
        runId,
        sessionId,
        result: result(value.callId),
        maxOutputBytes: 1024,
      });
      expect(processed.result.status).toBe("succeeded");
      expect(processed.result.content[0]).toEqual({ type: "text", text: "Observed evidence" });
      expect(JSON.stringify(processed.result).includes("Runtime reminder")).toBe(
        [3, 5, 8].includes(index),
      );
      expect(processed.outputBlob).toBeUndefined();
    }
  });

  it("assigns reminders by call order despite reverse completion, and separates runs", async () => {
    const { processor } = fixture();
    const calls = Array.from({ length: 8 }, (_, index) => call(`parallel-${index + 1}`));
    processor.begin(runId, calls);
    processor.begin("other-run" as RunId, [call("other")]);
    for (const [index, value] of [...calls.entries()].reverse()) {
      const processed = await processor.process({
        runId,
        sessionId,
        result: result(value.callId),
        maxOutputBytes: 1024,
      });
      expect(JSON.stringify(processed.result).includes("Runtime reminder")).toBe(
        [2, 4, 7].includes(index),
      );
    }
    const other = await processor.process({
      runId: "other-run" as RunId,
      sessionId,
      result: result("other" as ToolCallId),
      maxOutputBytes: 1024,
    });
    expect(JSON.stringify(other)).not.toContain("Runtime reminder");
  });

  it.each(["arguments", "tool", "user", "finished"] as const)(
    "resets the chain after %s",
    async (reset) => {
      const { processor } = fixture();
      processor.begin(runId, [call("first"), call("second")]);
      if (reset === "arguments") processor.begin(runId, [call("different", '{"path":"b"}')]);
      if (reset === "tool") processor.begin(runId, [{ ...call("different"), name: "search" }]);
      if (reset === "user")
        processor.observe({
          type: "entry.appended",
          entry: {
            id: "steering" as EntryId,
            sessionId,
            runId,
            parentId: null,
            createdAt: now,
            body: {
              kind: "user_message",
              content: [{ type: "text", text: "Try something else" }],
              steering: true,
            },
          },
        });
      if (reset === "finished")
        processor.observe({ type: "run.finished", runId, outcome: { kind: "completed" } });
      const third = call("third");
      processor.begin(runId, [third]);
      expect(
        JSON.stringify(
          await processor.process({
            runId,
            sessionId,
            result: result(third.callId),
            maxOutputBytes: 1024,
          }),
        ),
      ).not.toContain("Runtime reminder");
    },
  );

  it("spills the complete observation, preserves UTF-8 head and tail, and excludes the reminder", async () => {
    const { processor, store } = fixture();
    processor.begin(runId, [call("one"), call("two"), call(callId)]);
    const text = `HEAD-中文\n${'long evidence 😀\\"\n'.repeat(2000)}TAIL-证据`;
    const processed = await processor.process({
      runId,
      sessionId,
      result: result(callId, text),
      maxOutputBytes: 1024,
    });
    if (!processed.outputBlob) throw Error("Expected full output reference");
    expect(
      Buffer.from((await store.getBlob(processed.outputBlob.blob)) ?? []).toString("utf8"),
    ).toBe(text);
    expect(processed.outputBlob.bytes).toBe(Buffer.byteLength(text));
    const rendered = JSON.stringify(processed.result.content);
    expect(rendered).toContain("HEAD-中文");
    expect(rendered).toContain("TAIL-证据");
    expect(rendered).toContain("bytes omitted");
    expect(rendered).toContain(toolOutputHandle(processed.outputBlob));
    expect(processed.result.content.at(-1)).toMatchObject({
      type: "text",
      text: expect.stringContaining("Runtime reminder"),
    });
    expect(bytes(processed.result.content)).toBeLessThanOrEqual(1024);
  });
});

describe("session-scoped stored output retrieval", () => {
  it("retains the evidence tail and one handle when shortening current and legacy previews", async () => {
    const text = `first${"证据".repeat(2400)}last`;
    const f = await savedOutput(text);
    const legacy = `${text}\nRetrieve with read_tool_output(handle="${f.handle}", offset=0, length=8192).`;
    const compact = presentToolOutput(text, f.outputBlob, 480);
    expect(compact).not.toContain("length=");
    const previous = presentToolOutput(text, f.outputBlob, 768);
    const current = presentToolOutput(text, f.outputBlob, 2048);
    expect(previous).not.toContain("through");
    expect(current).toContain("Omit length");
    const prior =
      previous +
      " For a whole section, use handle, offset and through (exact end marker) only. Omit length to read up to 16384 bytes. Stop at endOffset.";
    const twoPage =
      previous +
      " For a whole section ending at a known marker, make one read with through set to that exact marker, length=8192 and pages=2. Stop at endOffset.";
    for (const preview of [legacy, compact, previous, twoPage, prior, current]) {
      const shortened = pruneToolOutput(preview, f.outputBlob);
      expect(shortened).toContain("first");
      expect(shortened).toContain("last\nRetrieve with");
      expect(shortened.split(f.handle)).toHaveLength(2);
      expect(shortened).not.toContain("length=8192");
    }
  });

  it("keeps a compact preview of an escaped spill and reads a full 8 KiB from its middle", async () => {
    const maxOutputBytes = 32 * 1024;
    const pad = "abcde\n".repeat(2600);
    const text = `开头😀${pad}middle evidence${pad}结尾`;
    // Fits as plain bytes, but the serialized observation exceeds the normal tool budget.
    expect(Buffer.byteLength(text)).toBeLessThan(maxOutputBytes);
    const f = await savedOutput(text, maxOutputBytes);
    const preview = f.result.content[0];
    if (preview?.type !== "text") throw Error("Expected preview");
    expect(bytes(f.result.content)).toBeLessThanOrEqual(2048);
    expect(preview.text).toContain("开头😀");
    expect(preview.text).toContain("结尾");
    expect(preview.text).toContain(f.handle);
    expect(preview.text).toContain("length=256");
    expect(preview.text).toContain("through to that exact marker on the FIRST read");
    expect(preview.text).not.toContain("pages=");
    expect(preview.text).not.toContain("middle evidence");
    const parts = preview.text.split(/\n\[\.\.\. (\d+) bytes omitted \.\.\.\]\n|\nRetrieve with /);
    const [head, omitted, tail] = parts;
    if (!head || !tail) throw Error("Missing preview boundaries");
    expect(Buffer.byteLength(head + tail) + Number(omitted)).toBe(Buffer.byteLength(text));
    const reader = f.processor.create({ ...context(), limits: { maxOutputBytes } }, () => {});
    const target = Buffer.byteLength(`开头😀${pad}`);
    const short = JSON.parse(await reader.read(f.handle, target - 128, 256));
    expect(short.nextOffset - short.offset).toBe(256);
    expect(short.text).toContain("middle evidence");
    const range = JSON.parse(await reader.read(f.handle, 12000, 8192));
    expect(range).toEqual({
      handle: f.handle,
      offset: 12000,
      nextOffset: 20192,
      totalBytes: Buffer.byteLength(text),
      text: Buffer.from(text).subarray(12000, 20192).toString(),
    });
  });

  it("finds the first case-sensitive literal at or after a byte offset and reports misses at EOF", async () => {
    const find = "K.*😀";
    const before = `开头${find} k.*😀 Kxyz😀 `;
    const text = `${before + find}中${find}${"尾".repeat(200)}`;
    const f = await savedOutput(text);
    const reader = f.processor.create(context(), () => {});
    const offset = Buffer.byteLength(before);
    const totalBytes = Buffer.byteLength(text);
    const hit = JSON.parse(await reader.read(f.handle, Buffer.byteLength("开头K"), 9, { find }));
    expect(hit).toMatchObject({
      found: true,
      offset,
      nextOffset: offset + Buffer.byteLength(find),
      totalBytes,
      text: find,
    });
    const miss = JSON.parse(await reader.read(f.handle, offset + 1, 64, { find: "Kxyz😀" }));
    expect(miss).toMatchObject({
      found: false,
      offset: totalBytes,
      nextOffset: totalBytes,
      totalBytes,
      text: "",
    });
  });

  it("finishes only a bounded marked section in one authorized read of up to two pages", async () => {
    const section = `START${"中".repeat(5458)}!STOP`;
    expect(Buffer.byteLength(section)).toBe(16384);
    const f = await savedOutput(`STOP开头${section}unrelated`);
    const read = f.processor.create(
      { ...context(), limits: { maxOutputBytes: 32768 } },
      () => {},
    ).read;
    const get = vi.spyOn(f.store, "getBlob");
    const markers = { find: "START", through: "STOP" };
    const page = JSON.parse(await read(f.handle, 0, 8192, { ...markers, pages: 2 }));
    expect(get).toHaveBeenCalledTimes(1);
    expect(page).toMatchObject({ offset: 10, nextOffset: 16394, endOffset: 16394, text: section });
    for (const length of [8191, 4096]) {
      expect(await read(f.handle, 0, length, { ...markers, pages: 2 })).toBe(
        await read(f.handle, 0, length, markers),
      );
    }
    expect(await read(f.handle, 0, 8192, { through: "missing", pages: 2 })).toBe(
      await read(f.handle, 0, 8192, { through: "missing" }),
    );
    await expect(read(f.handle, 0, 8192, { pages: 2 })).rejects.toThrow("through");
    const foreign = f.processor.create(context("other-session" as SessionId), () => {});
    await expect(foreign.read(f.handle, 0, 8192, { ...markers, pages: 2 })).rejects.toThrow(
      "unavailable",
    );
  });

  it("leaves the ordinary continuation intact when an escaped pair exceeds the host budget", async () => {
    const f = await savedOutput(`${'"'.repeat(3000)}END`);
    const read = f.processor.create(
      { ...context(), limits: { maxOutputBytes: 10240 } },
      () => {},
    ).read;
    const one = await read(f.handle, 0, 2048, { through: "END" });
    expect(JSON.parse(one).nextOffset).toBe(2048);
    expect(await read(f.handle, 0, 2048, { through: "END", pages: 2 })).toBe(one);
  });

  it("keeps a split end marker intact and returns every byte through the first matching end", async () => {
    const find = "BEGIN";
    const through = "END😀";
    const prefix = `头${through}`;
    const body = find + "中".repeat(2728);
    const f = await savedOutput(prefix + body + through + "not requested".repeat(100) + through);
    const reader = f.processor.create(
      { ...context(), limits: { maxOutputBytes: 32 * 1024 } },
      () => {},
    );
    const offset = Buffer.byteLength(prefix);
    const boundary = offset + Buffer.byteLength(body);
    const endOffset = boundary + Buffer.byteLength(through);
    // 8189 body bytes leave room for "END" but not the full marker.
    const first = JSON.parse(await reader.read(f.handle, 0, 8192, { find, through }));
    expect(first).toMatchObject({
      found: true,
      offset,
      nextOffset: boundary,
      endOffset,
      text: body,
    });
    const last = JSON.parse(await reader.read(f.handle, first.nextOffset, 8192, { through }));
    expect(last).toMatchObject({
      offset: boundary,
      nextOffset: endOffset,
      endOffset,
      text: through,
    });
  });

  it("pages escaped text within the serialized limit even when the end marker is missing", async () => {
    const text = '😀"\n\\中'.repeat(120);
    const f = await savedOutput(text);
    const reader = f.processor.create(context(), () => {});
    let offset = 0;
    let recovered = "";
    while (offset < Buffer.byteLength(text)) {
      const value = await reader.read(f.handle, offset, 8192, { through: "absent" });
      expect(bytes([{ type: "text", text: value }])).toBeLessThanOrEqual(1024);
      const range = JSON.parse(value);
      expect(range).toMatchObject({ offset, endOffset: null });
      expect(range.nextOffset).toBeGreaterThan(offset);
      expect(range.nextOffset).toBe(offset + Buffer.byteLength(range.text));
      recovered += range.text;
      offset = range.nextOffset;
    }
    expect(recovered).toBe(text);
  });

  it("accepts 256 Unicode code points and rejects empty, malformed or oversized markers", async () => {
    const marker = "😀".repeat(256);
    const f = await savedOutput(marker);
    const reader = f.processor.create({ ...context(), limits: { maxOutputBytes: 4096 } }, () => {});
    const range = JSON.parse(
      await reader.read(f.handle, 0, 1024, { find: marker, through: marker }),
    );
    expect(range).toMatchObject({ found: true, text: marker, endOffset: 1024 });
    for (const invalid of ["", "\uD800", `${marker}x`]) {
      await expect(reader.read(f.handle, 0, 1024, { find: invalid })).rejects.toThrow();
      await expect(reader.read(f.handle, 0, 1024, { through: invalid })).rejects.toThrow();
    }
  });

  it("refuses to truncate a match to fit the requested range or the serialized output budget", async () => {
    const find = '"'.repeat(256);
    const f = await savedOutput("x".repeat(600) + find);
    const reader = f.processor.create(context(), () => {});
    await expect(reader.read(f.handle, 0, 3, { find: "xxxx" })).rejects.toThrow("cannot fit");
    await expect(reader.read(f.handle, 0, 8192, { find })).rejects.toThrow("cannot fit");
  });

  it("preserves literal U+FEFF at the preview head and at any range boundary", async () => {
    const f = await savedOutput(`\uFEFFABC\uFEFF${"evidence".repeat(100)}`);
    const preview = f.result.content[0];
    if (preview?.type !== "text") throw Error("Expected preview");
    expect(preview.text.startsWith("\uFEFFABC")).toBe(true);
    const reader = f.processor.create(context(), () => {});
    expect(JSON.parse(await reader.read(f.handle, 0, 6))).toMatchObject({
      offset: 0,
      nextOffset: 6,
      text: "\uFEFFABC",
    });
    expect(JSON.parse(await reader.read(f.handle, 6, 3))).toMatchObject({
      offset: 6,
      nextOffset: 9,
      text: "\uFEFF",
    });
  });

  it("moves offsets to a valid UTF-8 boundary and reports a useful next offset", async () => {
    const f = await savedOutput(`中😀文${"evidence".repeat(100)}`);
    const reader = f.processor.create(context(), () => {});
    const range = JSON.parse(await reader.read(f.handle, 1, 6));
    expect(range).toMatchObject({ offset: 3, nextOffset: 7, text: "😀" });
    const next = JSON.parse(await reader.read(f.handle, range.nextOffset, 3));
    expect(next).toMatchObject({ offset: 7, nextOffset: 10, text: "文" });
    await expect(reader.read(f.handle, 3, 1)).rejects.toThrow("cannot fit");
  });

  it("reconstructs full Unicode text through bounded byte ranges after reopening", async () => {
    const text = `HEAD\n${"中文😀 evidence\n".repeat(100)}TAIL`;
    const f = await savedOutput(text);
    f.store.close();
    const reopened = open(f.directory);
    const reader = new RuntimeToolResults(reopened).create(context(), () => {});
    let offset = 0;
    let recovered = "";
    do {
      const value = await reader.read(f.handle, offset, 113);
      expect(bytes([{ type: "text", text: value }])).toBeLessThanOrEqual(1024);
      const range = JSON.parse(value);
      expect(range.offset).toBe(offset);
      expect(range.totalBytes).toBe(Buffer.byteLength(text));
      expect(range.nextOffset).toBeGreaterThan(offset);
      expect(range.nextOffset - offset).toBeLessThanOrEqual(113);
      recovered += range.text;
      offset = range.nextOffset;
    } while (offset < Buffer.byteLength(text));
    expect(recovered).toBe(text);
    expect(JSON.parse(await reader.read(f.handle, offset, 1)).text).toBe("");
    expect((await reopened.loadSession(sessionId))?.entries).toEqual([f.entry]);
  });

  it("rejects another session's guessed handle without reading its blob", async () => {
    const f = await savedOutput("private evidence".repeat(100));
    const getBlob = vi.spyOn(f.store, "getBlob");
    const reader = f.processor.create(context("other-session" as SessionId), () => {});
    await expect(reader.read(f.handle, 0, 100)).rejects.toThrow("unavailable in this session");
    await expect(
      reader.read(f.handle, 0, 100, { find: "private", through: "evidence" }),
    ).rejects.toThrow("unavailable in this session");
    expect(getBlob).not.toHaveBeenCalled();
  });

  it.each([
    [-1, 1],
    [0, 0],
    [0, 8193],
    [0.5, 2],
    [100_000, 1],
  ])("rejects invalid range %s/%s", async (offset, length) => {
    const f = await savedOutput("evidence".repeat(100));
    await expect(
      f.processor.create(context(), () => {}).read(f.handle, offset, length),
    ).rejects.toThrow(/range|offset/);
  });

  it("rechecks authorization after loading the session before any blob access", async () => {
    const f = await savedOutput("evidence".repeat(100));
    const load = f.store.loadSession.bind(f.store);
    let permitted = true;
    vi.spyOn(f.store, "loadSession").mockImplementation(async (id) => {
      const snapshot = await load(id);
      permitted = false;
      return snapshot;
    });
    const getBlob = vi.spyOn(f.store, "getBlob");
    const reader = f.processor.create(context(), () => {
      if (!permitted) throw Error("revoked");
    });
    await expect(reader.read(f.handle, 0, 100)).rejects.toThrow("revoked");
    expect(getBlob).not.toHaveBeenCalled();
  });
});

it("uses the configured read deadline but leaves document termination to its own timeout", () => {
  let expire: (() => void) | undefined;
  const dispose = vi.fn();
  const deadline = vi.fn((_ms: number, callback: () => void) => {
    expire = callback;
    return dispose;
  });
  const factory = readToolDeadlines({ deadline, sleep: async () => {} }, 37);
  const parent = new AbortController();
  expect(factory.start("read_document", parent.signal)).toBeUndefined();
  expect(deadline).not.toHaveBeenCalled();
  const read = factory.start("read", parent.signal);
  expect(deadline).toHaveBeenCalledWith(37, expect.any(Function));
  expect(read?.signal.aborted).toBe(false);
  expire?.();
  expect(read?.signal.aborted).toBe(true);
  expect(read?.timeoutMessage).toBe("tool call timed out after 37ms");
  read?.dispose();
  expect(dispose).toHaveBeenCalledOnce();
});
