# Confirmed background stops

2026-12-30 · Follow-up to [stable handles](2026-12-30-stable-handles.md)

All six new tasks read the running process output, stopped the same process
and immediately returned the correct code. Extra checks and their approval
requests fell from three to zero. This is a historical comparison.

## Change and scope

The process registry sets the stop state before sending a signal. Only a
completed stop with exit, closed streams and a process-group probe returning
ESRCH can supply the new `stoppedGroup` confirmation. The shell plugin
includes a short instruction in the result only when the handle matches,
the state is stopped, this read had no missing or unread bytes and the
serialized receipt fits. Ordinary polls cannot attest to group cleanup.
The instruction leaves room for other requested work. No tool list, command
allowlist, forced answer mode, prompt matcher or approval rule changed.

## Frozen envelope

- Window HEAD `163447d258916459dcc7269bd92afe1607de983c`
- Harness HEAD `0e6ba71ef4f6a8649a339f7719398321d64a450f`
- Previous installed manifest `805959f8293d74e8c87fee2b980c43ee51e3726eed3c3aea21c8966eb6e91e06`
- Updated installed manifest `70d200fcc48eb51bced56e6d14b5ff61ecd72605522f508b759b4b9ca1fcd48e`
- Plan SHA-256 `a9c362bbc3f3955b7c9eb52a52d372f9887966a6d04bd2a2afd5a08e1ecc4558`
- Unchanged judge SHA-256 `bd958d338b5d1302edcd1ac869104ae0be1d55146d86db78e85331b834830f99`

Both checkouts had local edits. The manifests cover the installed window
core and UI and the Harness build. The process contract, registry and shell
plugin account for the entire build delta, including declarations and maps.
Tests exercised the installed backend using its external Harness, with
scripted approval responses. No GUI automation was involved.

P1B through P6B keep the verdicts from the prior run. S1B through S6B
used the same instructions and watcher script in new independent sessions,
storage and workspaces. Each invocation generated a fresh random code.
Only the exact startup command was approved once. The built-in stop rule
was unchanged. Task duration runs from send to window completion, including
scripted approvals and excluding setup and audit.

The judge checks for a successful background launch, a matching running
read, a same-handle stop after the read, the process gone and the exact code
as the final answer. Strict success also requires one approval and one shell
command, unchanged files, no writes or retained leases, and clean completion.
Post-stop tool calls are counted separately, including reads without approval.

Both batches used the work permission, Responses `deepseek-flash`, low reasoning,
8192 output tokens, 12 sends and 150 seconds per task. The new batch allowed
72 sends total, estimated CNY 0.025–0.08 with a CNY 0.375 ceiling. Offline
preflight preceded the six tasks. No paid warmup, retry or replacement.
All requests returned HTTP 200 with usage matching the window. No provider
fingerprint was supplied.

## Results

| Batch | Strict | Process and code | Sends | Mean s | First | After start | After stop | Overall | Est. CNY |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| old | 3/6 | 6/6 | 27 | 7.618 | 80.91% | 94.20% | 94.36% | 87.33% | 0.04093352 |
| new | 6/6 | 6/6 | 24 | 6.149 | 89.96% | 94.15% | 93.82% | 92.82% | 0.02559048 |

Each percentage divides pooled hit input by pooled input. After start and
after stop cover only the first send after the relevant receipt. The
system and ordered tool hashes were identical across all 51 sends. All
24 new sends used automatic tool choice. The six final sends included the
confirmed stop in the outgoing payload.

P1B and P2B requested a shell status check using `kill -0`. P6B requested
`ps`. All three were refused without execution. Their fifth sends hit only
640 of 3,876 input tokens and cost an estimated CNY 0.00926560. The new
batch had six total approval prompts instead of nine, zero additional
tool calls after stop and no fifth sends. Total estimated charges from
the first post-stop send through completion fell from CNY 0.01670008
to 0.00469560. The first post-stop hit rate dipped slightly.

[Peak pricing](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/) in
CNY per million tokens was 0.04 for cached input, 2 for uncached input
and 8 for output including reasoning. The new total was CNY 0.02559048.
The account-wide balance was CNY 0.02 lower at 2026-12-30T02:59:57.922Z. The balance is rounded and cannot establish per-request charges.

The previous six tasks were interleaved with other tasks. The new six
ran consecutively. Initial hit rates, output lengths, model behavior and
load varied. These small samples cannot establish a long-term success rate
or attribute the entire cost difference to stop confirmation.

## Per-task evidence

| ID | Strict | Sends | ms | Extra approvals | Tools after stop | Input | Cached | Output | Reasoning | Est. CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| P1B | no | 5 | 8557 | 1 | 1 | 13864 | 10240 | 410 | 190 | 0.01093760 |
| P2B | no | 5 | 8018 | 1 | 1 | 14033 | 12160 | 377 | 137 | 0.00724840 |
| P3B | yes | 4 | 6650 | 0 | 0 | 12783 | 11904 | 294 | 108 | 0.00458616 |
| P4B | yes | 4 | 6952 | 0 | 0 | 12819 | 11904 | 341 | 157 | 0.00503416 |
| P5B | yes | 4 | 6730 | 0 | 0 | 12720 | 11904 | 326 | 142 | 0.00471616 |
| P6B | no | 5 | 8803 | 1 | 1 | 13806 | 11776 | 485 | 283 | 0.00841104 |
| S1B | yes | 4 | 5793 | 0 | 0 | 12694 | 11648 | 247 | 101 | 0.00453392 |
| S2B | yes | 4 | 6118 | 0 | 0 | 12762 | 11904 | 222 | 54 | 0.00396816 |
| S3B | yes | 4 | 5815 | 0 | 0 | 12762 | 11904 | 246 | 62 | 0.00416016 |
| S4B | yes | 4 | 6312 | 0 | 0 | 12849 | 11904 | 273 | 87 | 0.00455016 |
| S5B | yes | 4 | 6542 | 0 | 0 | 12576 | 11648 | 177 | 26 | 0.00373792 |
| S6B | yes | 4 | 6313 | 0 | 0 | 12758 | 11904 | 307 | 161 | 0.00464016 |
