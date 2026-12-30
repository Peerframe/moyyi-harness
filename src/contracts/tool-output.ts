import type {
  RunId,
  SessionId,
  ToolCallPart,
  ToolOutputRef,
  ToolResultPart,
} from "./persisted/index.ts";
import { canonicalizeJson } from "./replay.ts";
import type { ToolContext } from "./tools.ts";

/** Trusted presentation hook. The executor still owns admission, recording and output bounds. */
export interface ToolResultProcessor {
  begin(runId: RunId, calls: readonly ToolCallPart[]): void;
  process(input: {
    readonly runId: RunId;
    readonly sessionId: SessionId;
    readonly result: ToolResultPart;
    readonly maxOutputBytes: number;
  }): Promise<{ readonly result: ToolResultPart; readonly outputBlob?: ToolOutputRef }>;
}

/** Exact, case-sensitive markers in the stored UTF-8 text. */
export interface ToolOutputMarkers {
  readonly find?: string;
  readonly through?: string;
  /** Opt in to a second page only to finish a literal-delimited section. */
  readonly pages?: 1 | 2;
}

export interface ToolOutputReader {
  /** UTF-8 byte ranges; the result reports the next valid boundary. */
  read(
    handle: string,
    offset: number,
    length: number,
    markers?: ToolOutputMarkers,
  ): Promise<string>;
}

export interface ToolOutputReaderFactory {
  create(context: ToolContext, assertAuthorized: () => void): ToolOutputReader;
}

/** Runtime-owned cooperative deadline; disposal never abandons a pending operation. */
export interface ToolDeadline {
  readonly signal: AbortSignal;
  readonly timeoutMessage: string | undefined;
  dispose(): void;
}

export interface ReadToolDeadlines {
  start(tool: string, signal: AbortSignal): ToolDeadline | undefined;
}

export const toolOutputHandle = (ref: ToolOutputRef): string => `tool-output:${ref.blob.slice(7)}`;

const retrievalHint = (ref: ToolOutputRef) =>
  `\nRetrieve with read_tool_output using handle="${toolOutputHandle(ref)}".`;
const shortLookup =
  " For a short value near byte N, start with offset=max(0,N-128) and length=256. Widen only if incomplete.";

const legacySectionLookup =
  " For a whole section ending at a known marker, make one read with through set to that exact marker, length=8192 and pages=2. Stop at endOffset.";

const priorSectionLookup =
  " For a whole section, use handle, offset and through (exact end marker) only. Omit length to read up to 16384 bytes. Stop at endOffset.";

const sectionLookup =
  " If an end marker is requested, set through to that exact marker on the FIRST read, even at a known offset. Omit length. Stop when nextOffset equals endOffset.";

/** Pure bounded projection; references and original records remain unchanged. */
export function presentToolOutput(text: string, ref: ToolOutputRef, maxBytes: number): string {
  const encoder = new TextEncoder();
  const bytes = encoder.encode(text);
  const decoder = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true });
  const boundary = (index: number) => {
    while (index > 0 && index < bytes.length && ((bytes[index] ?? 0) & 0xc0) === 0x80) index--;
    return index;
  };
  // Leave room for actual evidence and the handle under small host limits.
  const hint =
    retrievalHint(ref) +
    (maxBytes >= 512 ? shortLookup : "") +
    (maxBytes >= 1024 && ref.bytes > 8192 ? sectionLookup : "");
  const render = (keep: number) => {
    const head = boundary(Math.ceil(keep / 2));
    const tail = boundary(bytes.length - Math.floor(keep / 2));
    return `${decoder.decode(bytes.subarray(0, head))}\n[... ${tail - head} bytes omitted ...]\n${decoder.decode(bytes.subarray(tail))}${hint}`;
  };
  const fits = (value: string) =>
    encoder.encode(canonicalizeJson([{ type: "text", text: value }])).byteLength <= maxBytes;
  if (!fits(render(0))) throw Error("Tool output limit cannot fit an output retrieval handle");
  let low = 0;
  // The marker and handle cost more than any rounding at a UTF-8 boundary.
  // Avoid decoding and serializing megabytes just to select a small preview.
  let high = Math.min(maxBytes, Math.max(0, bytes.length - 1));
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (fits(render(middle))) low = middle;
    else high = middle - 1;
  }
  return render(low);
}

/** Shorten an already recorded preview without inventing a new full-output byte count. */
export function pruneToolOutput(preview: string, ref: ToolOutputRef): string {
  const suffix = retrievalHint(ref);
  // Strip only a known suffix bound to this reference. Older previews used a full-page example.
  const legacy = `\nRetrieve with read_tool_output(handle="${toolOutputHandle(ref)}", offset=0, length=8192).`;
  const match = [
    suffix + shortLookup + sectionLookup,
    suffix + shortLookup + priorSectionLookup,
    suffix + shortLookup + legacySectionLookup,
    suffix + shortLookup,
    suffix,
    legacy,
  ].find((hint) => preview.endsWith(hint));
  const body = match ? preview.slice(0, -match.length) : preview;
  const points = [...body];
  return `${points.slice(0, 96).join("")}\n[... earlier preview shortened; full output ${ref.bytes} bytes ...]\n${points.slice(-96).join("")}${suffix}`;
}
