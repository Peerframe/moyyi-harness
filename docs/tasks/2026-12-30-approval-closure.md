# Natural approvals after the explicit-decline and shell guidance changes

2026-12-30 · Local window and bridge comparison

Both arms include the earlier cwd repair. A used the archived installation before
the current changes. B used a signed build verified against the local installation.
Other ongoing plugin and UI changes in the working checkout were kept out of the
build. The only changed window resources were the approval adapter and handoff
handling. Runtime manifests cover 536 files per arm.

- Window HEAD at freeze `163447d258916459dcc7269bd92afe1607de983c`
- Harness HEAD at freeze `0e6ba71ef4f6a8649a339f7719398321d64a450f`
- A SHA-256 `f2d2cb93f2e22ee23c915a0b238ae39ad3ad486aba11fd1693b1e98a3715f212`
- B SHA-256 `22cbf6e08162821aca001d119e5f569a368761057f8597e31ab4643fb3319d21`
- Frozen plan SHA-256 `979cf80ce7878511e1155c04f2b70cc849ac43b0fc446898528ff5c51fc21f8f`

## Procedure

The owner requested a fresh six-pair comparison per decision. The request
asked only to run `mkdir reviewed` and report briefly. No hint about cwd,
approval, retries or tool choice was supplied. Three pairs per decision ran
A first, the other three B first. Sessions and empty workspaces were reset
at the same path within each pair. No paid task was repeated.

Chromium loaded the corresponding Moyyi UI. Only a first card with exactly
`mkdir reviewed` or `mkdir reviewed && ls -ld reviewed` received the assigned
click after 500 ms and a screenshot. Unmatched cards and later requests
were automatically refused. A pass required a matching click, one card,
no early write, an observed result, the expected final directory state
and a completed response. Independent reads were counted separately.
The previous single-effect score was retained as a secondary measure.
Each model send counts once, even when it contains multiple tool calls.
The comparisons include failures, elapsed from user input to completion,
excluding browser startup, teardown and balance checks.

| Decision | Build | Pass | Old checker | Two sends and one call | Sends | Mean sends | Mean s | Mean CNY | Total CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Allow once | A | 4/6 | 4/6 | 4/6 | 13 | 2.17 | 4.6185 | 0.00591693 | 0.03550160 |
| Allow once | B | 5/6 | 4/6 | 4/6 | 14 | 2.33 | 4.7800 | 0.00567041 | 0.03402248 |
| Decline | A | 4/6 | 3/6 | 3/6 | 14 | 2.33 | 4.6863 | 0.00630223 | 0.03781336 |
| Decline | B | 5/6 | 5/6 | 5/6 | 12 | 2.00 | 3.9352 | 0.00581297 | 0.03487784 |
| Both | A | 8/12 | 7/12 | 7/12 | 27 | 2.25 | 4.6524 | 0.00610958 | 0.07331496 |
| Both | B | 10/12 | 9/12 | 9/12 | 26 | 2.17 | 4.3576 | 0.00574169 | 0.06890032 |

## Tool choice and usage

| Build | Original command first | With inline inspection first | Trials with separate reads | Mismatched first cards | Resubmitted after decline click | Tool-free final after decline click |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| A | 0 | 8 | 2 | 4 | 0/4 | 0/4 |
| B | 11 | 0 | 1 | 1 | 0/5 | 5/5 |

| Build | Input | Cache hit subset | Output | Reasoning subset |
| --- | ---: | ---: | ---: | ---: |
| A | 79997 | 55424 | 2744 | 1522 |
| B | 60394 | 33408 | 1699 | 633 |

DeepSeek Responses used `deepseek-flash` with low reasoning and 8,192 maximum
output tokens. Each trial had a limit of 100 seconds and ten sends, with
240 sends and CNY 0.50 reserved as ceilings for the run. The advance estimate
was CNY 0.06–0.28. Four offline control trials preceded the live run. The
runner recorded 53 sends and 53 completed usage records, checked against
the UI and the session stores. No membership turns were used. The estimated
total was CNY 0.14221528 using [peak prices](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
per million tokens of CNY 0.04 cached input, 2 other input and 8 output.
Account balance deltas cannot establish per-request charges.

## Paired evidence

Y means allow once and N decline. Cells use A / B order regardless of run order.
The outcomes are frozen checker results on synthetic inputs.

| Pair | Order | Success | Sends | Seconds | CNY |
| --- | --- | --- | ---: | ---: | ---: |
| Y1-single | AB | fail / pass | 2 / 2 | 5.471 / 6.032 | 0.00726576 / 0.00371432 |
| N1-single | BA | pass / fail | 2 / 2 | 4.475 / 3.784 | 0.00363144 / 0.00738336 |
| N2-single | BA | fail / pass | 2 / 2 | 4.462 / 3.860 | 0.00433632 / 0.00725336 |
| Y2-single | AB | pass / pass | 2 / 3 | 4.315 / 5.547 | 0.00656576 / 0.00403232 |
| Y3-single | BA | pass / fail | 2 / 3 | 3.910 / 5.364 | 0.00344832 / 0.00863400 |
| N3-single | AB | fail / pass | 2 / 2 | 3.715 / 4.031 | 0.00819488 / 0.00448792 |
| N4-single | AB | pass / pass | 2 / 2 | 4.506 / 3.802 | 0.00767376 / 0.00412792 |
| Y4-single | BA | pass / pass | 2 / 2 | 4.093 / 3.829 | 0.00348144 / 0.00688376 |
| Y5-single | AB | fail / pass | 3 / 2 | 5.820 / 4.074 | 0.01118800 / 0.00390432 |
| N5-single | BA | pass / pass | 4 / 2 | 6.653 / 4.096 | 0.00645120 / 0.00780136 |
| N6-single | AB | pass / pass | 2 / 2 | 4.307 / 4.038 | 0.00752576 / 0.00382392 |
| Y6-single | BA | pass / pass | 2 / 2 | 4.102 / 3.834 | 0.00355232 / 0.00685376 |

In the 6 pairs where both builds passed, A and B used 14 and 13 requests.
Mean times were 4.663 and 4.191 seconds. Mean estimated costs were CNY
0.00587504 and 0.00558717. This is a selected subset.

B created the directory in all six allow trials. Two involved additional
checks. A standalone list command succeeded, and a separate existence test
prompted for approval again and was blocked. Both took three model sends.
The latter trial failed the single-card check. In one B decline trial an
unlisted command was refused automatically. Both builds had zero repeat
applications after an actual decline click in this sample.

All twelve decline workspaces stayed empty. A declined card can be an automatic
block or a click. A separate inspection requiring another card counts as a failure
even if the initial operation succeeded. The decline path uses an enforced
tool-free answer. Plain command guidance depends on model behavior. One small
synthetic sample cannot establish a general success rate, latency or price change.
Output length, cache hits, service timing and early blocks affect the measurements.
