# ADR 0064 — Keep the undo schema stable across workspace writes

2026-12-30 · Accepted

In the [multi-step comparison](../tasks/2026-12-30-multi-step.md), the first
request following a successful edit changed from eight tools to nine in all
12 writable trials. The only new schema was `undo`. The system text was
unchanged. Cache reads covered 25,728 of 42,546 input tokens on those requests.

This supersedes the undo rule in [ADR 0063](0063-window-tool-catalog.md).
The regular window catalog now retains the existing `undo` definition in its
original position whenever the permission filter grants it. Its schema and
[tool text](../tool-catalog.md) stay identical before and after a snapshot.
This pays for one additional tool on pre-write requests. The tool remains
absent in view mode. Long outputs and background controls are still deferred.
The literal-command and steering paths keep their own rules.

A trusted catalog can reject a target on schema-checked frozen arguments.
The hook runs before preparation, approval and execution. It cannot grant a
tool, rewrite arguments or override policy. For `undo` the window matches
`snapshotId` against a successful snapshot-backed workspace write in the
request's session journal. The lookup occurs only on an undo call. It includes
earlier turns and compacted history. An unsuccessful or missing match gets
a paired failed tool result with the following text.

> Use a snapshotId from a successful write in this session.

A persisted snapshot can precede publication of the write. A reference alone
therefore cannot establish success. Eligible calls still use the existing
file, mode, workspace and integrity checks, per-action approval and execution
preconditions. Neither the stored format nor the bridge protocol changes.
There is no extra request to warm the cache.

[Follow-up measurement](../tasks/2026-12-30-stable-undo.md) aligns the request
immediately following the first successful write in each trial. It compares
the entire serialized tool list across that boundary. Provider cache reads
are measured separately from schema stability.
