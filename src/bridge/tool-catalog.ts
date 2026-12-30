import { type SessionSnapshot, toolOutputHandle } from "../contracts/index.ts";

// Keep the common built-ins ahead of evolving retrieval options and the window's
// variable MCP catalog. Never change groups as a session acquires handles.
function deepSeekToolGroup(name: string) {
  if (name.startsWith("mcp__")) return 2;
  return name === "read_tool_output" ? 1 : 0;
}

export function windowToolOrder(provider: string | undefined) {
  return provider === "deepseek" ? { toolGroup: deepSeekToolGroup } : {};
}

// Permission filtering happens before this hook. Keep the granted schemas
// stable. Check targets against the pre-request state, even within a batch.
export function windowCatalog(
  snapshot: SessionSnapshot,
  backgroundHandles: ReadonlySet<string> = new Set(),
) {
  return {
    deferred: new Set<string>(),
    validateTarget(name: string, args: unknown) {
      if (name === "shell_output" || name === "shell_stop" || name === "read_tool_output") {
        const handle = args && typeof args === "object" && "handle" in args ? args.handle : null;
        if (name === "read_tool_output") {
          // Include records covered by compaction and observations from failed tools.
          if (
            !snapshot.entries.some(
              ({ body }) =>
                body.kind === "tool_results" &&
                body.outputBlobs?.some((ref) => toolOutputHandle(ref) === handle),
            )
          )
            return "Use a tool-output handle returned in this session.";
        } else if (typeof handle !== "string" || !backgroundHandles.has(handle)) {
          return "Use a background handle returned by shell in this running session.";
        }
        return;
      }
      if (name !== "undo") return;
      const id = args && typeof args === "object" && "snapshotId" in args ? args.snapshotId : null;
      if (
        !snapshot.effects.some(
          (effect) =>
            effect.id === id &&
            effect.state === "succeeded" &&
            effect.profile.class === "workspace_write" &&
            effect.profile.reversibility === "snapshot",
        )
      )
        return "Use a snapshotId from a successful write in this session.";
    },
    descriptions: new Map([
      [
        "todo_write",
        "Optional checklist for long work or requested progress tracking. Send the complete list, at most one in_progress. Group independent reads and avoid status-only steps.",
      ],
    ]),
  };
}
