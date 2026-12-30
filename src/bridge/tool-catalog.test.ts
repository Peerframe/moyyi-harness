import { expect, it } from "vitest";
import type { SessionSnapshot, TranscriptEntry } from "../contracts/index.ts";
import { effects, entries } from "../contracts/persisted/fixtures/v1.ts";
import { entries as spill } from "../contracts/persisted/fixtures/v2.ts";
import { windowCatalog } from "./tool-catalog.ts";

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

function shell(rawArguments: string): TranscriptEntry {
  const assistant = entries[1];
  if (assistant?.body.kind !== "assistant_message") throw Error("fixture");
  const call = assistant.body.content.find((part) => part.type === "tool_call");
  if (!call) throw Error("fixture");
  return {
    ...assistant,
    body: { ...assistant.body, content: [{ ...call, name: "shell", rawArguments }] },
  };
}

it("keeps the catalog small across foreground calls, invalid arguments and unsettled writes", () => {
  const session = snapshot({
    entries: [shell("{"), shell('{"background":"true"}'), shell('{"command":"pwd"}'), ...entries],
    effects,
  });
  const { deferred, descriptions } = windowCatalog(session);
  expect(deferred).toEqual(new Set(["shell_stop", "shell_output", "undo", "read_tool_output"]));
  expect(descriptions.get("todo_write")).toMatch(/Optional/);
});

it("makes controls available for background calls even before the latest compaction", () => {
  const history = [shell('{"command":"node work.mjs","background":true}'), ...entries.slice(2)];
  expect(windowCatalog(snapshot({ entries: history })).deferred).toEqual(
    new Set(["read_tool_output", "undo"]),
  );
});

it("unlocks stored outputs and undo independently, preserving both across later turns", () => {
  const first = effects[0];
  if (!first) throw Error("fixture");
  const writes = [{ ...first, state: "succeeded" as const }];
  const history = [...spill, ...entries];
  const withOutput = windowCatalog(snapshot({ entries: history }));
  expect(withOutput.deferred.has("read_tool_output")).toBe(false);
  expect(withOutput.deferred.has("undo")).toBe(true);
  const withWrite = windowCatalog(snapshot({ effects: writes }));
  expect(withWrite.deferred.has("undo")).toBe(false);
  expect(withWrite.deferred.has("read_tool_output")).toBe(true);
  expect(windowCatalog(snapshot({ entries: history, effects: writes })).deferred).toEqual(
    new Set(["shell_stop", "shell_output"]),
  );
});
