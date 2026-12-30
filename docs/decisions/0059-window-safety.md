# ADR 0059 — Window handoff, write attribution and cleanup

2026-12-29 · Accepted

The window controls its grants. Both status and start reject conflicting workspace,
policy, custom store, host MCP, development plugin or nested agent configuration.
The embedding host filters unavailable built-ins before context construction and
execution. The window MCP server remains permitted and exposes its own filtered list.
An installed host module remains trusted executable code. Internal summary entries
contribute to usage but never to the public response. The window enforces one budget
across handoffs. A new run samples the remaining allowance at admission before
compaction and final-answer reservation. Network retries are disabled for this
embedding because a lost response may have followed a successful dispatch.

The recorded snapshot is already bound to an approved effect. A host-only observer
receives it after read-back verification, enriched with ephemeral local file identities.
Only a corresponding successful result for this workspace and active run can publish a
receipt to the window. Neither model-provided paths nor clipped diagnostic text prove
ownership. The old snapshot schema and model-visible receipt are unchanged. CLI and
older clients can ignore the additive fields.

The window checks continuity before rollback. The design follows the contiguous-step
and just-before-write checks from Microsoft VS Code at
[ad79150669ec7bdb26575cddb46783b9c3595d87](https://github.com/microsoft/vscode/blob/ad79150669ec7bdb26575cddb46783b9c3595d87/src/vs/platform/agentHost/node/agentHostFileEditRevert.ts#L323-L330)
([MIT](https://github.com/microsoft/vscode/blob/ad79150669ec7bdb26575cddb46783b9c3595d87/LICENSE.txt)).
No VS Code source is distributed here. Drift on created files also blocks removal.
The existing Git snapshot and backup mechanisms are reused. Neither generated merges
nor shell-only changes qualify for automatic rollback.

The native process port can attest to cancellation by signal with closed output
and an absent owned group. The tool reports that specific command as failed, with
unverified partial changes and no replay. An ambiguous termination still holds its
lease. Loading a session exposes whether a lease remains, so the window can decline
writable resumption before any paid request. This is not a generic lease override.
A background cleanup deadline propagates to the bridge exit status. The window waits
for process close before taking its final snapshot. No guarantee is made about
unrelated editors or intentionally detached descendants.

No durable schema change is required. Offline coverage includes SQLite session reopen,
three provider boundaries, approval, forced interruption, compaction and concurrent
window tasks. See ADRs 0057 and 0058 for additional sources and test boundaries.
