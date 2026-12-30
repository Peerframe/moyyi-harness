# ADR 0057 — Resume after an incomplete text reply

Date 2026-12-29. Accepted for the built-in DeepSeek and Kimi profiles.

## Problem

An interrupted stream or output cutoff correctly ends the run under [ADR 0034](0034-incomplete-response-outcomes.md).
The default history projection then sent the incomplete assistant entry to a codec requiring
complete assistant turns. Every later request with that entry failed before transport, even
after closing and reopening a session that had already executed a tool successfully.

## Decision

A nonpersisted model profile can opt into `incompleteTextHistory: "notice"`. On a subsequent
request the context builder renders a fixed notice carrying the original stop reason in place
of an `interrupted` or `max_tokens` reply containing only text or visible reasoning, without
provider-bound replay. No part of the model's draft becomes a user instruction. The notice
also replaces that draft in quoted compaction input. The existing empty-interruption marker
stays unchanged. Original content, usage, stop reason, effects and recorded requests remain
available. The projected request is recorded normally, without injecting generated entry IDs
that would change exact request matching in a fresh replay.

Complete messages and tool pairs keep their order. Any call inside the incomplete message,
refusal, opaque or summary reasoning, or replay envelope remains subject to the existing codec
checks. The caller may need to inspect such a session before continuing. This adds no retries,
model requests, tool execution, approvals or persistent data fields. The model cannot resume
verbatim from an omitted fragment. It sees the original task and prior evidence.

## Reuse and verification

Adapt the [failed-stream selection rule](https://github.com/anomalyco/opencode/blob/60a91937b26045a0e92259927d321f72e201271a/packages/core/src/session/runner/to-llm-message.ts#L252-L344)
and [regression cases](https://github.com/anomalyco/opencode/blob/60a91937b26045a0e92259927d321f72e201271a/packages/core/test/session-runner-message.test.ts#L1559-L1685)
from OpenCode, fixed commit `60a91937b26045a0e92259927d321f72e201271a`,
[MIT](https://github.com/anomalyco/opencode/blob/60a91937b26045a0e92259927d321f72e201271a/LICENSE). See `THIRD_PARTY_NOTICES.md`. Moyyi records each completed tool turn
and its results in separate entries. The incomplete text tail is a later entry, so no backward
scan, alternate tool queue or upstream session types are needed. Existing core recovery pairs
results by run and call ID against the effect journal. A synthetic protocol placeholder cannot
establish that a side effect happened.

`npm run eval:long-sessions` exercises the production DeepSeek and Kimi codecs with synthetic
SSE over a real workspace and SQLite. Each creates one file before a broken stream or output
cutoff, reopens the session and verifies a single follow-up request, one call/result pair, no
repeated effect and the unchanged original assistant entry. This checks request reconstruction
and lifecycle behavior. Live model quality and service acceptance remain unmeasured.
