import { isUtf8 } from "node:buffer";
import { createHash } from "node:crypto";
import {
  canonicalizeJson,
  parseStrictJson,
  presentToolOutput,
  type ReadToolDeadlines,
  type RunId,
  type RuntimeEvent,
  type Scheduler,
  type SessionStore,
  type ToolCallPart,
  type ToolContext,
  type ToolOutputMarkers,
  type ToolOutputReaderFactory,
  type ToolResultProcessor,
  toolOutputHandle,
} from "../contracts/index.ts";

const encoder = new TextEncoder();
const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
const size = (value: unknown) => encoder.encode(canonicalizeJson(value)).byteLength;
const shortReminder = "Runtime reminder: repeated call; check existing evidence.";
const handleCapacityError = "Tool output limit cannot fit an output retrieval handle";
// Only successful observations already stored in full get a smaller first preview.
const successPreviewBytes = 2 * 1024;

function literal(value: string | undefined): Buffer | undefined {
  if (value === undefined) return undefined;
  if (
    typeof value !== "string" ||
    !value ||
    value.length > 512 ||
    !value.isWellFormed() ||
    [...value].length > 256
  )
    throw Error("Tool output markers require 1 to 256 Unicode characters");
  return Buffer.from(value);
}

/** Counting follows model call order, not the completion order of parallel reads. */
export class RuntimeToolResults implements ToolResultProcessor, ToolOutputReaderFactory {
  private readonly chains = new Map<RunId, { key: string; count: number }>();
  private readonly reminders = new Map<RunId, Map<string, string>>();
  private readonly thresholds: readonly number[];
  private readonly store: SessionStore;

  constructor(store: SessionStore, thresholds: readonly number[] = [3, 5, 8]) {
    this.store = store;
    if (
      !thresholds.length ||
      thresholds.some((n) => !Number.isSafeInteger(n) || n < 2) ||
      new Set(thresholds).size !== thresholds.length
    )
      throw Error("Repeat thresholds must be distinct integers >= 2");
    this.thresholds = [...thresholds].sort((a, b) => a - b);
  }

  observe(event: RuntimeEvent): void {
    const runId =
      event.type === "run.finished"
        ? event.runId
        : event.type === "entry.appended" && event.entry.body.kind === "user_message"
          ? event.entry.runId
          : null;
    if (runId) {
      this.chains.delete(runId);
      this.reminders.delete(runId);
    }
  }

  begin(runId: RunId, calls: readonly ToolCallPart[]): void {
    const reminders = new Map<string, string>();
    for (const call of calls) {
      let args = call.rawArguments;
      try {
        args = canonicalizeJson(parseStrictJson(args, 64 * 1024));
      } catch {
        /* Invalid calls still receive an ordinary result. */
      }
      const key = canonicalizeJson([call.name, args]);
      const previous = this.chains.get(runId);
      const count = previous?.key === key ? previous.count + 1 : 1;
      this.chains.set(runId, { key, count });
      if (this.thresholds.includes(count))
        reminders.set(
          call.callId,
          count === this.thresholds[0]
            ? "Runtime reminder: this identical tool call has repeated. Check the evidence already returned and whether another call will add information."
            : `Runtime reminder: this identical tool call has repeated ${count} times. Reassess the approach, use the existing evidence, or report the blocker. This reminder does not forbid another call.`,
        );
    }
    this.reminders.set(runId, reminders);
  }

  async process(
    input: Parameters<ToolResultProcessor["process"]>[0],
  ): ReturnType<ToolResultProcessor["process"]> {
    const reminder = this.reminders.get(input.runId)?.get(input.result.callId);
    const original = input.result.content;
    const textOnly = original.every((part) => part.type === "text");
    const reminders = reminder ? [reminder, shortReminder] : [];
    if (size(original) <= input.maxOutputBytes) {
      for (const text of reminders) {
        const content = [...original, { type: "text" as const, text }];
        if (size(content) <= input.maxOutputBytes) return { result: { ...input.result, content } };
      }
      // Advice must never turn a bounded observation into an oversized result or a failed run.
      return { result: input.result };
    }
    if (!textOnly) return { result: input.result };
    // Store only the observation. A runtime reminder is guidance, not part of the captured data.
    const text = original.map((part) => (part.type === "text" ? part.text : "")).join("\n");
    const bytes = encoder.encode(text);
    if (bytes.byteLength > 64 * 1024 * 1024)
      throw Error("Tool output exceeds the existing blob limit");
    const blob = await this.store.putBlob(bytes);
    const outputBlob = { callId: input.result.callId, blob, bytes: bytes.byteLength };
    const previewLimit =
      input.result.status === "succeeded"
        ? Math.min(input.maxOutputBytes, successPreviewBytes)
        : input.maxOutputBytes;
    for (const candidate of [...reminders, undefined]) {
      // Joining two serialized one-part arrays replaces their closing/opening brackets with
      // one comma. Reserve the exact added bytes, then let the preview use the remaining cap.
      const reserved = candidate ? size([{ type: "text", text: candidate }]) - 1 : 0;
      try {
        const preview = presentToolOutput(text, outputBlob, previewLimit - reserved);
        return {
          result: {
            ...input.result,
            content: [
              { type: "text", text: preview },
              ...(candidate ? [{ type: "text" as const, text: candidate }] : []),
            ],
          },
          outputBlob,
        };
      } catch (error) {
        if (!candidate || !(error instanceof Error) || error.message !== handleCapacityError)
          throw error;
      }
    }
    throw Error(handleCapacityError);
  }

