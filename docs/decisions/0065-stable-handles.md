# ADR 0065 — Keep background and saved-output tools stable

2026-12-30 · Accepted

This replaces the remaining conditional visibility rules in [ADR 0063](0063-window-tool-catalog.md)
and uses [ADR 0064](0064-stable-undo.md) to reject missing targets before preparation.
Permission filtering still comes first. An ordinary window request with process
access now includes `shell_output` and `shell_stop` from the start. Both view
and work include `read_tool_output`. The existing descriptions, schemas and
order stay unchanged when a tool returns a handle. A literal foreground
command still takes its own narrower path. Other clients keep their defaults.

On each regular request the runtime copies the retained handle names for the
current session from its bounded background registry. This does not drain
output. A command started by the current response cannot make a guessed
handle valid in the same response. Exited processes can still have unread
output. Closing the runtime invalidates the process registry. Checks at
execution still enforce actual membership, authorization and cancellation.
A missing background handle receives this paired failure before approval.

> Use a background handle returned by shell in this running session.

The window checks saved output only on an attempted range read. A reference
in the session journal qualifies even for an unsuccessful observation or an
entry covered by compaction. Mentioning a handle in a message does not
qualify. The reader rechecks the session, digest, length, offset, UTF-8
boundaries and access at execution. A missing reference gets this failure.

> Use a tool-output handle returned in this session.

The first request pays for the additional definitions. Later requests reuse
the same ordered tool list while permissions and host configuration stay
fixed. There is no warm-up or persistent process mapping. Provider cache
reuse remains opportunistic. See the [paired background and output measurements](../tasks/2026-12-30-stable-handles.md).
