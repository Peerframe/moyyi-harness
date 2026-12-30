# ADR 0066 — A stable window prefix and bounded section reads

2026-12-30 · Accepted · Extends [ADR 0046](0046-recorded-tool-output.md) and [ADR 0065](0065-stable-handles.md).

## Decision

Only the DeepSeek window opts into grouped presentation. The runtime resolves
the group once per granted tool. Context sorts a copy of the selected tools by
group and then by name, before recording the request. The common built-ins
come first, then read_tool_output, then MCP tools. A missing tool stays missing.
No tool is admitted by this ordering. Signed history on other providers and
the standalone CLI retain their order. The upgrade itself can invalidate the
prefix at the first moved tool. Later additions in the final group can reuse
more of the prefix. The provider controls actual cache residency and hits.

The original single-page contract remains the default. A model may request
two pages explicitly with a literal terminator. If the first terminator ends
within twice the requested page length and the complete serialized result
fits, return one contiguous interval ending there. The runtime uses the
same authorized, verified bytes for both pages. Each page is at most 8192
bytes, so the opt-in range cannot exceed 16384 bytes. A distant or absent
terminator or an escaped result over budget keeps the original single page.
There is no second store read, automatic request, regex or change to the
persisted record. The original authorization, session, guard and output
limits still apply. Requesting two pages without a terminator fails.

## Consequences

A complete section can arrive one model round trip earlier. The last request
may have more uncached input because it receives the entire section together.
Measure aggregate misses, time, request count and cost as well as hit ratios.
Do not use a paid warmup to hide the first request. See the
[paired historical results](../tasks/2026-12-30-prefix-section.md).
