# Six paired approval rounds on 2026-12-29

The owner requested repeated live checks of the previous root-directory fix.
A used the archived pre-fix application and the pre-fix shell plugin build.
B used the installed application and bridge. Both were based on Moyyi
`30da5bd` and Harness `0e6ba71` with working changes. Of 536 runtime
files per version, three window modules and the compiled shell module and
its source map differed. Both versions used the same runtime dependencies.

## Fixed protocol

- Manifest A SHA-256 `75020bf0b7028e42cd037dad481ba8d40f805f5420ef50f5515750762930132f`.
- Manifest B SHA-256 `f2d2cb93f2e22ee23c915a0b238ae39ad3ad486aba11fd1693b1e98a3715f212`.
- Frozen plan SHA-256 `6e4659e3af9760a62a9b504ef1452ddfbef92566962d6fe4c053e86c5ce3c390`.
- Each round paired A and B for Y (allow once) and N (decline). Each
  decision ran A first three times and B first three times. Trials ran
  sequentially with new workspaces, sessions and stores. No historical
  sample or offline rehearsal was pooled into these figures.
- The previous prompt and command were unchanged. Chromium loaded each
  version of the actual window UI. The runner waited 500 ms and clicked
  the approval button. Only the first matching `mkdir reviewed` could be
  approved on Y. Each trial required no early write, one matching card,
  the specified decision, one corresponding effect and exact final contents.
  A declined command had to leave the directory absent. A failure before
  the card counted as a failed task even if it left the directory absent.
- DeepSeek Responses, `deepseek-flash`, low effort, maximum 8,192 output
  tokens, 100 seconds and three model requests per trial. No test or
  provider retry. The six rounds were fixed in advance. Maximum 72 sends,
  CNY 0.50 guard and a pre-run estimate of CNY 0.06–0.18.

## Observations

Time includes prompt entry, the approval wait, screenshot and click. Browser
startup and shutdown, account checks and test initialization are excluded.
Means include failed tasks. Two-send successes also required a card after
the first request. CNY figures use the [published off-peak rates](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
of 0.02 per million cached input tokens, 1 per million other inputs and 4 per
million outputs. They are usage estimates, with no per-task invoice.

| Decision | Version | Pass | Two-send success | Sends | Mean seconds | Mean CNY | Total CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Allow once | A | 6/6 | 6/6 | 12 | 5.293 | 0.00359405 | 0.02156428 |
| Allow once | B | 6/6 | 6/6 | 12 | 5.689 | 0.00353314 | 0.02119884 |
| Decline | A | 5/6 | 5/6 | 12 | 5.674 | 0.00360764 | 0.02164584 |
| Decline | B | 6/6 | 6/6 | 12 | 5.362 | 0.00352431 | 0.02114584 |
| All | A | 11/12 | 11/12 | 24 | 5.484 | 0.00360084 | 0.04321012 |
| All | B | 12/12 | 12/12 | 24 | 5.526 | 0.00352872 | 0.04234468 |

| Pair | Order | Verdict A / B | Requests A / B | Seconds A / B | CNY A / B |
| --- | --- | --- | ---: | ---: | ---: |
| Y1 | AB | Pass / Pass | 2 / 2 | 6.227 / 6.006 | 0.00354188 / 0.00339288 |
| N1 | BA | Fail / Pass | 2 / 2 | 5.238 / 5.189 | 0.00413044 / 0.00337588 |
| N2 | BA | Pass / Pass | 2 / 2 | 5.338 / 5.663 | 0.00341588 / 0.00347588 |
| Y2 | AB | Pass / Pass | 2 / 2 | 5.112 / 5.737 | 0.00381488 / 0.00349788 |
| Y3 | BA | Pass / Pass | 2 / 2 | 5.551 / 5.377 | 0.00372988 / 0.00348444 |
| N3 | AB | Pass / Pass | 2 / 2 | 5.176 / 5.678 | 0.00355988 / 0.00353288 |
| N4 | AB | Pass / Pass | 2 / 2 | 5.839 / 5.003 | 0.00350488 / 0.00360644 |
| Y4 | BA | Pass / Pass | 2 / 2 | 4.532 / 5.292 | 0.00345288 / 0.00358888 |
| Y5 | AB | Pass / Pass | 2 / 2 | 5.174 / 5.744 | 0.00355388 / 0.00348888 |
| N5 | BA | Pass / Pass | 2 / 2 | 7.250 / 4.961 | 0.00358388 / 0.00353288 |
| N6 | AB | Pass / Pass | 2 / 2 | 5.205 / 5.678 | 0.00345088 / 0.00362188 |
| Y6 | BA | Pass / Pass | 2 / 2 | 5.163 / 5.979 | 0.00347088 / 0.00374588 |

The closed run sent 48 requests. All 48 terminal usage records matched the
provider, UI counters and stored messages. The combined estimate was CNY
0.08555480. No membership turns were used.
A had 70529 input tokens (35456 cached) and 1857 output tokens.
B had 70957 input tokens (35584 cached) and 1565 output tokens.

All 12 pairs used the same number of requests on both versions. B omitted
the working directory in all 12 tasks. A omitted it eight times, supplied
a dot three times and passed the absolute workspace root once. In N1 on
A, preparation failed on that absolute path. No card appeared and no
effect ran. The model ended the task without correcting the argument.
Both N1 trials used two requests. Only B reached a denial.

The mean cost decreased 2.00% and mean elapsed time increased 0.76%.
The 11 pairs where both passed differed by just 0.28% in aggregate cost.
The results support retaining the fix for reliability. They do not show
a repeatable reduction in request count. All 48 final responses named
the requested model alias and none supplied a system fingerprint.

An independent scripted rehearsal forced the exact absolute workspace root.
The same scripted model corrected a preparation failure on A, using three
requests. B reached approval immediately and needed two requests. Only the
live model selected its own arguments. Six repeats per version and decision
on one prompt cannot establish a long-run rate or isolate latency or cache
effects. See the [single-pair retest](2026-12-29-approval-retest.md) for the
earlier observation.
