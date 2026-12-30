# Compact section results

2026-12-30 · [Previous trial](2026-12-30-prefix-section.md) · [Decision](../decisions/0067-compact-sections.md)

## Design

The reader selects a short literal lookup or a bounded section without
exposing a page count. Explicit lengths still request plain ranges. A completed
section can share repeated line prefixes and suffixes while listing every
value. Compression is applied after enforcing the original range, session,
hash and serialized size limits. No model request or cache warmup is added.

- Window HEAD `163447d258916459dcc7269bd92afe1607de983c`
- Harness HEAD `0e6ba71ef4f6a8649a339f7719398321d64a450f`
- Previous installed manifest `9a88c9e8a4647ae31e4aa94f505db5bc6b3b76fec426f9bf60c014a8306d3475`
- New installed manifest `29fa9a26c8240e06df861f7e680d1fc77d7b733117bfdae932303251d27b6910`
- Frozen plan `5fffd6227d0c9bce2be4ecd3f35d6607dcd6f47b56f2f9ee2c4da67194eea84d`
- Unchanged checker `7ec799283244bcb3eb3a2e076649676b1dc11af71df021f99d248522395b1c77`

The worktrees included prior changes. Manifests cover the installed window
core, UI and Harness dist. The previous manifest matched the baseline before
the update. Window files, system instruction and all 18 granted tool names
and their order were identical, with only the reader definition changing.
The prior live runs U1B–U6B and R1B–R6B supply the baseline. The new 12
runs used the same prompts, scripts, ordering and configuration, fresh
sessions, workspaces and random codes. This is a historical comparison.
The two runs are subject to routing, cache residency and timing differences.

## Controls and accounting

The installed window backend ran DeepSeek Responses, `deepseek-flash`, low
reasoning and 8192 maximum output tokens in work mode. Approve just one
exact foreground command. Each trial permits 12 sends and 150 seconds,
144 sends overall, CNY 0.04–0.12 expected with a CNY 0.35 cap. No live warmup,
baseline repeat or replacement. Time includes approval, from dispatch to
completion. Corrections within each task count. The checker verifies the
actual command, approval, state, coverage and full exact answer.

Before scoring, an independent decoder reconstructs any compact receipt
and compares it byte-for-byte with the saved blob. Offline verification
decodes it again in Python and matches the receipt hash to the outgoing
model input. Read B counts original UTF-8 bytes, including overreads.
Answer B counts the primary text field of every read result in the final
request including JSON and error text, excluding previews, reminders and
transport framing. The cache hit ratio pools cached tokens over input tokens
at each stage. The same [list prices](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
as the previous constant-rate column apply to both (CNY 0.04, 2 and 8 per
million cached input, uncached input and output, including reasoning).
Both batches ran at half those rates. Costs are usage estimates.

| Scenario | Pass | Sends | Mean s | Read B | Answer B | First hit | Read hit | Answer hit | Total hit | Off-peak CNY | Constant CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Search prior | 6/6 | 19 | 5.930 | 1,792 | 2,866 | 85.95% | 84.87% | 94.36% | 89.19% | 0.01930396 | 0.03860792 |
| Search current | 6/6 | 18 | 7.154 | 1,792 | 2,793 | 86.81% | 84.76% | 93.85% | 88.75% | 0.01918256 | 0.03836512 |
| Reading prior | 6/6 | 21 | 7.269 | 73,567 | 75,699 | 89.60% | 84.98% | 70.14% | 78.59% | 0.04146264 | 0.08292528 |
| Reading current | 6/6 | 20 | 8.256 | 67,184 | 31,168 | 90.48% | 85.18% | 88.37% | 85.40% | 0.03273556 | 0.06547112 |
| All prior | 12/12 | 40 | 6.599 | 75,359 | 78,565 | 87.79% | 84.92% | 79.43% | 83.02% | 0.06076660 | 0.12153320 |
| All current | 12/12 | 38 | 7.705 | 68,976 | 33,961 | 88.65% | 84.97% | 90.79% | 86.86% | 0.05191812 | 0.10383624 |

## Interpretation

All twelve answers passed and no read call failed (two previously).
Search took three sends per task. Four readings used a single range without
a length, totaling 45,145 bytes, and all four compact results reconstructed
exactly. T5B and T6B requested 8192 plain bytes without an end marker,
then supplied the marker for the remainder. They took four sends each.
All six ranges covered exactly the target with no overlap or overread.

The final reading requests carried 31,168 receipt bytes, down from 75,699.
Their uncached input fell from 13,732 to 4,193 tokens. Even restricting the
diagnostic to tasks 2, 3 and 4, where both versions used a single range,
answer hit rates were 62.66% and 87.34%. This post-run subset is not the
headline comparison. Highly repetitive lines make this workload favorable
for compaction, and generic prose may not compress.

Cost at constant rates fell 14.56% overall. Mean elapsed time increased
16.75%. The sum of send-to-usage intervals per task rose from 5.109 to
6.219 seconds, while time outside those intervals was 1.491 and 1.486
seconds. Reading answer reasoning increased from 583 to 1,370 tokens,
804 of them on T4B. Model computation, transport, scheduling and the cost
of interpreting the representation cannot be separated in a historical
comparison. Do not infer a general latency improvement.

## New trials in dispatch order

| Trial | Pass | Sends | ms | Reads ok / tried | Returned B | Covered / needed | Input | Cached | Output | Reasoning | Est. CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| L1B | yes | 3 | 8447 | 1/1 | 256 | 22 / 22 | 12768 | 10624 | 502 | 327 | 0.00436448 |
| T1B | yes | 3 | 6920 | 1/1 | 10001 | 10001 / 10001 | 13349 | 11776 | 504 | 244 | 0.00382452 |
| T2B | yes | 3 | 6519 | 1/1 | 12232 | 12232 / 12232 | 13201 | 11520 | 353 | 157 | 0.00332340 |
| L2B | yes | 3 | 7184 | 1/1 | 256 | 22 / 22 | 12640 | 11392 | 469 | 287 | 0.00335184 |
| L3B | yes | 3 | 6740 | 1/1 | 512 | 22 / 22 | 12587 | 11264 | 232 | 49 | 0.00247628 |
| T3B | yes | 3 | 7035 | 1/1 | 9322 | 9322 / 9322 | 13275 | 11648 | 475 | 266 | 0.00375996 |
| T4B | yes | 3 | 9812 | 1/1 | 13590 | 13590 / 13590 | 13363 | 11648 | 1219 | 1043 | 0.00682396 |
| L4B | yes | 3 | 7955 | 1/1 | 256 | 22 / 22 | 12683 | 11392 | 440 | 264 | 0.00327884 |
| L5B | yes | 3 | 6895 | 1/1 | 256 | 22 / 22 | 12634 | 11392 | 385 | 198 | 0.00300984 |
| T5B | yes | 4 | 9240 | 2/2 | 11456 | 11456 / 11456 | 22278 | 18304 | 883 | 576 | 0.00787208 |
| T6B | yes | 4 | 10012 | 2/2 | 10583 | 10583 / 10583 | 22111 | 18432 | 771 | 466 | 0.00713164 |
| L6B | yes | 3 | 5701 | 1/1 | 256 | 22 / 22 | 12552 | 11264 | 297 | 116 | 0.00270128 |
