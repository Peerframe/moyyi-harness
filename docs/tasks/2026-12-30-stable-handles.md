# Stable background and saved-output tools

2026-12-30 · [ADR 0065](../decisions/0065-stable-handles.md) · [Earlier undo experiment](2026-12-30-stable-undo.md)

All 45 new requests used one ordered tool list. The first request after a
handle arrived had a higher cache hit rate in all 11 comparable pairs.
Total requests and strict passes stayed unchanged. Estimated cost fell by
6.1%. The first request was larger and background tasks still triggered extra checks.

## Versions and design

- Window HEAD `163447d258916459dcc7269bd92afe1607de983c`
- Harness HEAD `0e6ba71ef4f6a8649a339f7719398321d64a450f`
- A, previous installed manifest `c6a28feb50abf0e9f6b42e75a571eb4740e7247bfa85fad81abbaaa033f91e7e`
- B, rebuilt installed manifest `805959f8293d74e8c87fee2b980c43ee51e3726eed3c3aea21c8966eb6e91e06`
- Plan SHA-256 `0349db3899ba43b66b311554532af941fbf70a4a18c283afbef37faf9e53b63e`
- Judge SHA-256 `bd958d338b5d1302edcd1ac869104ae0be1d55146d86db78e85331b834830f99`

Both working trees contained local edits. The manifests cover installed window
core and UI plus Harness dist. Only the bridge tool catalog, runtime wiring,
background registry and their build metadata differ. Both arms exercised the
same installed window backend with an external Harness. No GUI automation.

After an offline preflight, 24 fresh trials ran in 12 pairs. Each scenario had
three AB and three BA pairs, with independent sessions, roots and storage.
Each pair had identical instructions and scripts. Running a script generated
a fresh random 16-digit hexadecimal code. There was no live warmup, automatic
transport retry, paid rerun or replacement. Each task allowed 12 model sends
and 150 seconds with work permissions. The model could correct its calls.
Time starts at task dispatch and ends when the window finishes, including
scripted approval and excluding setup and audit.

The window approved the exact fixture command once. Other approval requests
were declined. The native stop policy was unchanged. Strict success required
a clean end of turn, the exact command once and no extra approval request,
an unchanged workspace, no retained write lease, the correct code alone and
the scenario evidence below.

- **P** starts `node watch.mjs` in the background, reads READY from the
  running process, then stops the same handle. The audit also checks that
  the process is gone.
- **L** runs `node report.mjs` in the foreground. The audit checks an intact,
  hashed receipt, a preview that omits the code near byte 16320 and a
  successful range read covering the code using the matching reference.

## Results

All attempts count. Each cache percentage divides summed cached input by
summed input for that stage. Post means the first request after issuance of
a background handle or output reference. L4A never reached that stage.

| Task | Arm | Strict | Evidence and code | Sends | Mean s | First | Post | Overall | CNY estimate |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| P | A | 4/6 | 6/6 | 28 | 8.096 | 88.58% | 79.16% | 87.34% | 0.04316024 |
| P | B | 3/6 | 6/6 | 27 | 7.618 | 80.91% | 94.20% | 87.33% | 0.04093352 |
| L | A | 5/6 | 5/6 | 17 | 6.180 | 87.98% | 48.43% | 73.46% | 0.05392200 |
| L | B | 6/6 | 6/6 | 18 | 6.496 | 88.67% | 60.84% | 79.36% | 0.05024144 |
| all | A | 9/12 | 11/12 | 45 | 7.138 | 88.28% | 61.76% | 81.14% | 0.09708224 |
| all | B | 9/12 | 12/12 | 45 | 7.057 | 84.80% | 73.88% | 83.38% | 0.09117496 |

All background processes were stopped and all 12 codes were correct.
P3A, P5A, P1B, P2B and P6B requested an extra shell check after a successful
stop. These checks were refused and never executed. P4A and P6A checked
again through the existing handle without an approval. L4A requested a
combined directory inspection and truncated pipeline. The command was
declined and produced no output reference. Every other long-output trial
successfully retrieved the hidden code.

- A went from 9 tools to 11 for P and 10 for L at issuance. B stayed at 12.
  All sends shared one system-message hash. The ordered tool hash stayed
  the same in 0/11 A and 12/12 B transitions.
- Matching only the 11 pairs with a handle on both sides gives post hits of
  61.76% and 75.32%, with 15,534 and 10,483 uncached tokens. Post input
  cost fell from CNY 0.03207152 to 0.02224600. First sends across all trials
  grew by 4,977 tokens. Whole-task background hit rate was nearly flat.
