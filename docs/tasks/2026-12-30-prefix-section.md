# Window prefix and continuous reading

2026-12-30 · [Previous results](2026-12-30-search-pages.md) · [Decision](../decisions/0066-window-prefix-section.md)

## Design and controls

DeepSeek window requests keep the common built-ins first, followed by the output
reader and then MCP tools. Grouping happens after access selection. The new reader
can complete a marked section within two pages of the same verified snapshot.
It returns only one page by default. No permissions, history format, system
instruction, extra prefill or paid warmup changed.

On the same current window the offline comparison found 18 granted tools in
both builds. Only the reader definition changed. Comparing each ordered schema
list with and without the six window MCP tools leaves 3 consecutive definitions
(1,146 serialized definition bytes) unchanged at the front under the old sort
and 12 (7,711 bytes) under the new sort. This measures ordering only. It cannot
predict cache residency. Offline scripted clients also exercised the actual
window backend with both builds and an isolated tool environment.

- Window HEAD `163447d258916459dcc7269bd92afe1607de983c`
- Harness HEAD `0e6ba71ef4f6a8649a339f7719398321d64a450f`
- Historical last build `0b57ace99cb446bcb487e0c2c066192c9c0a3e4867fd7f60e3d9c9db7145389b`
- Historical Harness plus current window, offline only `3111795370ff5cbf2121ec4fb70fd1aa33794e8cc0e83df1473053bd3d51b070`
- Installed candidate `9a88c9e8a4647ae31e4aa94f505db5bc6b3b76fec426f9bf60c014a8306d3475`
- Frozen plan SHA-256 `ed28cad0cf951bd4d42f3f1166655e6c9f650306195a082d98b6d5daa96244c4`
- Common checker SHA-256 `7ec799283244bcb3eb3a2e076649676b1dc11af71df021f99d248522395b1c77`

Both working trees had prior local changes. Build manifests include window core,
UI and Harness dist. The historical search baseline is S1B–S6B. Reading uses
C1B–C6B, the last six improved runs. The baseline desktop exposed 12 tools.
The current desktop added six memory and chat tools. All current sends had
the same tool and system hashes. The system hash matched both historical
groups. The first send after changing the list is one observation in each
batch. The other 11 tasks can reuse it. This historical comparison spans
different times, concurrent desktop changes and provider conditions.

## Live run

Installed window backend, DeepSeek Responses, `deepseek-flash`, low reasoning,
8192 output tokens, work permission. Six searches and six sections in alternating
order. Same six prompts and fixture scripts per scenario as previously, fresh
sessions and workspaces, new random values. One exact foreground command
approved. 150 seconds and 12 sends per task, 144 sends total, CNY 0.04–0.12
expected, CNY 0.35 cap. All attempts retained. No paid baseline reruns or
replacement trials. Corrections by the model within a task count as sends.
Time runs from dispatch to completion including approval. The checker verifies
the complete answer, byte coverage, execution, session, approval and side
effects. Byte counts sum UTF-8 payloads returned to the model, excluding the
preview, JSON wrapper and instructions. Hit ratios pool input tokens. Costs
use provider usage including reasoning, at the [published rates](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/).
Historical rates per million CNY were 0.04 / 2 / 8 for cached input, uncached
input and output. Current rates were 0.02 / 1 / 4. The last column uses
historical rates for both batches.

| Scenario | Pass | Sends | Mean s | Read B | First | Read request | Answer | Overall | Est. CNY | Constant CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Search prior | 6/6 | 18 | 5.985 | 1,536 | 78.98% | 82.79% | 93.20% | 85.71% | 0.03761552 | 0.03761552 |
| Search current | 6/6 | 19 | 5.930 | 1,792 | 85.95% | 84.87% | 94.36% | 89.19% | 0.01930396 | 0.03860792 |
| Reading prior | 6/6 | 24 | 9.213 | 67,184 | 90.82% | 82.54% | 86.87% | 80.04% | 0.07836792 | 0.07836792 |
| Reading current | 6/6 | 21 | 7.269 | 73,567 | 89.60% | 84.98% | 70.14% | 78.59% | 0.04146264 | 0.08292528 |
| All prior | 12/12 | 42 | 7.599 | 68,720 | 84.94% | 82.66% | 89.22% | 82.05% | 0.11598344 | 0.11598344 |
| All current | 12/12 | 40 | 6.599 | 75,359 | 87.79% | 84.92% | 79.43% | 83.02% | 0.06076660 | 0.12153320 |

