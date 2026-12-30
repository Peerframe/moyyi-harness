# ADR 0067 — Read a marked section with one bound

2026-12-30 · Accepted · Extends [ADR 0066](0066-window-prefix-section.md).

## Problem

The model could ask for a second page without a terminator. This failed once
in each of two previous six-task batches. Long completed sections also left
the answer request with many fresh tokens. The missing entries in that cache
are mostly new observations. Prewarming them would require extra paid work.

## Decision

The output plugin accepts a handle and byte offset. No model-facing page
count is needed. The runtime retains its existing single-snapshot read
contract. With a literal end marker and no explicit length the plugin asks
it to finish within two pages. Plain reads use one page, and short literal
lookups start at 256 bytes or the size of the literal, whichever is larger.
An explicit length always requests plain text and is an upper bound.

Only a completed marked range with no explicit length is eligible for
compaction. First verify the full uncompressed range against the session,
hash, byte limits and serialized output budget. For at least 4096 UTF-8 bytes
the plugin can share a common prefix and suffix between adjacent lines.
All differing fields remain ordered strings, including duplicates and empty
values. Literal fragments and separators stay verbatim. The recorded result
includes the decoding rule and original byte offsets. The representation
must save at least 20% in bytes and fit in less space after escaping.
Otherwise the original text passes through. The original blob is unchanged.
No decoding or filtering is required of the provider adapter.

## Consequences

The same tool definition serves search and reading. The initial revision of
its schema affects the shared prefix from that point. Later calls append
the observation to history. No prefill, fabricated cache entries, hidden
second call or answer extraction is performed. A user needing a plain range
can still request an explicit length. Results with little repetition may
show no benefit. A compact representation may make exact copying harder,
so evaluation checks the reply separately from section coverage.

See [the historical comparison](../tasks/2026-12-30-compact-sections.md).
