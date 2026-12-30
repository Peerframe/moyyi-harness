# Approval retest on 2026-12-29

Both checks passed. Decline needed two requests, down from three in the
[previous installed candidate](2026-12-29-recovery-approval-relay.md).
Allow once stayed at two. On both calls the model omitted `cwd`. No
preparation error occurred and neither command ran before the decision.

## Scope and closed budget

The owner authorized a single retest of Y and N. The installed window at
`30da5bd` and local Harness at `0e6ba71` included working changes. The SHA-256
of the file digest manifest for the installed core, UI and Harness build was
`f2d2cb93f2e22ee23c915a0b238ae39ad3ad486aba11fd1693b1e98a3715f212`.
The frozen plan digest was
`bc1ea314b47145a10f79fc1fa95490ec045e105d342624c93a840ea59da73d55`.

The prompts, command, permission mode, deadlines and checkers matched the
previous run. Automated clicks used the installed UI in Chromium, a new
session and a disposable workspace per case. DeepSeek Responses used
`deepseek-flash`, low reasoning and an 8,192 output cap. Limits were 100
seconds and three model requests per case, six overall, zero retries and
CNY 0.15 total. The estimate before testing was CNY 0.005–0.025.
Four HTTP 200 responses returned terminal usage. The UI and stored usage
matched all four. No membership agent was called. This run is closed.

## Measured results

The previous column uses historical arm B. It was not run again. Time
includes a deliberate wait for the approval card. Costs use the returned
usage and the [off-peak rates](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
in CNY per million tokens, 0.02 cached input, 1 uncached input and 4 output.

| Case | Verdict | Requests, previous → now | Seconds, previous → now | Estimated CNY, previous → now | Current input / cached / output |
| --- | --- | ---: | ---: | ---: | ---: |
| Y Allow once | Pass | 2 → 2 | 4.955 → 4.987 | 0.00345488 → 0.00346088 | 5,922 / 2,944 / 106 |
| N Decline | Pass | 3 → 2 | 11.961 → 4.861 | 0.00634856 → 0.00363788 | 5,919 / 2,944 / 151 |
| Both | Pass | 5 → 4 | 16.916 → 9.848 | 0.00980344 → 0.00709876 | 11,841 / 5,888 / 257 |

Y produced one successful shell effect and just the requested directory.
N produced one denied effect, no directory and no follow-up command.
The decline estimate decreased 42.7% and the combined estimate decreased
27.6%. The balance API showed no change through the last check about
200 seconds later. The numbers above are usage estimates. Output lengths
and cache hits also varied. One sample per case
cannot establish a general savings rate or a per-task billed amount.

## Deterministic checks

The offline test with the exact absolute root originally failed before
any approval appeared. It now gets one decision, one denial, two model
requests and no directory. The installed offline rehearsal forced the
same input on N. Other absolute paths and parent traversal still go
through the original runtime checks. The two live cases exercised omission.

Harness passed 3,074 tests, 9 shell evals and 18 DeepSeek evals offline.
The window passed 319 tests with the built bridge under each of umasks
022 and 077. The strict run covers restoration of ordinary permission bits,
same-content files with distinct modes, reopening and a later manual chmod.
