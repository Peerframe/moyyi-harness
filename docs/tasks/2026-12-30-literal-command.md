# Literal command and first-request cache comparison

2026-12-30 · Window follow-up to [single-command completion](2026-12-30-command-report.md)

[ADR 0062](../decisions/0062-literal-command.md) restricts the first action in
a literal command request. It keeps the command in the user message and gives
the model a single shell tool and a stable workspace-relative root fact.

- Window HEAD `163447d258916459dcc7269bd92afe1607de983c`
- Harness HEAD `0e6ba71ef4f6a8649a339f7719398321d64a450f`
- Previous installed manifest `6e7cb6d3c883e4fdcaaaf44f9da2cb25188b5f3eb1a261ad7f6d1bf5dd57a153`
- New installed manifest `36fe9c30e2698be14d1a61e9ac07af8981911377ab53c01b232857605ab8212a`
- Frozen plan `2c7ae6085aaca0b0c58d9fea98f0acf825a6703bba64495fcabf13c5bc5f5659`

Both checkouts included uncommitted changes. The file manifests identify the
installed versions. The signed window bundle stayed the same and the local
bridge was rebuilt. The only runtime changes among 539 files were bridge,
runtime and core outputs. Chromium drove the installed window resources
and actual installed bridge in a separate session and empty directory per case.

## Protocol

Six allow-once and six decline assignments ran in the same order as the prior
twelve B samples, which are used as a historical baseline. No new baseline
sends, warmup sends or retries by the test runner or transport. Two offline
control trials verified both click paths and identical request bodies across
different roots before the live plan was frozen.

The exact previous prompt requested `mkdir reviewed` and a short report,
without specifying working directory, tool choice, approval or retries. The
model could correct its output. The runner never modified model arguments.
The unchanged checker required a single matching approval, no early write,
the expected decision, a completed response and exact workspace state.
Only a first card for the literal command or `mkdir reviewed && ls -ld reviewed`
could receive the assigned click. All other cards were declined. Prior
rewrites still count as failures. The new product restricts the model to
the user's literal command before any approval. Extra reads are tracked.
The timing includes the screenshot and 500 ms wait where the card matched,
excluding setup, cleanup and account probes. All cases count toward means.

DeepSeek Responses used `deepseek-flash` with low reasoning and at most
8,192 output tokens. Per-task limits were 100 seconds and ten sends. The
group limit was 120 sends and CNY 0.25 with an advance estimate of CNY
0.01–0.09. All 24 model sends had complete usage matching both local stores
and the UI counters. There were no unavailable tasks, replacements, membership
turns or provider fingerprints in the observed requests.

## Results

| Assignment | Round | Pass | Sends | Mean s | First cache | All cache | Mean CNY | Total CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Allow | Previous | 4/6 | 12 | 3.955 | 4.50% | 10.88% | 0.00736403 | 0.04418416 |
| Allow | Current | 6/6 | 12 | 4.726 | 71.18% | 65.10% | 0.00232037 | 0.01392224 |
| Decline | Previous | 4/6 | 13 | 4.412 | 4.50% | 21.38% | 0.00794432 | 0.04766592 |
| Decline | Current | 6/6 | 12 | 4.232 | 83.04% | 73.87% | 0.00192901 | 0.01157408 |
| All | Previous | 8/12 | 25 | 4.183 | 4.50% | 16.52% | 0.00765417 | 0.09185008 |
| All | Current | 12/12 | 24 | 4.479 | 77.11% | 69.48% | 0.00212469 | 0.02549632 |

Every first command was literal, with one approval and no follow-up
inspection or second approval. The first call in the previous round was
the literal command in seven cases. One more used it after preliminary
reads. The other four rewrote the command. Mean duration rose by 7.1%
over the entire group. For the eight prior and twelve current successful
cases the corresponding means were 4.473 and 4.479 s.

The checker assesses approval and state, not every sentence. Y2 added
an incorrect claim about the command succeeding if the target existed.
A separate local check with an existing directory returned exit code 1.
The live fixture started empty and the directory was created correctly.

## Cache and cost

The rate is total cached input divided by total input. First-request
cached input rose from 1,536 of 34,165 tokens to 9,984 of 12,948. Twelve
different root hashes mapped to one complete first-request body hash on
the candidate. The tool count fell from twelve to one. The first case
hit 128 of 1,079 tokens. The next eleven each hit 896. The entire run
used 20,448 input tokens including 14,208 cached and 1,556 output tokens.

The estimates apply [peak rates](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
per million tokens of CNY 0.04 cached input, 2 remaining input and 8 output.
The account balance changed by CNY 0.01 within the observation interval.
This does not reconcile individual charges. Model usage is the consistent
comparison basis. The historical design and small identical prompts cannot
establish long-run performance or isolate the effect of each change.
[Upstream caching](https://api-docs.deepseek.com/zh-cn/guides/kv_cache/) is best effort.

## New trials in execution order

Y means allow once and N means decline. The last two columns cover the first send only.

| ID | Result | Sends | ms | CNY | Input | Cached | Output | First input | First cached |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Y1 | pass | 2 | 6068 | 0.00382624 | 1704 | 256 | 115 | 1079 | 128 |
| N1 | pass | 2 | 3967 | 0.00219808 | 1704 | 1152 | 131 | 1079 | 896 |
| N2 | pass | 2 | 4754 | 0.00184320 | 1704 | 1280 | 118 | 1079 | 896 |
| Y2 | pass | 2 | 4739 | 0.00204320 | 1704 | 1280 | 143 | 1079 | 896 |
| Y3 | pass | 2 | 4430 | 0.00173920 | 1704 | 1280 | 105 | 1079 | 896 |
| N3 | pass | 2 | 4437 | 0.00190720 | 1704 | 1280 | 126 | 1079 | 896 |
| N4 | pass | 2 | 4012 | 0.00189920 | 1704 | 1280 | 125 | 1079 | 896 |
| Y4 | pass | 2 | 4533 | 0.00261120 | 1704 | 1280 | 214 | 1079 | 896 |
| Y5 | pass | 2 | 4565 | 0.00197120 | 1704 | 1280 | 134 | 1079 | 896 |
| N5 | pass | 2 | 4061 | 0.00182720 | 1704 | 1280 | 116 | 1079 | 896 |
| N6 | pass | 2 | 4161 | 0.00189920 | 1704 | 1280 | 125 | 1079 | 896 |
| Y6 | pass | 2 | 4018 | 0.00173120 | 1704 | 1280 | 104 | 1079 | 896 |

Four additional offline controls replayed the previously altered commands
before supplying a scripted correction. Only the correction reached approval.
Each trial had one effect and a tool-free final response. These controls are
excluded from live results and do not measure model self-correction ability.
