# ADR 0068 — Ask for the bound on the first read and coalesce verified counters

2026-12-30 · Accepted · Extends [ADR 0067](0067-compact-sections.md).

## Problem

The last two readings of the previous six started with an unbounded 8192-byte
page, then used the requested end marker. The previous compact format also
listed every varying value, even for long runs of consecutive numbers. One
answer consumed 804 reasoning tokens. This observation does not establish
that the format caused the extra reasoning.

## Decision

Give marker guidance beside the actual preview and handle. Ask for a known
end marker on the first read even if the start is known. Do not derive a
marker from untrusted output, rewrite tool arguments, change explicit lengths
or alter the tool list. Pruning still recognizes earlier complete suffixes.
All existing history, raw range boundaries, byte budgets and permissions hold.

Only a completed, compactable result is eligible. A group may encode its
varying strings as inclusive first and last strings if every value matches
the zero-padded decimal expansion, with identical width, step one, at least
four values and at most nine digits each. Group order, exceptions and
separators survive. All other groups retain the previous explicit values.
The self-describing range representation permits reading literal lines
without individually enumerating unrelated counters. Explicit lengths
continue to request plain text. Compaction still requires at least 20%
receipt savings and a smaller escaped result.

## Consequences

Numbered logs can cost fewer input tokens. Other content can have little
benefit. The preview and result are appended observations and do not affect
the fixed prefix. Measure the first call and actual send count separately.
Check that a second implementation can expand receipts to exactly the
original bytes. Request count, reasoning, timing and cost are observed
independently in the [live comparison](../tasks/2026-12-30-first-marker.md).
