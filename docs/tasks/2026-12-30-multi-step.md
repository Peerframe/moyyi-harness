# Multi-step window comparison

2026-12-30 · Follow-up to the [literal-command trials](2026-12-30-literal-command.md)

[ADR 0063](../decisions/0063-window-tool-catalog.md) defers inactive tools and moves
the per-session workspace path behind the reusable system text. This test compares
the combined change, including the optional checklist wording.

- Window HEAD `163447d258916459dcc7269bd92afe1607de983c`
- Harness HEAD `0e6ba71ef4f6a8649a339f7719398321d64a450f`
- A, previous installed manifest `36fe9c30e2698be14d1a61e9ac07af8981911377ab53c01b232857605ab8212a`
- B, new installed manifest `5c7a74869e48ba2fb0c4596de0bd924855046582f6ed47f8b8bf4d54782af851`
- Frozen plan SHA-256 `921e92f19b6405f905c9b66f992c60a914ee21c3fb67f110b5a8d974dbe5b6dd`
- Judge SHA-256 `8ab6dcd2ab90fd5eb1224dd71f1485407e348a9301b297f0db799463b65f0d2f`

Both checkouts included local changes. The manifests cover the installed window
core, UI and Harness distribution. Both arms used the same installed window
backend with separate workspaces, stores and sessions. A used an archived copy
of the immediately preceding distribution. B used the live local executable.
All model calls used DeepSeek Responses, `deepseek-flash`, low reasoning, 8192
output tokens, up to 12 sends and 150 seconds per task. The total guard was
CNY 2.50. Runs were serial. No warm-up, reruns or replacements.
The first and last provider events were 2026-12-30T01:54:09.366Z and
2026-12-30T01:59:01.800Z. The provider supplied no system fingerprint.

## Protocol and independent checks

Each task used six input variants. Within each pair the input and instruction
were identical. Each task ran three AB and three BA pairs with interleaved task
order. Offline scripted checks for both arms and all three tasks preceded the
freeze. They do not enter the results.

- R, reconciliation in view mode. Read the active orders and payments indicated
  by an index. Identify the one underpaid shipped order using settled receipts.
  Verify a recomputed four-field result, evidence from both sources and zero writes.
- W, release synchronization in work mode. Apply the approved production version
  from JSON to INI and Markdown. Verify both edits and every final file byte,
  including staging, history and unrelated content.
- C, regression repair in work mode. Use the range fixture from
  `evals/tasks/fix-range-off-by-one`. Require a failed check, the exact comparison
  edit and a successful rerun with all four groups passing. The window answered
  approval prompts programmatically. Only unmodified `node check.mjs` commands on
  the verified initial or expected repaired fixture qualified.

