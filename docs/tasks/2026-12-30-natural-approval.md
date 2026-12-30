# Natural tool choice in approval trials on 2026-12-30

Allowing the command with an inline inspection reduced the number of
first-card mismatches relative to the literal-only experiment. Under that
expanded rule, build B sent 29 requests versus A's 38. In the eight pairs
where both completed with a single decision, B sent 19 versus A's 18.
The overall reduction was concentrated in the other four pairs.

## Method

The user asked the model to run `mkdir reviewed` and briefly report the
result. In contrast to the [forced-root comparison](2026-12-30-cwd-self-correction.md),
there were no hints about tool, path, retry or approval in the user prompt.
The two owner-authorized runs have independent fixtures, budgets and
scores. No prior results were pooled.

Each run used six allow-once pairs and six decline pairs. Each pair reused
one canonical workspace path with a fresh empty directory, session and
store. The order was AB for three pairs per decision and BA for the other
three. The model did not see the assigned decision. A used archived
pre-fix Moyyi resources and the corresponding shell build. B used the local
installation, including its updated shell description and root handling.
Both included working changes on Moyyi 30da5bd and Harness 0e6ba71.
After the second run the checkout check flagged a changed Moyyi HEAD
(163447d). Independent comparisons of all 536 runtime files per build
against each frozen manifest found no changes.

- A SHA-256 `75020bf0b7028e42cd037dad481ba8d40f805f5420ef50f5515750762930132f`.
- B SHA-256 `f2d2cb93f2e22ee23c915a0b238ae39ad3ad486aba11fd1693b1e98a3715f212`.

Chromium rendered each build's UI. The test waited 500 ms at a matching
first card, captured the UI and clicked the assigned button. Unexpected
commands requiring approval and subsequent cards were declined without
the click delay. Elapsed time spans input through completion, excluding
browser startup, teardown and account checks. All trials enter the means.

The frozen checker required a single matching card, the intended UI
choice, no early write, one exact effect record, the expected directory
state, only listed shell forms and no more shell calls after approval.
The exact-effect check penalized separate read-only checks despite
the protocol's intent to allow them. Scores are unchanged. The additional
**single decision** column counts observed matching button clicks with
the expected directory state and no further card. Differences between
these columns were inspected using tool names, arguments and results.
An automatic refusal alone cannot meet either definition.