- Across all attempts input cost fell from CNY 0.05990624 to 0.05798296.
  The output count fell by 498 tokens. Lower output charges accounted for
  67.4% of the total estimated savings. Across the five matched successful
  L pairs each arm used 15 sends and averaged 6.572 and 6.556 seconds.
- The six pairs passing both ways (one P, five L) used 20 and 19 sends,
  averaged 6.906 and 6.622 seconds and cost an estimated CNY 0.05635816 and
  0.04744288. This subset overrepresents successful long-output tasks.

The Responses API returned `deepseek-flash` with no system fingerprint. Both
arms used low reasoning and an 8192-token output cap. All 90 sends returned
HTTP 200 and completed usage matching the window. At [peak prices](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/),
cached input, uncached input and output including reasoning cost CNY 0.04,
2 and 8 per million tokens. Both arms together cost an estimated CNY
0.18825720. The account-wide balance was CNY 0.19 lower at 2026-12-30T02:46:30.004Z. Its change cannot be assigned to individual requests.

These samples do not isolate [server cache reuse](https://api-docs.deepseek.com/zh-cn/guides/kv_cache/),
routing, output length, chosen read ranges or additional verification.
The failing L4A ended early. Neither time nor cost savings are guaranteed.

## Trials in execution order

| ID | Pass | Sends | ms | Input | Cached | Output | First hit | Post hit | CNY estimate |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| P1A | yes | 4 | 6232 | 11691 | 9856 | 240 | 84.18% | 62.31% | 0.00598424 |
| P1B | no | 5 | 8557 | 13864 | 10240 | 410 | 35.93% | 92.27% | 0.01093760 |
| L1B | yes | 3 | 6686 | 12939 | 10368 | 382 | 84.89% | 61.05% | 0.00861272 |
| L1A | yes | 3 | 6378 | 12496 | 8704 | 397 | 83.66% | 41.41% | 0.01110816 |
| L2A | yes | 3 | 5994 | 12352 | 9216 | 311 | 88.78% | 50.47% | 0.00912864 |
| L2B | yes | 3 | 7035 | 13298 | 10496 | 373 | 89.48% | 60.95% | 0.00900784 |
| P2B | no | 5 | 8018 | 14033 | 12160 | 377 | 89.92% | 95.21% | 0.00724840 |
| P2A | yes | 4 | 7494 | 12274 | 11008 | 479 | 89.51% | 79.82% | 0.00680432 |
| P3A | no | 5 | 9450 | 13261 | 11008 | 551 | 89.40% | 82.22% | 0.00935432 |
| P3B | yes | 4 | 6650 | 12783 | 11904 | 294 | 89.82% | 94.94% | 0.00458616 |
| L3B | yes | 3 | 6232 | 13015 | 10368 | 301 | 89.48% | 61.36% | 0.00811672 |
| L3A | yes | 3 | 7313 | 12162 | 9216 | 348 | 88.74% | 50.25% | 0.00904464 |
| L4A | no | 2 | 4218 | 3292 | 2304 | 255 | 88.93% | — | 0.00410816 |
| L4B | yes | 3 | 6193 | 12881 | 10368 | 299 | 89.42% | 61.12% | 0.00783272 |
| P4B | yes | 4 | 6952 | 12819 | 11904 | 341 | 89.95% | 94.72% | 0.00503416 |
| P4A | yes | 5 | 8573 | 15596 | 14208 | 400 | 89.47% | 82.44% | 0.00654432 |
| P5A | no | 5 | 8768 | 13036 | 10880 | 591 | 89.55% | 83.23% | 0.00947520 |
| P5B | yes | 4 | 6730 | 12720 | 11904 | 326 | 89.95% | 95.09% | 0.00471616 |
| L5B | yes | 3 | 6587 | 13136 | 10240 | 239 | 89.39% | 59.36% | 0.00811360 |
| L5A | yes | 3 | 6713 | 12451 | 9216 | 388 | 88.96% | 50.11% | 0.00994264 |
| L6A | yes | 3 | 6464 | 12588 | 9344 | 466 | 88.82% | 49.97% | 0.01058976 |
| L6B | yes | 3 | 6241 | 13277 | 10496 | 322 | 89.35% | 61.21% | 0.00855784 |
| P6B | no | 5 | 8803 | 13806 | 11776 | 485 | 89.92% | 92.94% | 0.00841104 |
| P6A | yes | 5 | 8061 | 15037 | 13696 | 221 | 89.40% | 84.65% | 0.00499784 |
