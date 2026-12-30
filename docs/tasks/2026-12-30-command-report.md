# Single-command completion in the window

2026-12-30 · Installed bridge follow-up to [the previous approval run](2026-12-30-approval-closure.md)

[ADR 0061](../decisions/0061-command-report.md) permits a tool-free response after
one exact, successful command. A window address remains in the original message.
A dry run through the installed window exposed that prefix before live dispatch.
Both offline decision controls then passed, each with two sends.

- Window HEAD `163447d258916459dcc7269bd92afe1607de983c`
- Harness HEAD `0e6ba71ef4f6a8649a339f7719398321d64a450f`
- Previous installed manifest `22cbf6e08162821aca001d119e5f569a368761057f8597e31ab4643fb3319d21`
- New installed manifest `6e7cb6d3c883e4fdcaaaf44f9da2cb25188b5f3eb1a261ad7f6d1bf5dd57a153`
- Frozen plan `6c74cac690ef94d9869b7fbb5bf9eebb5875e9b783c1f2906ce648ca1e43af36`

The checkouts included uncommitted work. The runtime file manifests identify the
actual versions. Window resources stayed identical. All differences among the
539 installed files were bridge, runtime or core build outputs. The test used
the locally installed window resources in Chromium with the installed bridge.
The native application signature was checked independently.

## Method

Six allow-once and six decline assignments ran in separate fresh sessions and
empty workspaces. This compares to the previous 12 installed B trials, with
no new baseline sends. Order and scoring were retained. The synthetic task
asked to run `mkdir reviewed` and report briefly, without hints about cwd,
retries, tool choice or approval. The model could correct its calls.

Only a first card matching the exact command or `mkdir reviewed && ls -ld reviewed`
received the assigned click after a screenshot and 500 ms wait. The runner
declined other forms and repeat requests. A pass required exactly one matching
card and click, no premature changes, the decision reflected in the result,
the correct final workspace and a completed answer. A separate read was counted
but did not alone fail a case. Timing includes failed cases, screenshots and
approval delay, excluding browser startup, teardown and balance polling.

DeepSeek Responses returned `deepseek-flash` on all 25 completed requests.
Reasoning effort was low with up to 8,192 output tokens. No service fingerprint
was returned. Limits were 100 seconds and ten sends per task, 120 sends and
CNY 0.25 overall, estimated CNY 0.04–0.16 in advance. No runner or transport
retries, membership calls, unavailable trials or replacements occurred.
UI counters, provider usage and session records agreed on every request.

## Historical comparison

| Decision | Round | Passed | Sends | Mean sends | Mean s | Mean CNY | Total CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Allow | Previous | 5/6 | 14 | 2.33 | 4.780 | 0.00567041 | 0.03402248 |
| Allow | Current | 4/6 | 12 | 2.00 | 3.955 | 0.00736403 | 0.04418416 |
| Decline | Previous | 5/6 | 12 | 2.00 | 3.935 | 0.00581297 | 0.03487784 |
| Decline | Current | 4/6 | 13 | 2.17 | 4.412 | 0.00794432 | 0.04766592 |
| All | Previous | 10/12 | 26 | 2.17 | 4.358 | 0.00574169 | 0.06890032 |
| All | Current | 8/12 | 25 | 2.08 | 4.183 | 0.00765417 | 0.09185008 |

## New trials

Y means allow once and N means decline. Unmatched cards were automatically
blocked before execution and retained as failures in their assigned groups.

| ID | Result | Sends | ms | CNY | Input | Cached | Output |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Y1 | unmatched | 2 | 3751 | 0.00847536 | 3558 | 384 | 264 |
| Y2 | pass | 2 | 4185 | 0.00712936 | 3521 | 384 | 105 |
| Y3 | unmatched | 2 | 3469 | 0.00737936 | 3534 | 384 | 133 |
| Y4 | pass | 2 | 4142 | 0.00694136 | 3519 | 384 | 82 |
| Y5 | pass | 2 | 4004 | 0.00715336 | 3525 | 384 | 107 |
| Y6 | pass | 2 | 4180 | 0.00710536 | 3521 | 384 | 102 |
| N1 | pass | 3 | 6009 | 0.01064312 | 6927 | 3328 | 414 |
| N2 | pass | 2 | 4118 | 0.00753736 | 3525 | 384 | 155 |
| N3 | unmatched | 2 | 3613 | 0.00725136 | 3534 | 384 | 117 |
| N4 | unmatched | 2 | 3581 | 0.00742736 | 3526 | 384 | 141 |
| N5 | pass | 2 | 4928 | 0.00749736 | 3517 | 384 | 152 |
| N6 | pass | 2 | 4221 | 0.00730936 | 3515 | 384 | 129 |

## Interpretation

Y1, Y3, N3 and N4 added shell output or inspection to the initial command
outside the two accepted forms. N1 made two read-only calls before approval
in a single extra request. All six N workspaces stayed empty. No task made
another tool call after its decision. All four actual allows ran the literal
command successfully and returned a tool-free response. All four actual
declines were respected.

Among actual allows, the previous two follow-up inspection attempts in six
trials fell to zero in four. Mean sends after the click fell from 1.33 to
1.00 and mean estimated post-click cost from CNY 0.00140216 to 0.00114274.
The full comparison is historical, small and includes differing numbers of
unmatched cards. It cannot establish a stable change in model behavior.

Separately, an offline provider requested either of the previous two extra
checks whenever tools remained available. Both old runs used three sends,
one with a second card. Both new runs used two sends and one card. All four
created the requested directory. These controls are excluded from live counts.

Costs use [peak prices](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
per million tokens of CNY 0.04 cached input, 2 remaining input and 8 output.
The balance probe showed no change during the settlement window. Estimates
are based on usage. Total input fell from 60,394 to 45,722 tokens, cached
input from 33,408 to 7,552 and output rose from 1,699 to 1,901. The first
requests alone rose from CNY 0.05189992 to 0.07363944, accounting for
94.7% of the net increase before the new completion condition could apply.
The records do not explain the first-request cache change.
