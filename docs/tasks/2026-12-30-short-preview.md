# Compact previews for recorded tool output

2026-12-30 · [Prior long-output trials](2026-12-30-stable-handles.md) · [Storage and retrieval](../decisions/0046-recorded-tool-output.md)

The first request issuing a range read used 82.4% fewer uncached input
tokens. Its pooled cache hit rate rose from 60.84% to 89.76%.
Each of the six new tasks succeeded with three requests and one read.

## Change

For an oversized, successful text result the runtime stores the complete
observation and limits the serialized head, tail, omitted byte count,
retrieval hint and any reminder to 2 KiB or the lower host limit. The
preview search also bounds its first candidate by that budget to avoid
repeatedly rendering large parts of the original. Inline results and
failure diagnostics retain their prior budgets. The session-bound reader
still returns up to 8 KiB per call, subject to the configured output limit
and valid UTF-8 boundaries. No persisted format, approval, tool schema
or provider instruction changed.

## Frozen envelope

- Window HEAD `163447d258916459dcc7269bd92afe1607de983c`
- Harness HEAD `0e6ba71ef4f6a8649a339f7719398321d64a450f`
- Previous long-output trial manifest `805959f8293d74e8c87fee2b980c43ee51e3726eed3c3aea21c8966eb6e91e06`
- Installed before this change `70d200fcc48eb51bced56e6d14b5ff61ecd72605522f508b759b4b9ca1fcd48e`
- Installed and tested `e7dabb37117b96ef8f96b6012cfed1e56e2e791bd177fdbaef0adafb7d728d99`
- Frozen plan SHA-256 `19a837438886f299eb2629cf4161c729e5e3e8fa6649387f86245c901895cd4d`
- Unchanged judge SHA-256 `bd958d338b5d1302edcd1ac869104ae0be1d55146d86db78e85331b834830f99`

Both repositories had local edits. The manifests include installed window
core, UI and Harness dist. The intervening [background stop change](2026-12-30-background-stop.md)
affected a different capability. Only the tool-output projection, runtime
result processor and their source maps changed in this build.

The previous verdicts for L1B through L6B are historical. R1B through R6B
ran once each with the same scripts, prompts, model, installed window
backend, work permission and checker. Every run used an independent session,
storage and root. The script generated a different random 16-digit hexadecimal
code each time. Scripted approval allowed only the original command once.
Elapsed time ran from task dispatch through window completion, including
scripted approval and excluding setup and audit. No GUI automation was used.

The judge required a clean end, one approval and one unmodified command,
an unchanged workspace, no write or retained lease, a normal foreground
exit and a complete saved receipt whose hash matched the recorded handle.
The preview had to omit the code. A range read using the same reference
had to recover the bytes containing the code, and the model had to return
the code alone. The task supplied an approximate byte position.

Both batches used Responses `deepseek-flash`, low reasoning, 8192 output
tokens, 12 model sends and 150 seconds per task. The new plan allowed
72 sends total, CNY 0.025–0.08 estimated and CNY 0.375 maximum. No paid
warmup, retry or replacement. All 36 sends returned HTTP 200 with usage
matching the window. The service did not supply a system fingerprint.

## Results

| Batch | Pass | Sends | Mean s | First | Issue read | After read | Overall | Est. CNY |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| old | 6/6 | 18 | 6.496 | 88.67% | 60.84% | 90.85% | 79.36% | 0.05024144 |
| new | 6/6 | 18 | 5.667 | 89.45% | 89.76% | 85.35% | 87.94% | 0.03128856 |

Each percentage divides pooled cached input by pooled input. Every request
that issued the first range read was the second send, immediately following
storage. The third send included the returned range. All requests shared
the same system and ordered tool hashes. Each updated preview matched the
one recorded for that invocation on both subsequent sends.

| Batch | Preview bytes per task | Read input | Cached | Uncached | Input CNY | Read CNY incl. output |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| old | 32393 | 28821 | 17536 | 11285 | 0.02327144 | 0.03223144 |
| new | 1986 | 19395 | 17408 | 1987 | 0.00467032 | 0.01342232 |

Every saved receipt contained 32,683 bytes. Read-request bodies totaled
264,460 bytes in the prior batch and 79,940 in the new batch. The absolute
number of cached input tokens on these sends fell by 128. The reduction
of 9,298 uncached tokens explains the higher fraction. The lower read input
charge accounts for 98.1% of the total estimated savings.

The model requested 38,912 bytes from storage versus 30,200 previously.
The shorter prefix and larger returned ranges coincided with a lower cache
hit rate on the final send, whose cost rose from CNY 0.00873872 to
0.00926984. No additional reads were needed. The previous batch was
interleaved with background tasks while these six ran consecutively.
Serving conditions, output length and model decisions may vary. Results
cannot predict the number of reads needed for an unknown location.

[Peak pricing](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/) in
CNY per million tokens was 0.04 for cached input, 2 for uncached input
and 8 for output including reasoning. The new total was CNY 0.03128856.
The account-wide balance was CNY 0.04 lower at 2026-12-30T03:10:32.275Z. The balance is rounded and cannot establish per-request charges.

## Per-task evidence

| ID | Pass | Sends | ms | Read offset | Read bytes | Read input | Read cached | All input | Cached | Output | Reasoning | Est. CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| L1B | yes | 3 | 6686 | 16000 | 600 | 4822 | 2944 | 12939 | 10368 | 382 | 201 | 0.00861272 |
| L2B | yes | 3 | 7035 | 14000 | 8192 | 4830 | 2944 | 13298 | 10496 | 373 | 187 | 0.00900784 |
| L3B | yes | 3 | 6232 | 14500 | 4000 | 4798 | 2944 | 13015 | 10368 | 301 | 115 | 0.00811672 |
| L4B | yes | 3 | 6193 | 16000 | 1024 | 4817 | 2944 | 12881 | 10368 | 299 | 131 | 0.00783272 |
| L5B | yes | 3 | 6587 | 14000 | 8192 | 4744 | 2816 | 13136 | 10240 | 239 | 77 | 0.00811360 |
| L6B | yes | 3 | 6241 | 14000 | 8192 | 4810 | 2944 | 13277 | 10496 | 322 | 166 | 0.00855784 |
| R1B | yes | 3 | 5215 | 15000 | 4096 | 3226 | 2944 | 9835 | 8832 | 263 | 80 | 0.00446328 |
| R2B | yes | 3 | 5996 | 15000 | 8192 | 3265 | 2944 | 10235 | 8960 | 371 | 186 | 0.00587640 |
| R3B | yes | 3 | 5805 | 12288 | 8192 | 3216 | 2816 | 10059 | 8704 | 319 | 155 | 0.00561016 |
| R4B | yes | 3 | 6080 | 15500 | 2048 | 3248 | 2944 | 9876 | 8960 | 383 | 215 | 0.00525440 |
| R5B | yes | 3 | 5883 | 14000 | 8192 | 3255 | 2944 | 10134 | 8832 | 309 | 121 | 0.00542928 |
| R6B | yes | 3 | 5021 | 16000 | 8192 | 3185 | 2816 | 9972 | 8576 | 190 | 26 | 0.00465504 |
