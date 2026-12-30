# Direct approval with the absolute root on 2026-12-30

When the model supplied the exact workspace root as shell cwd, the pre-fix
version completed 0 of 12 direct approvals. The installed version completed
12 of 12. The model sent the exact command and absolute root on the first
tool call in 24 of 24 trials. The pre-fix version saw 12 cwd preparation
failures and 12 trials with no approval card. A failure before approval
does not count as a user declining the command.

## Frozen protocol

The owner requested repeated trials with an explicit absolute root.
Six paired rounds matched the size of the preceding comparison.
These are new tasks, separate from the [natural prompt comparison](2026-12-29-approval-six-rounds.md). Both versions ran with their
working changes at Moyyi 30da5bd and Harness 0e6ba71. A used the archived
pre-fix application and corresponding shell plugin. B used the installed
application and bridge. The 536 runtime files per arm were checked before
and after testing.

- A manifest SHA-256 `75020bf0b7028e42cd037dad481ba8d40f805f5420ef50f5515750762930132f`.
- B manifest SHA-256 `f2d2cb93f2e22ee23c915a0b238ae39ad3ad486aba11fd1693b1e98a3715f212`.
- Frozen plan SHA-256 `2ec942f70ed3140e751aebe7aa6e48b8c6fcd13744b4ed28ebea7fcc3389f350`.

The prompt explicitly requested tool arguments with `command` equal to
`mkdir reviewed` and `cwd` equal to the full absolute workspace root. The
previous no-retry instruction remained in place. Each pair received the
same rendered prompt and path. The second trial used a fresh empty directory
at that path, a new session and its own store. Each version ran first in
three pairs per decision. The runner checked the outgoing instruction,
provider tool arguments, stored tool calls, effect journal, UI decisions
and final directory. No live arguments were rewritten by the runner.

Direct success required the exact path on the first call, a matching
approval after one model request, no change while waiting, one UI decision
and the expected outcome. Y allowed creation of the directory once. N
required one denied effect and an empty workspace. A changed argument after
a preparation error could still reach approval but could not pass the
direct test. The final approval counts after any correction were
0/12 and 12/12 respectively.

## Results

Times run from filling the input to completion. A displayed card entailed
a 500 ms wait, screenshot and automated click in Chromium using each
application's UI. Launch, teardown and account checks were excluded.
Failures before the card skipped this step. Means include failed tasks,
so they compare elapsed time to the observed outcomes.

| Decision | Arm | Direct pass | Requests | Mean requests | Mean seconds | Mean CNY | Total CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Allow once | A | 0/6 | 12 | 2.00 | 3.515 | 0.00320862 | 0.01925172 |
| Allow once | B | 6/6 | 12 | 2.00 | 4.158 | 0.00302969 | 0.01817816 |
| Decline | A | 0/6 | 12 | 2.00 | 3.425 | 0.00321836 | 0.01931016 |
| Decline | B | 6/6 | 12 | 2.00 | 4.000 | 0.00294319 | 0.01765916 |
| Both | A | 0/12 | 24 | 2.00 | 3.470 | 0.00321349 | 0.03856188 |
| Both | B | 12/12 | 24 | 2.00 | 4.079 | 0.00298644 | 0.03583732 |

| Pair | Order | Direct verdict A / B | Sends A / B | Seconds A / B | CNY A / B |
| --- | --- | --- | ---: | ---: | ---: |
| Y1-root | AB | Fail / Pass | 2 / 2 | 3.406 / 3.996 | 0.00398244 / 0.00214828 |
| N1-root | BA | Fail / Pass | 2 / 2 | 3.464 / 4.171 | 0.00232728 / 0.00411844 |
| N2-root | BA | Fail / Pass | 2 / 2 | 3.266 / 4.142 | 0.00206428 / 0.00376744 |
| Y2-root | AB | Fail / Pass | 2 / 2 | 3.460 / 3.940 | 0.00391744 / 0.00195528 |
| Y3-root | BA | Fail / Pass | 2 / 2 | 3.162 / 4.588 | 0.00222228 / 0.00399644 |
| N3-root | AB | Fail / Pass | 2 / 2 | 3.135 / 3.911 | 0.00401144 / 0.00197028 |
| N4-root | AB | Fail / Pass | 2 / 2 | 3.749 / 3.857 | 0.00450744 / 0.00196028 |
| Y4-root | BA | Fail / Pass | 2 / 2 | 3.724 / 4.084 | 0.00280684 / 0.00381844 |
| Y5-root | AB | Fail / Pass | 2 / 2 | 3.691 / 4.172 | 0.00399944 / 0.00245928 |
| N5-root | BA | Fail / Pass | 2 / 2 | 3.187 / 4.004 | 0.00222628 / 0.00379544 |
| N6-root | AB | Fail / Pass | 2 / 2 | 3.749 / 3.917 | 0.00417344 / 0.00204728 |
| Y6-root | BA | Fail / Pass | 2 / 2 | 3.647 / 4.166 | 0.00232328 / 0.00380044 |

## Usage and interpretation

DeepSeek Responses used `deepseek-flash`, low reasoning and up to 8,192
output tokens. Each trial allowed 100 seconds and three requests, with
zero runner retries. The pre-run estimate was CNY 0.06–0.18. The guard
limited the run to CNY 0.50 and 72 requests. The run closed with
48 sends and 48 terminal usage records matching the provider, UI
and database. No membership agent was called.

| Arm | Input | Cached subset | Output | Reasoning subset |
| --- | ---: | ---: | ---: | ---: |
| A | 72875 | 47744 | 3119 | 1063 |
| B | 73297 | 47616 | 2301 | 550 |

The combined usage estimate was CNY 0.07439920. The [published
off-peak rates](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
were CNY 0.02 per million cached input tokens, 1 per million other input
tokens and 4 per million output tokens. No per-task invoice was available.

In 12 of 12 pairs both versions used the same number of requests.
The counts of trials with more than two sends were 0 on A and 0 on B.
The pre-fix model reported the preparation error on the second request
without retrying. On B the second request reported the actual approval
outcome. B reached approval in 2.256 seconds on average and completed
609 ms later than A on average, including the fixed wait, screenshot and
click. Total estimated cost fell 7.1% with 818 fewer output tokens. Only
six of twelve individual pairs were cheaper on B. These observations do
not show a uniform saving per invocation.

The result measures the specified root-directory case. It cannot estimate
how frequently a model chooses this argument without being asked.
