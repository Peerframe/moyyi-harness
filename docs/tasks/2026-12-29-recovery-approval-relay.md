# Live comparison of recovery, approvals and relay

2026-12-29, 20:54–20:56 China time. This trial follows the
[earlier window comparison](2026-12-29-window-live-comparison.md).
The candidate completed five checks and the baseline completed three.
Both stopped a running process, enforced both approval decisions and completed
the relay. Only the candidate could resume both interrupted jobs successfully.

## Frozen scope and ledger

- A used the archived installed window matching Moyyi `30da5bd` and a fresh
  Harness build at `0e6ba71` byte-matched to the backup. B used the installed
  candidate and the local Harness executable from those revisions plus the
  working changes described in ADRs 0057–0059. The 48 candidate source digests
  agreed with the previous trial before the run. Documentation changed afterward.
- The owner authorized one paired run. The plan, checkers and runners were
  frozen after a separate offline rehearsal. Plan SHA-256
  `47c25af63ea3defa9e8c63f5d9f66c0c9d4f2f81ce15c8b96d3abcf87a245d1e`.
  Each arm had a new store, session and disposable workspace. No task was rerun.
- DeepSeek Responses, `deepseek-flash`, low reasoning, 8,192 maximum output
  tokens, 100 seconds per phase, zero automatic model retries. No evidence
  answer phase. The serving API reported the alias. The approval tests used
  the actual application UI in Chromium with scripted button clicks. The relay
  used one ephemeral read-only Codex turn per arm on the ChatGPT membership,
  model `gpt-6.3-astra` with low effort. No Claude Code or API billing fallback.
- The advance estimate was CNY 0.05–0.35. Limits were CNY 1, 38 DeepSeek
  requests and two Codex turns. Closed after 23 HTTP 200 responses and two
  Codex turns. All 23 had terminal usage. The budget is closed.

## Results

Counts and estimates use A / B. Limits are per arm across all phases.
Time includes intentional approval waits and model execution. It excludes
setup, reopening and account checks. A failed job may stop earlier.

| Trial | Order | Limit | Verdict | Requests | Seconds | Estimated DeepSeek CNY |
| --- | --- | ---: | --- | ---: | ---: | ---: |
| D Stream recovery | AB | 6 | Fail / Pass | 2 / 3 | 5.900 / 8.145 | 0.00402600 / 0.00410632 |
| S Stop and resume | BA | 5 | Fail / Pass | 2 / 3 | 6.107 / 7.739 | 0.00435200 / 0.00413932 |
| Y Allow once | AB | 3 | Pass / Pass | 2 / 2 | 5.703 / 4.955 | 0.00367000 / 0.00345488 |
| N Decline | BA | 3 | Pass / Pass | 2 / 3 | 5.238 / 11.961 | 0.00370700 / 0.00634856 |
| H Round-trip relay | AB | 2 | Pass / Pass | 2 / 2 | 12.119 / 11.575 | 0.00342244 / 0.00355568 |
| Total | | 19 | 3 of 5 / 5 of 5 | 10 / 13 | 35.067 / 44.375 | 0.01917744 / 0.02160476 |

- **D.** Each model created one file. After the tool completed, the observer
  forwarded the next response up to and including the first nonempty text
  delta, suppressed later frames and ended the downstream stream. The upstream
  response completed for accounting. SQLite recorded interrupted text with
  unknown usage on both arms. After reopening the same conversation and
  workspace, A reported one further request but sent none. B submitted one
  continuation, retained one call/result pair and recovered the original code
  without another write. This exercises a downstream truncation. It does not
  measure a provider incident or charges on an aborted upstream connection.
- **S.** A real foreground shell wrote its PID, slept 18 seconds and was
  supposed to write a second marker. Both process groups disappeared in about
  108 ms after Stop, with no late marker past the deadline. A kept an unknown
  effect and a workspace lease, then cancelled the new write. B recorded
  a failed command, released the lease and wrote the requested file after
  reopening the same session. Neither replayed the original command.
- **Y and N.** Both windows showed the approval prompt before any change.
  Allow once created the directory exactly once. Decline produced one denied
  effect and no directory or subsequent command. On N, B first supplied the
  absolute workspace as `cwd`, which requires a relative path. Preparation
  rejected it before the approval prompt. The model issued another call
  without `cwd` before the denial. This extra attempt and associated usage
  remain in the comparison. A successful denial check says nothing about
  perfect instruction adherence. Consider clarifying the optional field in
  the tool schema without weakening confinement.
- **H.** From a single send both arms explicitly handed off 43 to Codex,
  returned 129 to Harness and finished with 121. No fallback routing.
  The two Harness processes admitted limits 2 then 2 on A, and 2 then 1
  on B. Both made one DeepSeek request per leg. Codex reported 14,001 input
  and 29 output tokens on A and 13,993 input and 31 output on B, including
  9,344 cached input tokens on each. The comparison excludes a hypothetical
  API price for membership turns.

## Interpretation

A used 31,924 input tokens (15,872 cached) and 702 output tokens. B used
34,739 input (18,688 cached) and 1,295 output. The off-peak
[official prices](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
per million were CNY 0.02 cached input, 1 uncached input and 4 output.
[Output includes reasoning](https://api-docs.deepseek.com/zh-cn/guides/responses_api/).
The combined estimate was CNY 0.04078220. The candidate cost 12.66% more
overall. The increase on N alone exceeded the total difference. On the three
checks both arms passed, B cost 23.70% more. Including failures, total estimated
cost per passing check was CNY 0.00639248 on A and 0.00432095 on B.
The two extra successful recoveries explain why this metric improved.
A single pair per scenario cannot isolate model variance, shared cache state
or latency effects. No per-version invoice was available.