  create(context: ToolContext, guard: () => void) {
    return {
      read: async (
        handle: string,
        offset: number,
        length: number,
        markers: ToolOutputMarkers = {},
      ): Promise<string> => {
        guard();
        if (!context.sessionId || !/^tool-output:[a-f0-9]{64}$/.test(handle))
          throw Error("Tool output handle is unavailable in this session");
        if (
          !Number.isSafeInteger(offset) ||
          offset < 0 ||
          !Number.isSafeInteger(length) ||
          length < 1 ||
          length > 8192
        )
          throw Error("Tool output range requires offset >= 0 and length between 1 and 8192 bytes");
        const find = literal(markers.find);
        const through = literal(markers.through);
        const pages = markers.pages === undefined ? 1 : markers.pages;
        if (pages !== 1 && (pages !== 2 || !through))
          throw Error("Tool output pages must be 1, or 2 with a through marker");
        const session = await this.store.loadSession(context.sessionId);
        guard();
        const ref = session?.entries
          .flatMap((entry) =>
            entry.body.kind === "tool_results" ? (entry.body.outputBlobs ?? []) : [],
          )
          .find((ref) => toolOutputHandle(ref) === handle);
        if (!ref) throw Error("Tool output handle is unavailable in this session");
        const bytes = await this.store.getBlob(ref.blob);
        guard();
        if (
          !bytes ||
          bytes.byteLength !== ref.bytes ||
          !isUtf8(bytes) ||
          `sha256:${createHash("sha256").update(bytes).digest("hex")}` !== ref.blob
        )
          throw Error("Recorded tool output is missing or invalid");
        if (offset > bytes.length)
          throw Error("Tool output offset exceeds the recorded byte length");
        const data = Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength);
        const match = find ? data.indexOf(find, offset) : offset;
        let start = match < 0 ? data.length : match;
        while (start < data.length && ((data[start] ?? 0) & 0xc0) === 0x80) start++;
        const stop = through ? data.indexOf(through, start) : -1;
        const endOffset = through && stop >= 0 ? stop + through.length : null;
        const boundary = (at: number) => {
          // Leave a split terminator intact for a continuation with the same through marker.
          if (endOffset !== null && at > stop && at < endOffset) return stop;
          while (at > start && at < data.length && ((data[at] ?? 0) & 0xc0) === 0x80) at--;
          return at;
        };
        const render = (end: number) =>
          canonicalizeJson({
            handle,
            offset: start,
            nextOffset: end,
            totalBytes: data.length,
            ...(find ? { found: match >= 0 } : {}),
            ...(through ? { endOffset } : {}),
            text: decoder.decode(data.subarray(start, end)),
          });
        const fits = (end: number) =>
          size([{ type: "text", text: render(end) }]) <= context.limits.maxOutputBytes;
        let end = boundary(Math.min(endOffset ?? data.length, start + length));
        // Resolve both pages against this single verified blob. Only extend a read
        // when it reaches the exact terminator within the existing serialized budget.
        if (
          pages === 2 &&
          endOffset !== null &&
          endOffset > end &&
          endOffset - start <= length * 2 &&
          fits(endOffset)
        ) {
          end = endOffset;
        } else if (!fits(end)) {
          // Escaping can expand a page considerably. Search the serialized budget in logarithmic steps.
          let low = start;
          let high = end - 1;
          while (low < high) {
            const middle = Math.ceil((low + high) / 2);
            if (fits(boundary(middle))) low = middle;
            else high = middle - 1;
          }
          end = boundary(low);
        }
        if (
          (end === start && (start < data.length || !fits(start))) ||
          (find && match >= 0 && end < start + find.length)
        )
          throw Error("Tool output range cannot fit the current output limit");
        guard();
        return render(end);
      },
    };
  }
}

export function readToolDeadlines(scheduler: Scheduler, milliseconds = 30_000): ReadToolDeadlines {
  if (!Number.isSafeInteger(milliseconds) || milliseconds < 1 || milliseconds > 2_147_483_647)
    throw Error("Read tool timeout must be a positive bounded integer");
  return {
    start(tool, signal) {
      // These own their deadlines: the document parser, MCP calls and sub-agent runs.
      if (tool === "read_document" || tool === "agent" || tool.startsWith("mcp__"))
        return undefined;
      const controller = new AbortController();
      let expired = false;
      const dispose = scheduler.deadline(milliseconds, () => {
        if (!signal.aborted) {
          expired = true;
          controller.abort();
        }
      });
      return {
        signal: AbortSignal.any([signal, controller.signal]),
        get timeoutMessage() {
          return expired ? `tool call timed out after ${milliseconds}ms` : undefined;
        },
        dispose,
      };
    },
  };
}
