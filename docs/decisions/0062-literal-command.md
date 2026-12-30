# ADR 0062 — Constrain literal commands before approval

2026-12-30 · Accepted

[ADR 0061](0061-command-report.md) closes the loop after a successful receipt.
The model could still augment the first command with status markers or checks.
A prompt alone does not bind an approval to the user's literal instruction.

The window reuses the existing narrow single-command grammar. For an ordinary
unsteered parent run it can restrict the active tool set to a single existing
tool. This never grants a missing tool. The window requests the existing shell
and retains its schema, validation, sandbox, policy, digest and approvals.
Only a single foreground call in the selected root with exactly the supplied
command is admissible. Literal whitespace matters. The original provider
arguments remain in history. A mismatch or a batch receives paired failures
before preparation. The model may correct its call within the same budget.
No substitute arguments are executed.

A complete successful receipt closes tool use even after a preflight correction.
An incomplete result or a failed execution leaves read-only inspection available
without permitting another write. Unknown outcomes still stop the run. A fresh
steering message restores normal tools and workspace facts on a new request.
Explicit declines retain [ADR 0060](0060-explicit-decline.md). General tasks,
explicit verification, subagents and evidence-answer mode retain their paths.

## Model experience

The original shell description is prefixed with a constant instruction.

> One foreground call at the workspace root. Copy the user's command exactly into command. The receipt supplies exit code and output. Do not add flags, wrappers, output markers or checks.

An out-of-scope call gets this bounded feedback.

> No calls ran. Submit one foreground shell call with the exact command from the user message, without additions. Omit cwd for the workspace root.

In this narrow mode the session fact reads `Workspace: .`. The real root
is still used to collect project instructions, validate workspace identity,
check permissions, bind approvals and run tools. General tasks retain the
absolute path. Neither workspace-specific facts from other sources nor user
history are discarded to force cache hits.

Only one tool definition is sent on the initial request. Its prefix has
fixed cost independent of the command and root. The command remains in user
content. Corrections append one result per rejected call. A transition to
inspection or ordinary tools changes the catalog. The request record captures
the actual tool list, system and messages. Equivalent fresh roots with the same
instructions can share a request prefix. Service-side reuse remains best effort.
