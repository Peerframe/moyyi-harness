/**
 * The line protocol between moyyi (the window) and this core: one JSON object per line on
 * stdin/stdout, one process per turn. It carries only what the window shows or decides; the
 * client protocol in src/contracts stays the full interface.
 */

import type { WorkspaceSnapshot } from "../contracts/index.ts";
import type { BridgeUsage } from "./meter.ts";

/**
 * Version of this line protocol, reported by `status`. The window and this program are released
 * separately, so the window can check it before sending anything. Raise it when a side that does
 * not know a change would behave wrongly; a field the other side may safely ignore keeps it.
 */
export const BRIDGE_PROTOCOL = 1;

export type WindowPermission = "view" | "work" | "free";

export type WindowMessage =
  | {
      readonly type: "start";
      readonly workspace: string;
      readonly permission: WindowPermission;
      readonly text: string;
      /** Session key from an earlier `ready`. A missing or moved session ends with `lost`. */
      readonly resume?: string;
      /** Remaining requests under the window's explicit authorization. */
      readonly remaining?: number;
      /** Window-authored guidance, added to the system context. */
      readonly note?: string;
      /** The window's own tool server for this turn; the window asks before risky calls itself. */
      readonly tools?: { readonly command: string; readonly args: readonly string[] };
    }
  | { readonly type: "say"; readonly text: string }
  | {
      readonly type: "answer";
      readonly id: string;
      readonly allow: boolean;
      readonly finish?: true;
    }
  | { readonly type: "stop" };

export type FailureCode =
  | "setup"
  | "lost"
  | "auth"
  | "balance"
  | "busy"
  | "limit"
  | "unsettled"
  | "other";

export type BridgeMessage =
  | {
      readonly type: "ready";
      readonly session: string;
      readonly model: string;
      /** Paid requests this run may use; the core keeps the last one for an answer. */
      readonly limit: number;
    }
  /** A new assistant message begins; following `text` belongs to it. */
  | { readonly type: "block" }
  | { readonly type: "text"; readonly text: string }
  | { readonly type: "tool"; readonly id: string; readonly name: string; readonly args: unknown }
  | {
      readonly type: "result";
      readonly id: string;
      readonly status: string;
      readonly snapshot?: Omit<WorkspaceSnapshot, "beforeBlob" | "workspaceRoot"> & {
        readonly beforeIdentity: readonly [number, number] | null;
        readonly afterIdentity: readonly [number, number] | null;
      };
      readonly text: string;
    }
  | {
      readonly type: "ask";
      readonly id: string;
      readonly tool: string;
      readonly call: string;
      readonly summary: string;
      readonly detail: Readonly<Record<string, unknown>>;
    }
  | { readonly type: "unask"; readonly id: string }
  | ({ readonly type: "usage" } & BridgeUsage)
  | { readonly type: "dispatch"; readonly requests: number }
  | {
      readonly type: "done";
      /** How many `say` messages this end accounts for; a larger sent count means more follows. */
      readonly heard: number;
      readonly outcome: "completed" | "cancelled" | "failed";
      readonly code?: FailureCode;
      readonly detail?: string;
    };

const isText = (value: unknown): value is string => typeof value === "string";

/** Returns null for anything that is not an exact, known message; the caller stops the turn. */
export function parseWindowMessage(line: string): WindowMessage | null {
  let value: unknown;
  try {
    value = JSON.parse(line);
  } catch {
    return null;
  }
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const m = value as Record<string, unknown>;
  if (m.type === "stop") return { type: "stop" };
  if (m.type === "say") return isText(m.text) ? { type: "say", text: m.text } : null;
  if (m.type === "answer")
    return isText(m.id) &&
      typeof m.allow === "boolean" &&
      (m.finish === undefined || (m.finish === true && !m.allow))
      ? { type: "answer", id: m.id, allow: m.allow, ...(m.finish ? { finish: true as const } : {}) }
      : null;
  if (m.type !== "start") return null;
  const permission = (["view", "work", "free"] as const).find((p) => p === m.permission);
  if (!permission || !isText(m.workspace) || !isText(m.text)) return null;
  if (m.resume !== undefined && !isText(m.resume)) return null;
  if (
    m.remaining !== undefined &&
    (typeof m.remaining !== "number" ||
      !Number.isSafeInteger(m.remaining) ||
      m.remaining < 1 ||
      m.remaining > 500)
  )
    return null;
  if (m.note !== undefined && !isText(m.note)) return null;
  let tools: { command: string; args: string[] } | undefined;
  if (m.tools !== undefined) {
    const t = m.tools as { command?: unknown; args?: unknown } | null;
    if (!t || !isText(t.command) || !Array.isArray(t.args) || !t.args.every(isText)) return null;
    tools = { command: t.command, args: t.args };
  }
  return {
    type: "start",
    workspace: m.workspace,
    permission,
    text: m.text,
    ...(m.resume === undefined ? {} : { resume: m.resume }),
    ...(m.remaining === undefined ? {} : { remaining: m.remaining }),
    ...(m.note === undefined ? {} : { note: m.note }),
    ...(tools ? { tools } : {}),
  };
}
