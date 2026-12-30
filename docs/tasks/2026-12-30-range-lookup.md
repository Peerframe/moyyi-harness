# Narrow range hints for short lookups

2026-12-30 · [Previous short previews](2026-12-30-short-preview.md) · [Storage and retrieval](../decisions/0046-recorded-tool-output.md)

All six tasks still succeeded with one range read and three model sends
each. Total returned bytes fell by 93.4%. The pooled hit rate when answering
rose from 85.35% to 92.71%. Estimated cost fell by 14.95%.

## Change

The old receipt showed a full 8192-byte read from the beginning. With
at least 512 bytes available for a preview, the new hint suggests a
256-byte range centered on a known position when looking up a short
value. It advises widening an incomplete result. Smaller budgets omit
the advice. The model retains control of the range. Full reads up to
8192 bytes, session checks, UTF-8 alignment and nextOffset are unchanged.

Older previews and both new variants are recognized when projecting
shortened history so that a hint does not replace the actual evidence
tail. Projection leaves stored records intact. The tool schema and
shared instructions were unchanged. No prompt matching or command
rewriting was added.

## Frozen envelope

- Window HEAD `163447d258916459dcc7269bd92afe1607de983c`
- Harness HEAD `0e6ba71ef4f6a8649a339f7719398321d64a450f`
- Previous long-output trial manifest `e7dabb37117b96ef8f96b6012cfed1e56e2e791bd177fdbaef0adafb7d728d99`
- Installed and tested `8832421776abd7b243894e416d9a80d9b4e7596333e6d577674eb62912c16513`
- Frozen plan SHA-256 `b3f958e44c5273b093695aad4239fce3fa23aeb3e11d7b71816e0af3c14ac460`
- Unchanged judge SHA-256 `bd958d338b5d1302edcd1ac869104ae0be1d55146d86db78e85331b834830f99`

Both repositories had local edits. The manifests include installed window
core, UI and Harness dist. Only the tool-output projection and its source
map differ. The installed starting build matches the last long-output run.

The previous verdicts for R1B through R6B are historical. W1B through W6B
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

| Batch | Pass | Sends | Mean s | Returned bytes | First | Issue read | Answer | Overall | Est. CNY |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| old | 6/6 | 18 | 5.6667 | 38912 | 89.45% | 89.76% | 85.35% | 87.94% | 0.03128856 |
| new | 6/6 | 18 | 5.3015 | 2560 | 89.50% | 89.28% | 92.71% | 90.61% | 0.02661144 |

Each percentage divides pooled cached input by pooled input. In both
batches each second send issued a range read and each third send returned
the answer. All requests shared the same system and ordered tool hashes.
The updated hint reached all six read requests, with identical recorded
preview text on their final sends. The raw saved receipt was 32,683
bytes each time. Previews measured 1,986 bytes before and 1,987 after.

Actual UTF-8 bytes are summed over every successful range using the
difference between returned nextOffset and offset. This excludes the
preview and JSON envelope. In every case they matched the requested
length. The model chose 256 bytes twice and 512 bytes four times.

| Batch | Answer input | Cached | Uncached | Input CNY | Answer CNY incl. output |
| --- | ---: | ---: | ---: | ---: | ---: |
| old | 23545 | 20096 | 3449 | 0.00770184 | 0.00926984 |
| new | 21538 | 19968 | 1570 | 0.00393872 | 0.00593072 |

The final sends included 1,879 fewer uncached input tokens. The absolute
number of cache hits fell by 128 tokens. Answer-stage charges fell by
36.0%, accounting for 71.4% of estimated savings. The hit rate on the send
issuing the read fell by 0.48 percentage points. Timing, routing, cache
state and model output can vary across consecutive batches. These trials
do not measure searching without a known location or reading long passages.

[Peak pricing](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/) in
CNY per million tokens was 0.04 for cached input, 2 for uncached input
and 8 for output including reasoning. The new total was CNY 0.02661144.
The account-wide balance was CNY 0.02 lower at 2026-12-30T03:21:06.398Z. The balance is rounded and cannot establish per-request charges.

## Per-task evidence

| ID | Pass | Sends | ms | Read offset | Read bytes | Answer input | Answer cached | All input | Cached | Output | Reasoning | Est. CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| R1B | yes | 3 | 5215 | 15000 | 4096 | 3748 | 3328 | 9835 | 8832 | 263 | 80 | 0.00446328 |
| R2B | yes | 3 | 5996 | 15000 | 8192 | 4106 | 3456 | 10235 | 8960 | 371 | 186 | 0.00587640 |
| R3B | yes | 3 | 5805 | 12288 | 8192 | 3982 | 3328 | 10059 | 8704 | 319 | 155 | 0.00561016 |
| R4B | yes | 3 | 6080 | 15500 | 2048 | 3767 | 3456 | 9876 | 8960 | 383 | 215 | 0.00525440 |
| R5B | yes | 3 | 5883 | 14000 | 8192 | 4020 | 3328 | 10134 | 8832 | 309 | 121 | 0.00542928 |
| R6B | yes | 3 | 5021 | 16000 | 8192 | 3922 | 3200 | 9972 | 8576 | 190 | 26 | 0.00465504 |
| W1B | yes | 3 | 5468 | 16192 | 256 | 3627 | 3328 | 9777 | 8832 | 325 | 143 | 0.00484328 |
| W2B | yes | 3 | 4875 | 16150 | 512 | 3584 | 3328 | 9703 | 8832 | 269 | 74 | 0.00424728 |
| W3B | yes | 3 | 5278 | 16256 | 512 | 3573 | 3328 | 9623 | 8704 | 234 | 70 | 0.00405816 |
| W4B | yes | 3 | 5444 | 16192 | 512 | 3617 | 3328 | 9752 | 8832 | 297 | 111 | 0.00456928 |
| W5B | yes | 3 | 5310 | 16192 | 512 | 3571 | 3328 | 9666 | 8704 | 288 | 102 | 0.00457616 |
| W6B | yes | 3 | 5434 | 16192 | 256 | 3566 | 3328 | 9678 | 8832 | 284 | 107 | 0.00431728 |
