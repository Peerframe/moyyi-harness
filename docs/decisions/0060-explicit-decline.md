# ADR 0060 — End tool use on an explicit window decline

2026-12-30 · Accepted

A model can respond to a denied command by asking for a syntactically different command
or checking whether anything happened. Matching command strings cannot establish equivalent
intent. The window therefore sends the optional `finish: true` flag on an explicit negative
answer to a bridge approval. Plugin policy blocks, a message replacing a prompt and ordinary
negative answers without that flag keep their existing behavior. A preflight failure is
never a user decision. Older windows and other clients need no changes.

After approval ID, digest, cancellation and policy revision checks, the core latches the
decision on the current run. Pending sibling approvals are released. The executor denies
unstarted calls from that batch with paired results before preparing them. A read already
in flight may complete. Earlier effects stay recorded. The model-visible denial reports
that the call did not run and prohibits retry or circumvention. This bounded text is
appended to the tool result, preserving the existing prefix. No transcript format changes.

Unless the user has supplied new input, the next request uses the existing final-answer
notice and tool choice of none. The tool list stays stable and this attempt consumes
the same run budget. No step summary is scheduled just to explain the refusal. If the
provider still sends tool calls they are paired without execution and the response fails.
The window suppresses automatic handoff on that refusal. New user input permits tools
again on a fresh request, never retroactively for the denied batch.

This intentionally stops unrelated queued tools in the same batch. It does not persist
a ban on future turns or automatically undo completed work. The positive path still permits
additional tools to verify distinct outcomes. Shell guidance distinguishes execution
evidence from evidence of broader task success.
