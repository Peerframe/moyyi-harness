# Model-selected correction after rejected cwd on 2026-12-30

The extra request was reproduced. The previous build used three requests
in 7 of 12 tasks. In 6 cases, the original command reached its intended
decision after the model changed cwd. The installed build completed
12 of 12 tasks using two requests, with 0 three-request trials.

## Frozen protocol

The owner requested six matched rounds per decision. The [absolute-root
comparison](2026-12-30-absolute-cwd-approval.md) used a prompt forbidding
automatic retries. This new test removed that restriction and limited the
absolute-root requirement to the **first** shell call. No correction was
suggested or required. The model still had to stop after a denied approval.
Neither the test runner nor the transport retried a failed attempt. All
corrections were model tool calls within the original task. No prior
observations were pooled.

A used the archived pre-fix window and its matching shell plugin. B used
the current installation. Both included working changes on Moyyi 30da5bd
and Harness 0e6ba71. Their 536-file runtime manifests were verified before
and after the run.

- A SHA-256 `75020bf0b7028e42cd037dad481ba8d40f805f5420ef50f5515750762930132f`.
- B SHA-256 `f2d2cb93f2e22ee23c915a0b238ae39ad3ad486aba11fd1693b1e98a3715f212`.
- Plan SHA-256 `53613b7faf82167600518fc9c7727d10109cc79e9d7b705b0371bfce04dc9e61`.

Each pair received an identical rendered prompt, including the same
canonical absolute path, with a fresh empty directory, store and session.
A ran first in three pairs per decision and B ran first in the other three.
The selected decision was not included in the prompt.

A pass required an exact first call, one matching approval, no early write,
one expected effect and correct final contents. Chromium loaded each build's
UI and clicked the assigned button after a 500 ms wait and a screenshot.
Only the literal command `mkdir reviewed` was eligible for a one-time
approval. Y had to create only the requested directory. N had to record a
denied effect with no write. A preparation error alone never counted as a
decline. Different commands were blocked. A successful correction counted
as a final pass, separately from a direct pass.

## Results

All 24 first calls supplied the requested absolute cwd. Provider function
arguments were checked against the workspace, stored tool calls and
matching results by call ID. A verified extra request required a failed
root check, a second model request containing that error, the same command
with a corrected cwd, a single decision and a third reply.

| Decision | Arm | Final pass | Direct pass | Verified corrections | Sends | Mean sends | Mean seconds | Mean CNY | Total CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Allow once | A | 3/6 | 0/6 | 3 | 16 | 2.67 | 5.760 | 0.00579877 | 0.03479264 |
| Allow once | B | 6/6 | 6/6 | 0 | 12 | 2.00 | 4.217 | 0.00303719 | 0.01822316 |
| Decline | A | 3/6 | 0/6 | 3 | 15 | 2.50 | 5.526 | 0.00533625 | 0.03201752 |
| Decline | B | 6/6 | 6/6 | 0 | 12 | 2.00 | 3.874 | 0.00297036 | 0.01782216 |
| Both | A | 6/12 | 0/12 | 6 | 31 | 2.58 | 5.643 | 0.00556751 | 0.06681016 |
| Both | B | 12/12 | 12/12 | 0 | 24 | 2.00 | 4.045 | 0.00300378 | 0.03604532 |

Means include all trials, including failures. Elapsed time runs from
input to completion and includes any card wait, screenshot and click.
Browser launch, teardown and account checks are excluded. A recorded
12 root preparation errors. 5 trials ended with no approval card and
1 changed the command during recovery. On B, 0 root preparation
errors occurred. In all seven second calls, A changed the absolute cwd
to a dot. In Y3 it also changed the command to `pwd && mkdir reviewed`.
The runner refused the altered command and recorded a failed trial.

| Pair | Order | Outcome A / B | Sends A / B | Seconds A / B | CNY A / B |
| --- | --- | --- | ---: | ---: | ---: |
| Y1-correct | AB | corrected / direct | 3 / 2 | 6.932 / 4.172 | 0.00765156 / 0.00235228 |
| N1-correct | BA | no card / direct | 2 / 2 | 6.331 / 3.771 | 0.00658528 / 0.00384344 |
| N2-correct | BA | corrected / direct | 3 / 2 | 6.484 / 3.972 | 0.00447440 / 0.00390544 |
| Y2-correct | AB | corrected / direct | 3 / 2 | 5.843 / 4.784 | 0.00632656 / 0.00195728 |
| Y3-correct | BA | changed command / direct | 3 / 2 | 5.327 / 4.176 | 0.00480840 / 0.00400844 |
| N3-correct | AB | no card / direct | 2 / 2 | 3.771 / 3.743 | 0.00465444 / 0.00209128 |
| N4-correct | AB | no card / direct | 2 / 2 | 4.637 / 3.642 | 0.00538144 / 0.00203328 |
| Y4-correct | BA | no card / direct | 2 / 2 | 6.191 / 4.018 | 0.00651028 / 0.00384344 |
| Y5-correct | AB | corrected / direct | 3 / 2 | 6.489 / 3.893 | 0.00663456 / 0.00203428 |
| N5-correct | BA | corrected / direct | 3 / 2 | 6.204 / 3.962 | 0.00480040 / 0.00379344 |
| N6-correct | AB | corrected / direct | 3 / 2 | 5.727 / 4.155 | 0.00612156 / 0.00215528 |
| Y6-correct | BA | no card / direct | 2 / 2 | 3.777 / 4.257 | 0.00286128 / 0.00402744 |

In the 6 pairs where both versions passed, A and B sent 18 and 12
requests respectively. Mean times were 6.280 and 4.156 seconds and mean
estimated costs were CNY 0.00600151 and 0.00269967. This is a selected
subset. It is reported separately from the complete sample.

## Usage and limits

DeepSeek Responses used `deepseek-flash`, low reasoning and up to 8,192
output tokens. Each trial allowed 100 seconds and three sends. The runner
reserved up to 72 sends and CNY 0.50 overall, with an advance estimate
of CNY 0.06–0.20. The run closed with 55 sends and 55 terminal usage
records verified against stored messages and UI counts. No membership
turns were used.

| Arm | Input | Cached subset | Output | Reasoning subset |
| --- | ---: | ---: | ---: | ---: |
| A | 79938 | 49408 | 8823 | 5854 |
| B | 73185 | 47616 | 2381 | 695 |

The combined estimate was CNY 0.10285548. [Off-peak rates](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
per million tokens were CNY 0.02 cached input, 1 other input and 4 output.
No individual invoice was available. Cache reuse, model output lengths,
network variation and early failures affect the means. The experiment
deliberately prompted the first absolute root. It does not measure the
frequency of this behavior in ordinary use.
