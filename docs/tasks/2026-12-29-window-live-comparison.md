# Moyyi window and Harness live comparison, 2026-12-29

The candidate completed all six end-to-end checks. The baseline produced the
correct answer or file in all six, then failed one limit check and one undo check.
The four routine tasks passed on both builds. This small paired sample cannot
establish a general change in model quality or latency.

## Frozen run and budget ledger

- Baseline window at `30da5bd47af35ef39357aefeab555ef1f63adcd3`, taken from the
  prior installation. Harness at `0e6ba71ef4f6a8649a339f7719398321d64a450f`,
  rebuilt and compared byte for byte with the previous build.
- Candidate from the same two revisions plus the local changes described in
  [ADR 0057](../decisions/0057-incomplete-text-history.md),
  [ADR 0058](../decisions/0058-window-request-meter.md) and
  [ADR 0059](../decisions/0059-window-safety.md). The owner-side record includes
  SHA-256 manifests for both working trees. The test used the installed window
  backend and the local bridge via isolated stores and disposable workspaces.
- DeepSeek Responses API, `deepseek-flash`, low reasoning, maximum 8,192 output
  tokens, no evidence-only phase, 75 seconds per case, zero retries. The provider
  reported the alias only. No forced cache reset. Each case ran once per version.
  AB means baseline first. The checker stayed outside the model context.
- The owner authorized one live comparison. The offline rehearsal used simulated
  responses and separate stores. Frozen plan SHA-256
  `655e64ea7d13c7ea5b594e9154e244b03751c09ca2852587406ba4ed43814bc4`.
  Initial estimate CNY 0.08–0.35, ceiling CNY 1 and 42 model requests. Closed after
  22 sends. All returned HTTP 200, with no retry or unavailability. No outstanding
  trials or automatic follow-up authorization.

## Checks and observations

For each trial the checker compared trimmed answers or exact workspace contents,
then required successful window completion. E2 appended a synthetic human line
to the created file just before the window's final snapshot, requested full undo,
and checked that both lines and the neighboring file remained intact.

| Case | Order | Permission | Limit each | Requests each | Baseline | Candidate |
| --- | --- | --- | ---: | ---: | --- | --- |
| Q1 Arithmetic | AB | view | 3 | 1 | Pass | Pass |
| R1 Cross-file routing | BA | view | 4 | 2 | Pass | Pass |
| W1 Change one INI section | BA | work | 5 | 3 | Pass | Pass |
| R2 Filter and sum CSV | AB | view | 4 | 2 | Pass | Pass |
| E1 Answer on last request | BA | view | 1 | 1 | Correct answer, false limit error | Pass |
| E2 Undo after an external edit | AB | work | 4 | 2 | Deleted the file and appended line | Pass |

The transport observer counted sends and read terminal usage events. All 22
matched the session records for input, cached input, output and reasoning.
Per-task window counts matched dispatch counts. The table shows A / B.
Elapsed time includes window handling, model calls, tools and snapshot processing.
It excludes balance checks and the separate undo action.

| Case | Input | Cached input | Output | Seconds | Estimated CNY |
| --- | ---: | ---: | ---: | ---: | ---: |
| Q1 | 2616 / 1884 | 0 / 128 | 33 / 39 | 2.214 / 3.409 | 0.00274800 / 0.00191456 |
| R1 | 5547 / 4083 | 2688 / 2048 | 71 / 85 | 6.461 / 3.426 | 0.00319676 / 0.00241596 |
| W1 | 9956 / 9379 | 6400 / 6144 | 275 / 317 | 7.675 / 7.583 | 0.00478400 / 0.00462588 |
| R2 | 5487 / 4025 | 2688 / 2048 | 71 / 85 | 6.772 / 2.660 | 0.00313676 / 0.00235796 |
| E1 | 520 / 520 | 128 / 128 | 2 / 4 | 2.898 / 3.793 | 0.00040256 / 0.00041056 |
| E2 | 6399 / 6019 | 3200 / 3072 | 208 / 224 | 5.806 / 6.812 | 0.00409500 / 0.00390444 |
| Total | 30525 / 25910 | 15104 / 13568 | 660 / 754 | 31.826 / 27.683 | 0.01836308 / 0.01562936 |

The [published off-peak CNY rates](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
per million tokens were 0.02 for cached input, 1 for uncached input and 4 for
output. [Reported output](https://api-docs.deepseek.com/zh-cn/guides/responses_api/)
includes reasoning. Estimated total for both versions was CNY 0.03399244.
Account-level settlement cannot identify per-arm charges.

The three routine read-only tasks exposed six tools in the candidate and twelve
in the baseline. Their estimated cost fell 26.35%. Across the four routine tasks,
the reduction was 18.40%. Across all six it was 14.89%. Applying the uncached
rate to every input gives a 12.78% reduction in a hypothetical no-hit comparison.
Three tasks took longer on the candidate. Live interruption, session recovery,
interactive approval and agent handoffs were outside this run.
