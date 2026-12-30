# Stable undo schema in the window

2026-12-30 · Follow-up to [multi-step tasks](2026-12-30-multi-step.md)

[ADR 0064](../decisions/0064-stable-undo.md) makes undo target validation independent
of schema visibility. One previously conditional definition stays in place for
ordinary work requests. The view grant excludes it.

- Window HEAD `163447d258916459dcc7269bd92afe1607de983c`
- Harness HEAD `0e6ba71ef4f6a8649a339f7719398321d64a450f`
- Previous installed manifest `5c7a74869e48ba2fb0c4596de0bd924855046582f6ed47f8b8bf4d54782af851`
- New installed manifest `c6a28feb50abf0e9f6b42e75a571eb4740e7247bfa85fad81abbaaa033f91e7e`
- Frozen repeat plan SHA-256 `3d9cbd46ccc281e0c701b06e2cb8bb82495a08f61a792435a33bfaba3c002c6d`
- Unchanged judge SHA-256 `8ab6dcd2ab90fd5eb1224dd71f1485407e348a9301b297f0db799463b65f0d2f`

The manifests include the installed Moyyi backend, UI and Harness distribution
with local changes. The only distribution deltas are the bridge catalog and
core execution and dispatch files and their generated declarations and maps.

## Frozen procedure

The baseline is the previous candidate's six release synchronizations (W)
and six regression repairs (C). Their sealed verdicts and usage were read
directly. This run paid only for the new build. Both builds passed the four
offline controls before the new run. No extra warm-up, retry or replacement.
The same files, prompts, order after filtering and checker were retained across
independent roots, sessions and stores.

Both sets used the installed window backend and DeepSeek Responses with
`deepseek-flash`, low reasoning, 8,192 maximum output tokens, 12 sends and
150 seconds per task. The new run allowed at most 144 sends and CNY 0.75.
The response model was `deepseek-flash` with no returned system fingerprint.
W requires matching approved production versions and byte preservation elsewhere.
C requires the exact edit between a failed and passing check. Window prompts
were answered by script. Only the literal test command at a verified initial
or repaired file state was approved. Timing covers send to window completion,
including programmatic approvals. Request counts are outbound HTTP sends.
All usage entries matched the session and counts matched the window.

## Results

| Task | Build | Pass | Sends | Mean s | First hit | All hit | CNY | Post hit | Post input CNY | Post total CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| W | old | 6/6 | 20 | 8.211 | 75.80% | 71.55% | 0.06454320 | 55.80% | 0.02078800 | 0.03091600 |
| W | new | 6/6 | 18 | 7.512 | 89.43% | 85.11% | 0.04558592 | 85.40% | 0.00733200 | 0.01757200 |
| C | old | 6/6 | 25 | 7.854 | 86.65% | 83.46% | 0.04291136 | 65.93% | 0.01387712 | 0.01579712 |
| C | new | 6/6 | 24 | 7.983 | 89.31% | 90.19% | 0.03132776 | 88.00% | 0.00528584 | 0.00733384 |
| all | old | 12/12 | 45 | 8.033 | 81.23% | 78.10% | 0.10745456 | 60.47% | 0.03466512 | 0.04671312 |
| all | new | 12/12 | 42 | 7.748 | 89.37% | 87.97% | 0.07691368 | 86.60% | 0.01261784 | 0.02490584 |

Post means the request immediately following the first request with a
successful edit or create, counted once per trial even for a batch of edits.
Rates use total cached input divided by total input in that slice. The
[DeepSeek peak tariff](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
was CNY 0.04/2/8 per million cached input, other input and output tokens.
Output includes reasoning. The new estimate was CNY 0.07691368.
The account balance decreased by CNY 0.08 at 2026-12-30T02:12:39.414Z relative to the start of the new run. The balance is account-wide and cannot establish per-request charges.

All 12 historical boundaries added undo. All 12 new boundaries preserved
the complete tool hash. The same nine-tool schema appeared on all 42 new
requests, matching the previous post-write schema. The model never invoked
undo in either sample. Early rejection and valid restoration with approval
were tested in offline processes. No live undo claim follows from these tasks.

- Post-write hits were 25,728/42,546 and 36,096/41,683. Each of 12 pairs
  improved. Uncached input in this slice fell from 16,818 to 5,587. The
  estimated input charge for the slice fell 63.60%. Post-write requests
  account for 71.40% of the reduction in estimated cost.
- First requests carried an extra 1,168 input tokens across 12 trials. The
  historical comparison cannot control prior [prefix reuse](https://api-docs.deepseek.com/zh-cn/guides/kv_cache/),
  backend routing, model decisions or host load. No causal attribution or
  guarantee of a speed improvement follows from these small samples.
- A descriptive check of the nine pairs with equal send counts (32 sends
  on either side) gave 61.92% and 86.88% post-write hits. Estimated cost
  for the nine pairs fell from CNY 0.07558840 to 0.05728320. Mean duration
  was 7.777 and 7.814 seconds. Main results include every sample.

## New trials in send order

| ID | Pass | Sends | ms | Input | Cached | Output | CNY | Post send | Post input | Post cached |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| W1 | yes | 3 | 7859 | 9145 | 7808 | 571 | 0.00755432 | 3 | 3735 | 3200 |
| C1 | yes | 4 | 8515 | 11799 | 10624 | 330 | 0.00541496 | 3 | 3199 | 2816 |
| W2 | yes | 3 | 6911 | 9167 | 7808 | 603 | 0.00785432 | 3 | 3749 | 3200 |
| C2 | yes | 4 | 8056 | 11761 | 10624 | 290 | 0.00501896 | 3 | 3195 | 2816 |
| C3 | yes | 4 | 7237 | 11741 | 10624 | 279 | 0.00489096 | 3 | 3185 | 2816 |
| W3 | yes | 3 | 6090 | 9156 | 7808 | 521 | 0.00717632 | 3 | 3740 | 3200 |
| C4 | yes | 4 | 6916 | 11793 | 10624 | 326 | 0.00537096 | 3 | 3212 | 2816 |
| W4 | yes | 3 | 6745 | 9171 | 7808 | 573 | 0.00762232 | 3 | 3757 | 3200 |
| C5 | yes | 4 | 7852 | 11791 | 10624 | 335 | 0.00543896 | 3 | 3208 | 2816 |
| W5 | yes | 3 | 8150 | 9321 | 7936 | 591 | 0.00781544 | 3 | 3831 | 3328 |
| W6 | yes | 3 | 9319 | 9084 | 7680 | 556 | 0.00756320 | 3 | 3670 | 3072 |
| C6 | yes | 4 | 9324 | 11792 | 10624 | 304 | 0.00519296 | 3 | 3202 | 2816 |
