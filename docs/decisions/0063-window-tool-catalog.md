# ADR 0063 — Defer tools without targets in the window

2026-12-30 · Accepted

The literal command constraint in [ADR 0062](0062-literal-command.md) is too narrow
for investigation, edits and verification. For ordinary parent requests the window
offers the permitted tools for discovery and action immediately. A trusted optional
runtime hook can remove names and substitute descriptions. It cannot change a
schema, validation, the approval gate or the set of granted tools. The same subset
is used to prepare calls. An unavailable name receives the normal tool error.

- A prior assistant shell call with boolean `background: true` makes `shell_output`
  and `shell_stop` eligible. A denied start can expose their descriptions too.
  The process registry still checks the actual handle.
- A stored output reference makes `read_tool_output` eligible.
- A successful snapshot-backed effect makes `undo` eligible. The file service
  still checks the snapshot and the current file.

Recompute this from the session journal on each step, including entries covered
by compaction. No additional state is persisted. The subset grows monotonically
for a fixed grant. Resuming in view mode still filters writes first. A newly
eligible tool can invalidate part of the provider cache mid-task. Grouped reads
are encouraged and the existing checklist is optional for routine work. The
window overrides only its description with the following text.

> Optional checklist for long work or requested progress tracking. Send the complete list, at most one in_progress. Group independent reads and avoid status-only steps.

The model-facing workspace fact uses `.`. The context builder appends the real
root as JSON-quoted data to the first visible user or compaction message, once
per rendered request. This leaves stable system text and repeated task text
ahead of the changing root. The rendered request is recorded. The source journal,
workspace grants, project instructions and execution directory remain unchanged.
Project-specific instructions can still vary the prefix. There is no synthetic
padding, warm-up, response reuse or local cache of model answers.

Literal commands, a new steering instruction in the active run, evidence-answer
mode and subagents keep their own paths. The last-request and explicit-refusal
rules still take priority. No keyword routing or extra model call is required.
See the [paired window trials](../tasks/2026-12-30-multi-step.md).
