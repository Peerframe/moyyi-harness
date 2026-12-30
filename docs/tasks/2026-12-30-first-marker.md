# Marker use on the first read and compact counters

2026-12-30 · [Previous trial](2026-12-30-compact-sections.md) · [Decision](../decisions/0068-first-marker.md)

## Design

A bounded preview advises setting a requested terminator on the first
read. No argument rewrite or inferred marker is used. For complete sections
the plugin can encode a group with zero-padded first and last values when
every number is present at a fixed width. Explicit lengths, limits and
session boundaries are unchanged.

- Window HEAD `163447d258916459dcc7269bd92afe1607de983c`
- Harness HEAD `0e6ba71ef4f6a8649a339f7719398321d64a450f`
- Previous installed manifest `29fa9a26c8240e06df861f7e680d1fc77d7b733117bfdae932303251d27b6910`
- New installed manifest `84f7f21ba137a71ea7b2e93d661834c8c00fc9024ac9cbd65ef8e1c3e9ca263b`
- Frozen plan `cefc7f84ec78131dcd205b6bb041365036ffd466012f78654c66910e72773505`
- Unchanged checker `7ec799283244bcb3eb3a2e076649676b1dc11af71df021f99d248522395b1c77`

The worktrees included prior changes. Manifests cover the installed window
core, UI and Harness dist. The previous manifest matched the baseline before
the update. Window files, system instruction and all 18 granted tool definitions
and their order were identical on the wire.
The prior live runs L1B–L6B and T1B–T6B supply the baseline. The new 12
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
Both batches ran at half those rates. Costs are usage estimates. Reasoning
is a subset of reported output. The first marker count uses the arguments
of the first read, regardless of what subsequent calls did.

| Scenario | Pass | Sends | Mean s | Read B | Answer B | First hit | Read hit | Answer hit | Total hit | Off-peak CNY | Constant CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Search prior | 6/6 | 18 | 7.154 | 1,792 | 2,793 | 86.81% | 84.76% | 93.85% | 88.75% | 0.01918256 | 0.03836512 |
| Search current | 6/6 | 19 | 7.087 | 1,536 | 2,700 | 91.47% | 86.44% | 93.72% | 90.77% | 0.01686632 | 0.03373264 |
| Reading prior | 6/6 | 20 | 8.256 | 67,184 | 31,168 | 90.48% | 85.18% | 88.37% | 85.40% | 0.03273556 | 0.06547112 |
| Reading current | 6/6 | 18 | 7.066 | 67,184 | 9,374 | 90.41% | 85.05% | 90.30% | 88.57% | 0.02213820 | 0.04427640 |
| All prior | 12/12 | 38 | 7.705 | 68,976 | 33,961 | 88.65% | 84.97% | 90.79% | 86.86% | 0.05191812 | 0.10383624 |
| All current | 12/12 | 37 | 7.077 | 68,720 | 12,074 | 90.94% | 85.74% | 91.96% | 89.68% | 0.03900452 | 0.07800904 |

## Calls and reasoning

| Scenario | First read with marker | Tasks over three sends (extra sends) | Reasoning | Answer reasoning |
| --- | ---: | ---: | ---: | ---: |
| Search prior | n/a | 0 (0) | 1241 | 478 |
| Search current | n/a | 1 (1) | 777 | 199 |
| Reading prior | 4/6 | 2 (2) | 2752 | 1370 |
| Reading current | 6/6 | 0 (0) | 1705 | 691 |

## Interpretation

All tasks passed. All six readings used the exact terminator on the first
read, up from four. Each used one range with no overlap or overread. Each
receipt contained verified counters and reconstructed to the full original
bytes. The six targets still totaled 67,184 bytes. Final-request read
receipts fell from 31,168 to 9,374 bytes. In the first four paired tasks
that were single reads on both builds, they fell from 8,259 to 6,249 bytes.
The savings depend on the structure of the source text.

Reading sends fell from 20 to 18. The two previously split readings averaged
9.626 s before and 7.726 s now. Mean time across all six fell 14.42% and
fixed-rate cost fell 32.37%. Search added one send. F1B found the requested
record, then searched for another match from the end of the first receipt,
receiving zero more bytes. No tool arguments failed. This confirms one
extra lookup, with no evidence about the model's intent.

Total reading reasoning fell from 2,752 to 1,705 tokens. The answer-only
sum fell from 1,370 to 691. The old fourth reading alone used 804 reasoning
tokens for its answer, compared with 112 now. Answer reasoning medians
were 106 and 124 tokens. Excluding that same pair as a sensitivity check
leaves 566 versus 579 answer reasoning tokens. Total reasoning in the
remaining five readings was 1,709 versus 1,493 and mean time was 7.945 s
versus 7.088 s. The headline includes all trials. This batch supports
fewer calls and less data in reading, but cannot establish a repeatable
reduction in the reasoning required to interpret the final receipt.

All twelve tasks combined used 3,993 versus 2,482 reasoning tokens and
38 versus 37 sends. No change to model effort, tool definitions, prompts,
checker or price basis was made.

## New trials in dispatch order

| Trial | Pass | Sends | ms | Reads ok / tried | Returned B | Covered / needed | Input | Cached | Output | Reasoning | Est. CNY |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| F1B | yes | 4 | 8745 | 2/2 | 256 | 22 / 22 | 17641 | 16256 | 492 | 200 | 0.00367812 |
| M1B | yes | 3 | 7367 | 1/1 | 10001 | 10001 / 10001 | 12974 | 11520 | 347 | 150 | 0.00307240 |
| M2B | yes | 3 | 5946 | 1/1 | 12232 | 12232 / 12232 | 13046 | 11520 | 317 | 140 | 0.00302440 |
| F2B | yes | 3 | 6941 | 1/1 | 256 | 22 / 22 | 12592 | 11392 | 303 | 132 | 0.00263984 |
| F3B | yes | 3 | 6086 | 1/1 | 256 | 22 / 22 | 12611 | 11392 | 288 | 91 | 0.00259884 |
| M3B | yes | 3 | 6673 | 1/1 | 9322 | 9322 / 9322 | 13020 | 11520 | 482 | 285 | 0.00365840 |
| M4B | yes | 3 | 6958 | 1/1 | 13590 | 13590 / 13590 | 13002 | 11520 | 411 | 212 | 0.00335640 |
| F4B | yes | 3 | 6508 | 1/1 | 256 | 22 / 22 | 12624 | 11392 | 311 | 130 | 0.00270384 |
| F5B | yes | 3 | 7555 | 1/1 | 256 | 22 / 22 | 12587 | 11392 | 275 | 90 | 0.00252284 |
| M5B | yes | 3 | 7406 | 1/1 | 11456 | 11456 / 11456 | 13205 | 11648 | 610 | 412 | 0.00422996 |
| M6B | yes | 3 | 8046 | 1/1 | 10583 | 10583 / 10583 | 13520 | 12032 | 767 | 506 | 0.00479664 |
| F6B | yes | 3 | 6688 | 1/1 | 256 | 22 / 22 | 12603 | 11392 | 321 | 134 | 0.00272284 |
