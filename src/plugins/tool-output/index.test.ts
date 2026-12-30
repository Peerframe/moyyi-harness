import { expect, it, vi } from "vitest";
import type { PluginHost, RunId, ToolContext, ToolDefinition } from "../../contracts/index.ts";
import { toolOutputPlugin } from "./index.ts";

async function setupReader() {
  const tools: ToolDefinition[] = [];
  const host: PluginHost = {
    pluginName: "tool-output",
    config: undefined,
    registerTool: (tool) => tools.push(tool),
    registerModelProvider: vi.fn(),
    registerContextSource: vi.fn(),
    registerPolicyRule: vi.fn(),
    onEvent: vi.fn(),
    onDispose: vi.fn(),
  };
  await toolOutputPlugin.setup(host);
  const reader = tools[0];
  if (!reader) throw Error("Missing reader");
  return reader;
}

async function page(size: number, more: number, through?: string, budget = 32768) {
  const reader = await setupReader();
  const handle = `tool-output:${"a".repeat(64)}`;
  const record = JSON.stringify({
    handle,
    offset: 30,
    nextOffset: size + 30,
    totalBytes: size + 30 + more,
    text: "x".repeat(size),
  });
  const context: ToolContext = {
    runId: "read" as RunId,
    workspaceRoot: "/fixture",
    signal: new AbortController().signal,
    limits: { maxOutputBytes: budget },
    toolOutputs: { read: async () => record },
  };
  const command = await reader.prepare({ handle, offset: 30, length: 8192, through }, context);
  const { content } = await reader.execute(command, context);
  expect(content[0]).toEqual({ type: "text", text: record });
  return content;
}

it("appends separate guidance using the actual next offset only for a large unbounded page with more data", async () => {
  const content = await page(4500, 2000);
  expect(content[1]).toEqual({ type: "text", text: expect.stringMatching(/offset=4530.*through/) });
  expect(await page(256, 12000)).toHaveLength(1);
  expect(await page(4500, 0)).toHaveLength(1);
  expect(await page(4500, 2000, "END")).toHaveLength(1);
});
it("drops optional guidance before it could spill the original evidence", async () => {
  const plain = await page(4500, 2000, "END");
  const budget = new TextEncoder().encode(JSON.stringify(plain)).length;
  expect(await page(4500, 2000, undefined, budget)).toEqual(plain);
});

it("chooses one short range or one bounded section and respects explicit lengths", async () => {
  const reader = await setupReader();
  const handle = `tool-output:${"a".repeat(64)}`;
  const record = JSON.stringify({
    handle,
    offset: 0,
    nextOffset: 12,
    endOffset: 12,
    totalBytes: 12,
    text: "abc123xyzEND",
  });
  const read = vi.fn(async () => record);
  const context: ToolContext = {
    runId: "read" as RunId,
    workspaceRoot: "/fixture",
    signal: new AbortController().signal,
    limits: { maxOutputBytes: 32768 },
    toolOutputs: { read },
  };
  const run = async (args: Record<string, string | number>) => {
    const action = await reader.prepare({ handle, offset: 0, ...args }, context);
    return reader.execute(action, context);
  };
  await run({ find: "abc" });
  await run({ find: "界".repeat(100) });
  await run({ through: "END" });
  await run({ find: "abc", through: "END", length: 12 });
  await run({});
  expect(read.mock.calls).toEqual([
    [handle, 0, 256, { find: "abc" }],
    [handle, 0, 300, { find: "界".repeat(100) }],
    [handle, 0, 8192, { through: "END", pages: 2 }],
    [handle, 0, 12, { find: "abc", through: "END" }],
    [handle, 0, 8192, {}],
  ]);
});