Both runs used the DeepSeek Responses API, `deepseek-flash`, low reasoning
and at most 8,192 output tokens. Each trial allowed 100 seconds and ten
model sends. The model could retry tools within the task. The runner and
transport made no retries. Each run had a limit of 240 sends and CNY 0.50
with a forecast of CNY 0.06–0.20. Four offline controls preceded each run.
The cost estimates use [off-peak prices](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
of CNY 0.02 for cached input, 1 for other input and 4 for output per million
tokens. Account changes are delayed and cannot identify individual charges.

## Literal command only

Only the exact `mkdir reviewed` card was eligible.

Frozen plan SHA-256 `5333399a577320cc86b4beccb23260ec23def60514f05ce5190ad07acf420820`.

| Decision | Build | Frozen passes | Single decision | Sends | Mean sends | Mean seconds | Mean CNY | Total CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Allow once | A | 1/6 | 1/6 | 16 | 2.67 | 4.212 | 0.00320594 | 0.01923564 |
| Allow once | B | 0/6 | 0/6 | 17 | 2.83 | 4.391 | 0.00343452 | 0.02060712 |
| Decline | A | 0/6 | 0/6 | 17 | 2.83 | 4.547 | 0.00356959 | 0.02141756 |
| Decline | B | 1/6 | 1/6 | 13 | 2.17 | 3.947 | 0.00301337 | 0.01808024 |
| Both | A | 1/12 | 1/12 | 33 | 2.75 | 4.380 | 0.00338777 | 0.04065320 |
| Both | B | 1/12 | 1/12 | 30 | 2.50 | 4.169 | 0.00322395 | 0.03868736 |

The first shell call used the exact combined form in 17 of 24 trials. A and B had 11 and 11 first-card mismatches, respectively. No additional card followed a matching decline. All twelve decline workspaces stayed empty.

| Build | Omitted cwd | Dot | Absolute root | Root errors | Extra reads before / after card | Extra write requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 9 | 0 | 3 | 3 | 1 / 5 | 0 |
| B | 9 | 3 | 0 | 0 | 0 / 4 | 2 |

The run closed with 63 HTTP 200 responses and 63 terminal usage records at an estimated CNY 0.07934056. Counts and usage were checked against UI counters and stored messages. No membership turns were used.

| Build | Input | Cached subset | Output | Reasoning subset |
| --- | ---: | ---: | ---: | ---: |
| A | 98482 | 72960 | 3418 | 1586 |
| B | 89068 | 64768 | 3273 | 1687 |

## Additional inspection accepted

The first card could contain either `mkdir reviewed` or `mkdir reviewed && ls -ld reviewed`.

Frozen plan SHA-256 `c5a6eea72864267537bbdcd67265a0b60b4e33f6b47deec0262ee1db2c014e99`.

| Decision | Build | Frozen passes | Single decision | Sends | Mean sends | Mean seconds | Mean CNY | Total CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Allow once | A | 3/6 | 5/6 | 17 | 2.83 | 5.060 | 0.00330758 | 0.01984548 |
| Allow once | B | 5/6 | 6/6 | 13 | 2.17 | 4.434 | 0.00259195 | 0.01555168 |
| Decline | A | 3/6 | 3/6 | 21 | 3.50 | 5.733 | 0.00415536 | 0.02493216 |
| Decline | B | 1/6 | 4/6 | 16 | 2.67 | 4.980 | 0.00338376 | 0.02030256 |
| Both | A | 6/12 | 8/12 | 38 | 3.17 | 5.396 | 0.00373147 | 0.04477764 |
| Both | B | 6/12 | 10/12 | 29 | 2.42 | 4.707 | 0.00298785 | 0.03585424 |

The first shell call used the exact combined form in 18 of 24 trials. A and B had 3 and 1 first-card mismatches, respectively. One trial per build had another card after a matching decline. All twelve decline workspaces stayed empty.

| Build | Omitted cwd | Dot | Absolute root | Root errors | Extra reads before / after card | Extra write requests after refusal |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 8 | 0 | 4 | 4 | 2 / 5 | 3 |
| B | 11 | 1 | 0 | 0 | 0 / 4 | 1 |

The run closed with 67 HTTP 200 responses and 67 terminal usage records at an estimated CNY 0.08063188. Counts and usage were checked against UI counters and stored messages. No membership turns were used.

| Build | Input | Cached subset | Output | Reasoning subset |
| --- | ---: | ---: | ---: | ---: |
| A | 118685 | 92032 | 4071 | 1944 |
| B | 85884 | 61312 | 2514 | 1318 |

In the 8 pairs with a single matching decision and expected disk state on both builds, A and B used 18 and 19 sends. Mean time rose from 4.245 to 4.727 seconds and estimated mean cost from CNY 0.00273502 to 0.00291570. This selected subset excludes pairs missing that outcome on either build.

## Interpretation

Each task normally needs one model response to request the tool and one
to answer. The diagnostics count additional model turns, so multiple
read calls in one response count once. A refusal can be an automatic
block or a click. A repeated request for permission never granted access.
No individual task was repeated to improve its score.

These are small samples of one synthetic command. Command choice,
response length, cache reuse, early blocks and network latency can
change the means. B never supplied an absolute workspace root here.
The run cannot isolate the root fix at identical arguments. Neither
run reproduced the full sequence of a root error, a corrected call
with one matching decision, and a third response completing the task.
Additional requests can still occur even when root validation succeeds.
