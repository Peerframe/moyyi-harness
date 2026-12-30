import type { SessionSnapshot } from "../contracts/index.ts";

// Delay tools that cannot yet have a target. Use the entire session so a
// summary, a new turn or a failed read never hides a previously issued handle.
export function windowCatalog(snapshot: SessionSnapshot) {
  const deferred = new Set(["shell_output", "shell_stop", "read_tool_output", "undo"]);
  for (const effect of snapshot.effects) {
    if (effect.state === "succeeded" && effect.profile.reversibility === "snapshot") {
      deferred.delete("undo");
      break;
    }
  }
  for (const { body } of snapshot.entries) {
    if (body.kind === "tool_results" && body.outputBlobs?.length)
      deferred.delete("read_tool_output");
    if (body.kind === "assistant_message" && deferred.has("shell_stop")) {
      for (const part of body.content) {
        if (part.type !== "tool_call" || part.name !== "shell") continue;
        try {
          if (JSON.parse(part.rawArguments)?.background !== true) continue;
          // The process registry still validates the actual session and handle.
          deferred.delete("shell_output");
          deferred.delete("shell_stop");
          break;
        } catch {
          // Invalid arguments cannot have started a process.
        }
      }
    }
    if (!deferred.has("shell_stop") && !deferred.has("read_tool_output")) break;
  }
  return {
    deferred,
    descriptions: new Map([
      [
        "todo_write",
        "Optional checklist for long work or requested progress tracking. Send the complete list, at most one in_progress. Group independent reads and avoid status-only steps.",
      ],
    ]),
  };
}
