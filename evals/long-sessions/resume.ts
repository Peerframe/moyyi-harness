import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { RuntimeEvent } from "../../src/contracts/index.ts";
import {
  deepSeekFixture,
  deepSeekTextFixture,
  deepSeekToolFixture,
} from "../../src/plugins/provider-deepseek/fixtures.ts";
import { deepSeekProfile } from "../../src/plugins/provider-deepseek/index.ts";
import { kimiFixture, kimiFixtureTransport } from "../../src/plugins/provider-kimi/fixtures.ts";
import { kimiProfile } from "../../src/plugins/provider-kimi/index.ts";
import { createRuntime, type Runtime } from "../../src/runtime/index.ts";
import { fixtureTransport, runSession } from "../deepseek/scenario.ts";

// OpenCode's failed-stream regression cases adapted to separate Moyyi transcript entries.
// See ADR 0057. Exercise both production codecs with synthetic bytes and real persistence.
export async function checkResume(provider: "deepseek" | "kimi", cutoff: boolean) {
  const args = JSON.stringify({ path: "created.txt", text: "once" });
  const partial = "Untrusted unfinished fragment";
  const reasoning = "Incomplete reasoning";
  const next = "Continue without repeating the write.";
  const ds = fixtureTransport([
    deepSeekToolFixture("create", args),
    cutoff
      ? deepSeekFixture(
          [
            { type: "reasoning", text: reasoning },
            { type: "message", text: partial },
          ],
          { status: "incomplete" },
        )
      : deepSeekFixture([{ type: "message", text: partial }]).slice(0, -1),
    deepSeekTextFixture("Resumed."),
  ]);
  const kimi = kimiFixtureTransport([
    kimiFixture({
      reasoning: "Create once.",
      calls: [{ name: "create", id: "fixture_call_1", arguments: args }],
    }),
    cutoff
      ? kimiFixture({ reasoning, text: partial, finishReason: "length" })
      : kimiFixture({ text: partial }).replace("data: [DONE]\n\n", ""),
    kimiFixture({ text: "Resumed." }),
  ]);
  const { requests } = provider === "deepseek" ? ds : kimi;
  const directory = mkdtempSync(join(tmpdir(), "moyyi-resume-"));
  const workspace = join(directory, "workspace");
  const open = () =>
    createRuntime({
      dataDirectory: join(directory, "data"),
      workspaceWrites: { roots: [workspace], approval: "allow" },
      limits: { maxRetries: 0 },
      ...(provider === "deepseek"
        ? { model: deepSeekProfile.origin, deepseek: { transport: ds.transport } }
        : { model: kimiProfile.origin, kimi: { transport: kimi.transport } }),
    });
  let runtime: Runtime | undefined;
  try {
    mkdirSync(workspace);
    runtime = await open();
    const first = await runSession(runtime, workspace, "Create created.txt containing once.");
    assert.equal(first.outcome.kind, cutoff ? "budget_exhausted" : "failed");
    assert.deepEqual(first.effectStates, ["succeeded"]);
    assert.equal(requests.length, 2);
    const last = first.entries.findLast((entry) => entry.body.kind === "assistant_message");
    assert(last?.body.kind === "assistant_message");
    assert.equal(last.body.stopReason, cutoff ? "max_tokens" : "interrupted");
    assert(JSON.stringify(last.body.content).includes(partial));
    await runtime.close();

    runtime = await open();
    const events: RuntimeEvent[] = [];
    runtime.subscribe((event) => events.push(event));
    const { sessionId } = last;
    await runtime.send({ type: "run.start", sessionId, input: [{ type: "text", text: next }] });
    await runtime.idle();
    assert.equal(
      events.findLast((event) => event.type === "run.finished")?.outcome.kind,
      "completed",
    );
    assert.equal(requests.length, 3);
    assert(!events.some((event) => event.type === "effect.updated"));
    const wire = JSON.stringify(requests[2]);
    assert(wire.includes(next));
    assert(!wire.includes(partial) && !wire.includes(reasoning));
    assert(wire.includes(`Runtime notice (${last.body.stopReason})`));
    assert.equal(wire.split("fixture_call_1").length - 1, 2, "one tool call and one result");
    assert.equal(wire.split("Tool result status: succeeded").length - 1, 1);
    assert.equal(readFileSync(join(workspace, "created.txt"), "utf8"), "once");
    await runtime.send({ type: "session.load", sessionId });
    const saved = events.find(
      (event) => event.type === "entry.appended" && event.entry.id === last.id,
    );
    assert(saved?.type === "entry.appended");
    assert.deepEqual(saved.entry, last);
  } finally {
    await runtime?.close();
    rmSync(directory, { recursive: true, force: true });
  }
}