## Interpretation and open issues

- First send S1B to U1B went from 1,024 / 2,918 to 2,304 / 3,671 cached
  tokens (35.09% to 62.76%). Remaining search starts were 87.76% to 90.59%.
  These are observations for a single migration. The initial hit rate cannot
  be assumed to repeat on a different deployment.
- U1B and R1B both supplied `pages=2` without `through`. The invalid requests
  were rejected. U1B corrected the lookup. U3B chose 512 bytes instead of 256.
  R1B read two unmarked pages and returned 6,383 extra bytes. R2B–R5B each
  finished in three sends with one exact range. R6B added a terminator only
  on its second read. All six covered the full section without overlap.
  Avoid coupling the page count to an independently optional marker in a
  future revision. Preserve the single-page default and serialized limit.
- Mean reading time fell 21.10%. The sum of send-to-usage intervals averaged
  6.553 s previously and 5.740 s now. Other time also fell, so attributing
  the full change to model speed or the new tool would overstate the result.
  Delivering a whole section in one return leaves less cached input for the
  final answer. Reading misses increased from 22,859 to 24,198 input tokens
  and output from 3,623 to 3,872. At equal rates overall cost rose 4.78%.
  The lower time-of-use charge reflects the off-peak discount.

## New trials in dispatch order

| Trial | Pass | Sends | ms | Reads ok / tried | Returned B | Covered / needed | Input | Cached | Output | Reasoning | Est. CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| U1B | yes | 4 | 7327 | 1/2 | 256 | 22 / 22 | 17601 | 15232 | 475 | 126 | 0.00457364 |
| R1B | yes | 5 | 9044 | 2/3 | 16384 | 10001 / 10001 | 28819 | 23424 | 829 | 358 | 0.00917948 |
| R2B | yes | 3 | 6220 | 1/1 | 12232 | 12232 / 12232 | 15627 | 11648 | 521 | 292 | 0.00629596 |
| U2B | yes | 3 | 5535 | 1/1 | 256 | 22 / 22 | 12656 | 11520 | 302 | 124 | 0.00257440 |
| U3B | yes | 3 | 5531 | 1/1 | 512 | 22 / 22 | 12804 | 11520 | 346 | 148 | 0.00289840 |
| R3B | yes | 3 | 6418 | 1/1 | 9322 | 9322 / 9322 | 14931 | 11648 | 507 | 298 | 0.00554396 |
| R4B | yes | 3 | 6757 | 1/1 | 13590 | 13590 / 13590 | 15879 | 11776 | 596 | 369 | 0.00672252 |
| U4B | yes | 3 | 5369 | 1/1 | 256 | 22 / 22 | 12713 | 11520 | 341 | 142 | 0.00278740 |
| U5B | yes | 3 | 6202 | 1/1 | 256 | 22 / 22 | 12725 | 11392 | 447 | 236 | 0.00334884 |
| R5B | yes | 3 | 6861 | 1/1 | 11456 | 11456 / 11456 | 15614 | 11904 | 628 | 416 | 0.00646008 |
| R6B | yes | 4 | 8313 | 2/2 | 10583 | 10583 / 10583 | 22160 | 18432 | 791 | 472 | 0.00726064 |
| U6B | yes | 3 | 5616 | 1/1 | 256 | 22 / 22 | 12732 | 11264 | 357 | 159 | 0.00312128 |
