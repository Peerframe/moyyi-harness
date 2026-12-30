import { expect, it } from "vitest";
import type { SessionSnapshot, TranscriptEntry } from "../contracts/index.ts";
import { effects, entries } from "../contracts/persisted/fixtures/v1.ts";
import { entries as spill } from "../contracts/persisted/fixtures/v2.ts";
import { windowCatalog, windowToolOrder } from "./tool-catalog.ts";

function snapshot(change: Partial<SessionSnapshot> = {}): SessionSnapshot {
  const first = entries[0];
  if (!first) throw Error("fixture");
  return {
    sessionId: first.sessionId,
    workspaceRoot: "/workspace",
    headEntryId: entries.at(-1)?.id ?? null,
    entries,
    effects: [],
    runs: [],
    leases: [],
    ...change,
  };
}

it("groups output retrieval and MCP tools after the common built-ins only for DeepSeek", () => {
  for (const provider of [undefined, "anthropic", "kimi", "scripted"])
    expect(windowToolOrder(provider)).toEqual({});
  const { toolGroup } = windowToolOrder("deepseek");
  if (!toolGroup) throw Error("Missing DeepSeek tool groups");
  expect(["read", "read_document", "shell_output", "undo", "mcp_helper"].map(toolGroup)).toEqual([
    0, 0, 0, 0, 0,
  ]);
  expect(toolGroup("read_tool_output")).toBe(1);
  expect(toolGroup("mcp__moyyi__read_tool_output")).toBe(2);
});

it("checks only handles retained for this request without changing the granted schemas", () => {
  const before = windowCatalog(snapshot());
  const after = windowCatalog(snapshot(), new Set(["bg_1"]));
  expect(before.deferred.size).toBe(0);
  expect(after.deferred).toEqual(before.deferred);
  expect(after.descriptions).toEqual(before.descriptions);
  expect(before.descriptions.get("todo_write")).toMatch(/Optional/);
  for (const name of ["shell_output", "shell_stop"]) {
    expect(before.validateTarget(name, { handle: "bg_1" })).toMatch(/background handle/);
    expect(after.validateTarget(name, { handle: "bg_1" })).toBeUndefined();
    expect(after.validateTarget(name, { handle: "bg_2" })).toMatch(/background handle/);
  }
});

it("resolves output references across compaction but never trusts a handle in text", () => {
  const handle = `tool-output:${"1".repeat(64)}`;
  const template = entries[0];
  if (!template) throw Error("fixture");
  const mention: TranscriptEntry = {
    ...template,
    body: { kind: "user_message", steering: false, content: [{ type: "text", text: handle }] },
  };
  const before = windowCatalog(snapshot({ entries: [mention] }));
  const after = windowCatalog(snapshot({ entries: [...spill, ...entries] }));
  expect(before.deferred).toEqual(after.deferred);
  expect(before.validateTarget("read_tool_output", { handle })).toMatch(/tool-output handle/);
  expect(after.validateTarget("read_tool_output", { handle })).toBeUndefined();
  expect(after.validateTarget("read_tool_output", { handle: handle.replace("1", "2") })).toMatch(
    /tool-output handle/,
  );
});

it("keeps undo stable and checks the exact successful write even across compaction", () => {
  const first = effects[0];
  if (!first) throw Error("fixture");
  const writes = [{ ...first, state: "succeeded" as const }];
  const before = windowCatalog(snapshot({ effects }));
  const after = windowCatalog(snapshot({ effects: writes }));
  expect(before.deferred.has("undo")).toBe(false);
  expect(after.deferred).toEqual(before.deferred);
  expect(after.descriptions).toEqual(before.descriptions);
  const target = { snapshotId: first.id };
  expect(before.validateTarget("undo", target)).toMatch(/successful write/);
  expect(after.validateTarget("undo", target)).toBeUndefined();
  expect(after.validateTarget("undo", { snapshotId: "unrelated" })).toMatch(/successful write/);
  expect(before.validateTarget("edit", {})).toBeUndefined();
  for (const state of ["started", "failed", "unknown"] as const) {
    const catalog = windowCatalog(snapshot({ effects: [{ ...first, state }] }));
    expect(catalog.validateTarget("undo", target)).toMatch(/successful write/);
  }
  const withOutput = windowCatalog(snapshot({ entries: [...spill, ...entries], effects: writes }));
  expect(withOutput.deferred).toEqual(before.deferred);
  expect(withOutput.validateTarget("undo", target)).toBeUndefined();
});
