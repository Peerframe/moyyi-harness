import {
  type ActionDigest,
  canonicalizeJson,
  type Plugin,
  type ToolOutputMarkers,
} from "../../contracts/index.ts";

import { compactSection } from "./compact.ts";

export const toolOutputPlugin: Plugin = {
  name: "tool-output",
  apiVersion: 1,
  setup(host) {
    if (host.config !== undefined) throw Error("tool-output does not accept configuration");
    host.registerTool({
      name: "read_tool_output",
      description:
        "Read saved output by handle and UTF-8 byte offset (from 0). Short lookup: set find to the exact literal (256 bytes by default). Whole section: set through to the inclusive end literal and omit length (up to 16384 bytes). Continue at nextOffset without find if needed. Explicit length 1–8192 returns plain text.",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        properties: {
          handle: { type: "string", pattern: "^tool-output:[a-f0-9]{64}$" },
          offset: { type: "integer", minimum: 0, maximum: 67108864 },
          length: { type: "integer", minimum: 1, maximum: 8192 },
          find: { type: "string", minLength: 1, maxLength: 256 },
          through: { type: "string", minLength: 1, maxLength: 256 },
        },
        required: ["handle", "offset"],
      },
      effect: { class: "read", reversibility: "not_applicable", verification: "not_applicable" },
      async prepare(args, context) {
        context.signal.throwIfAborted();
        return {
          digest: "runtime-computes-action-digest" as ActionDigest,
          summary: "Read recorded output from this session",
          preconditions: [],
          payload: args,
        };
      },
      async execute(action, context) {
        context.signal.throwIfAborted();
        if (!context.toolOutputs) throw Error("Recorded tool output capability is unavailable");
        const { handle, offset, length, find, through } = action.payload as ToolOutputMarkers & {
          handle: string;
          offset: number;
          length?: number;
        };
        const section = through !== undefined && length === undefined;
        const limit =
          length ??
          (find !== undefined && !section
            ? Math.max(256, new TextEncoder().encode(find).byteLength)
            : 8192);
        const raw = await context.toolOutputs.read(handle, offset, limit, {
          ...(find !== undefined ? { find } : {}),
          ...(through !== undefined ? { through } : {}),
          ...(section ? { pages: 2 } : {}),
        });
        const text = section ? compactSection(raw) : raw;
        const content = [{ type: "text" as const, text }];
        if (through === undefined && limit >= 4096) {
          const page = JSON.parse(text);
          if (page.nextOffset - page.offset >= 4096 && page.nextOffset < page.totalBytes) {
            // Keep advice separate from source text and never displace evidence to fit it.
            const hint = {
              type: "text" as const,
              text: `If a requested end marker is still ahead, read ONE next page with offset=${page.nextOffset}, through set to that exact marker, and no length. Repeat until nextOffset reaches endOffset. Copy values verbatim.`,
            };
            if (
              new TextEncoder().encode(canonicalizeJson([...content, hint])).length <=
              context.limits.maxOutputBytes
            )
              content.push(hint);
          }
        }
        return { status: "succeeded", content };
      },
    });
  },
};