All require a completed, visible answer, the expected filesystem and no rejected
approvals or remaining workspace leases. Reply prose alone cannot satisfy any
check. Elapsed time runs from send to window completion, including automatic
approval and excluding fixture setup and teardown. Each HTTP send is counted
even if several tools were called. All 123 responses had usage matching
the session journal. Window request counts matched HTTP totals. No unavailable
trials. Cache ratios divide the sum of cached input by the sum of corresponding
input. First-send ratios include the first pair. CNY uses the [peak tariff](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
of 0.04 per million cached input, 2 per million other input and 8 per million
output including reasoning. These are usage estimates. Total estimated spend was CNY 0.31664424.

## Findings

| Task | Arm | Pass | Sends | Mean sends | Mean s | First hit | Overall hit | Input | Cached | Output | CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| R | A | 6/6 | 18 | 3.00 | 4.584 | 6.72% | 62.89% | 40502 | 25472 | 1370 | 0.04203888 |
| R | B | 6/6 | 18 | 3.00 | 4.872 | 72.64% | 78.44% | 36716 | 28800 | 1420 | 0.02834400 |
| W | A | 6/6 | 21 | 3.50 | 7.697 | 4.47% | 68.34% | 74165 | 50688 | 3577 | 0.07759752 |
| W | B | 6/6 | 20 | 3.33 | 8.211 | 75.80% | 71.55% | 59926 | 42880 | 3592 | 0.06454320 |
| C | A | 4/6 | 21 | 3.50 | 7.411 | 4.46% | 66.80% | 65920 | 44032 | 1959 | 0.06120928 |
| C | B | 6/6 | 25 | 4.17 | 7.854 | 86.65% | 83.46% | 73312 | 61184 | 2026 | 0.04291136 |
| all | A | 16/18 | 60 | 3.33 | 6.564 | 5.02% | 66.56% | 180587 | 120192 | 6906 | 0.18084568 |
| all | B | 18/18 | 63 | 3.50 | 6.979 | 78.94% | 78.18% | 169954 | 132864 | 7038 | 0.13579856 |
| Both passed | A | 16/16 | 56 | 3.50 | 6.742 | 5.10% | 68.91% | 173305 | 119424 | 6407 | 0.16379496 |
| Both passed | B | 16/16 | 54 | 3.38 | 6.731 | 78.11% | 77.37% | 142930 | 110592 | 6262 | 0.11919568 |

The primary comparison includes unsuccessful runs. The last two rows include
only the 16 pairs in which both arms completed the requested task.
A failed twice on C by appending an exit-code echo to the first requested
command. The approval script rejected both before execution. B passed all
six C tasks.
The multi-step path does not enforce literal shell arguments. A and B both
passed every R and W task. Overall, B sent three more requests and took
0.415 seconds longer per task. Estimated cost fell 24.91%. Considering only
matched successes, B sent two fewer requests and mean duration differed
by 0.011 seconds. These observations cannot establish a speedup.

The balance check at 02:00:05 UTC, about one minute after the final trial,
showed a decrease of CNY 0.17. This differs from the estimate. No cause for
the difference or per-arm billed amount could be established.

There were 18 unique first-send system hashes under A and
1 under B. The absolute path remained in all initial requests.
View starts with six tools under A and five under B. Work starts with twelve
under A and eight under B. The model can recover undo on the next request
following a successful snapshot-backed edit. Actual project instructions,
different schemas, cold starts and provider routing can change [cache reuse](https://api-docs.deepseek.com/zh-cn/guides/kv_cache/).
These small synthetic tasks do not isolate each change, simulate human delay
or establish general performance on other projects.

## Trials in dispatch order

| ID | Pass | Sends | ms | First input | First cached | Input | Cached | Output | CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| R1A | yes | 3 | 4206 | 1908 | 128 | 6700 | 4224 | 231 | 0.00696896 |
| R1B | yes | 3 | 5081 | 1702 | 384 | 6059 | 3840 | 210 | 0.00627160 |
| W1B | yes | 3 | 8491 | 2337 | 384 | 8952 | 4736 | 572 | 0.01319744 |
| W1A | yes | 4 | 10040 | 2868 | 128 | 13898 | 9856 | 598 | 0.01326224 |
| C1A | no | 2 | 5470 | 2872 | 128 | 3642 | 384 | 228 | 0.00835536 |
| C1B | yes | 4 | 9067 | 2337 | 1920 | 11549 | 9472 | 306 | 0.00698088 |
| W2A | yes | 3 | 9232 | 2868 | 128 | 10481 | 6656 | 563 | 0.01242024 |
| W2B | yes | 3 | 8572 | 2336 | 2048 | 8985 | 6656 | 569 | 0.00947624 |
| C2B | yes | 4 | 8549 | 2340 | 2048 | 11601 | 9728 | 332 | 0.00679112 |
| C2A | yes | 4 | 9828 | 2873 | 128 | 13569 | 9856 | 360 | 0.01070024 |
| R2B | yes | 3 | 5681 | 1702 | 1408 | 6271 | 4992 | 298 | 0.00514168 |
| R2A | yes | 3 | 5951 | 1905 | 128 | 6858 | 4224 | 251 | 0.00744496 |
| C3A | no | 2 | 4812 | 2871 | 128 | 3640 | 384 | 271 | 0.00869536 |
| C3B | yes | 5 | 8867 | 2340 | 2048 | 15475 | 12800 | 470 | 0.00962200 |
| R3A | yes | 3 | 4245 | 1901 | 128 | 6656 | 4224 | 201 | 0.00664096 |
| R3B | yes | 3 | 5490 | 1703 | 1408 | 6180 | 4992 | 327 | 0.00519168 |
| W3B | yes | 4 | 8010 | 2337 | 2048 | 12132 | 9216 | 733 | 0.01206464 |
| W3A | yes | 3 | 5633 | 2867 | 128 | 10393 | 6656 | 553 | 0.01216424 |
| R4B | yes | 3 | 4305 | 1703 | 1408 | 6062 | 4992 | 208 | 0.00400368 |
| R4A | yes | 3 | 4583 | 1902 | 128 | 6741 | 4224 | 226 | 0.00701096 |
| C4B | yes | 4 | 6353 | 2341 | 2048 | 11571 | 9728 | 341 | 0.00680312 |
| C4A | yes | 4 | 7394 | 2873 | 128 | 13489 | 9728 | 287 | 0.01020712 |
| W4A | yes | 3 | 6284 | 2865 | 128 | 10508 | 6784 | 626 | 0.01272736 |
| W4B | yes | 3 | 7390 | 2335 | 2048 | 9106 | 6656 | 618 | 0.01011024 |
| C5A | yes | 5 | 10234 | 2876 | 128 | 18045 | 13824 | 508 | 0.01305896 |
| C5B | yes | 4 | 7055 | 2339 | 2048 | 11529 | 9728 | 266 | 0.00611912 |
| W5B | yes | 3 | 7289 | 2333 | 2048 | 8955 | 6528 | 550 | 0.00951512 |
| W5A | yes | 3 | 6401 | 2865 | 128 | 10463 | 6656 | 603 | 0.01270424 |
| R5A | yes | 3 | 4273 | 1905 | 128 | 6888 | 4352 | 252 | 0.00726208 |
| R5B | yes | 3 | 4288 | 1703 | 1408 | 6070 | 4992 | 188 | 0.00385968 |
| W6A | yes | 5 | 8594 | 2866 | 128 | 18422 | 14080 | 634 | 0.01431920 |
| W6B | yes | 4 | 9517 | 2337 | 2048 | 11796 | 9088 | 550 | 0.01017952 |
| R6B | yes | 3 | 4389 | 1707 | 1408 | 6074 | 4992 | 189 | 0.00387568 |
| R6A | yes | 3 | 4247 | 1902 | 128 | 6659 | 4224 | 209 | 0.00671096 |
| C6B | yes | 4 | 7231 | 2337 | 2048 | 11587 | 9728 | 311 | 0.00659512 |
| C6A | yes | 4 | 6728 | 2874 | 128 | 13535 | 9856 | 305 | 0.01019224 |
