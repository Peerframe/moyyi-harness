# Literal lookup and bounded sections

2026-12-30 · [Previous range hints](2026-12-30-range-lookup.md) · [Tool contract](../../src/plugins/tool-output/README.md)

## What changed

The existing read tool can start at a literal and stop at the end of a literal.
The two optional fields stay in the same tool schema for an entire session.
The runtime validates the session reference, size, UTF-8 and hash before looking
in the saved bytes. It keeps the existing page cap, preserves an uninterrupted
terminator across pages and uses binary search for the escaped JSON budget.
The authorization guard also runs before returning an empty search result.
No new access, storage, system instruction or extra model request was introduced.

## Frozen comparison

- Window HEAD `163447d258916459dcc7269bd92afe1607de983c`
- Harness HEAD `0e6ba71ef4f6a8649a339f7719398321d64a450f`
- A, installed before the change, matching the previous range trial `8832421776abd7b243894e416d9a80d9b4e7596333e6d577674eb62912c16513`
- B, first batch `6856d5c4ec58b80a8467b4adc798514683aba564134ddf1ef264fd89ae1344fe`
- C, installed after the first comparison `0b57ace99cb446bcb487e0c2c066192c9c0a3e4867fd7f60e3d9c9db7145389b`
- Supplemental plan SHA-256 `62801cb9f7d6b5529a0dc2dd28ad777c20e741f7b0be6f0ebfbb17c5add342b0`
- Trial plan SHA-256 `49de0fb8428df7842f58dcb02409cf4789d7b7ddf54c656ed6743c67996a23ab`
- Checker SHA-256 `7ec799283244bcb3eb3a2e076649676b1dc11af71df021f99d248522395b1c77`

Both working trees included pre-existing changes. The hashes cover the installed
window core, UI and Harness dist. Both arms used the same installed window backend
with a fresh workspace, private session and scripted approval per run. Only one
exact foreground command was allowed. No GUI automation. Time includes approval
from dispatch through completion, excluding setup and the subsequent audit.

Each scenario used six pairs. Three pairs ran A first and three B first.
Within a pair both prompts and scripts were identical, with new random values
per run. S placed a single audit label at six different positions, giving the
model no byte offset. P supplied the actual starting byte and a literal end marker.
Each section exceeded one page. Both arms could choose the tools, ranges and
number of calls. No hidden tool rewrites. Roles and budgets were identical.

DeepSeek Responses, `deepseek-flash`, low reasoning, 8192 output tokens, work
permission, at most 12 sends and 150 seconds per task. 288 sends overall,
estimated CNY 0.23–0.65 with a CNY 1.00 ceiling. No live warmup, retry or
replacement. [Peak rates](https://api-docs.deepseek.com/zh-cn/quick_start/pricing/)
per million tokens in CNY were 0.04 cached, 2 uncached and 8 output including
reasoning. Costs are usage estimates. Requests count sends, including calls
issuing several tool invocations. Cache ratios pool input tokens.

The checker required an intact receipt matching its handle, omitted random
codes, normal exit, clean completion, no workspace changes or retained leases,
one approval and one exact command. The retrieved bytes had to match the
receipt and cover the entire record (S) or section including both markers (P),
with all codes returned in order. Count all returned text bytes, including
overlaps and out-of-range content, excluding preview and JSON envelope.

## Results

| Arm | Pass | Sends | Mean s | Reads ok / tried | Bytes | First | Issue first read | Final answer | Overall | Est. CNY |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| SA | 6/6 | 18 | 8.1020 | 21/26 | 171487 | 89.18% | 80.54% | 38.15% | 55.34% | 0.13527416 |
| SB | 6/6 | 18 | 5.9850 | 6/6 | 1536 | 78.98% | 82.79% | 93.20% | 85.71% | 0.03761552 |
| PA | 6/6 | 24 | 9.1133 | 14/14 | 108541 | 84.27% | 82.47% | 71.51% | 73.64% | 0.10287312 |
| PB | 5/6 | 24 | 8.0660 | 14/14 | 104389 | 86.54% | 83.97% | 72.31% | 74.48% | 0.09911544 |
| allA | 12/12 | 42 | 8.6077 | 35/40 | 280028 | 86.71% | 81.52% | 52.57% | 65.28% | 0.23814728 |
| allB | 11/12 | 42 | 7.0255 | 20/20 | 105925 | 82.78% | 83.38% | 79.23% | 78.29% | 0.13673096 |

All 84 sends returned HTTP 200. Search B used find once per task, reading
256 bytes each time. A attempted 26 reads including five beyond the end,
often in parallel. The first send on S1B hit 35.09%, with 87.76% pooled
on the next five first sends. The provider's cache state is unknown.
Both section groups covered all 67,184 required bytes. Only P2B used
through, accounting for all 4,152 bytes saved. P4B read exactly the
same ranges as P4A and returned one incorrect digit in the third code.

This small paired sample covers synthetic logs with a unique exact label and
a known start with a literal end. It cannot establish general performance on
ambiguous matches, unstructured prose or missing markers. Cache routing,
generation and network timing vary. Reuse percentages alone do not measure
the cost of finding evidence.

## Follow-up, reported separately

One baseline diagnostic (D4A) used the original fourth section. Six additional
runs (C1B–C6B) used the installed build C with the original section scripts
and prompts. The first batch was already complete. Its verdicts, including
the failed P4B reply, were retained. The supplemental budget covered 84
sends maximum, CNY 0.09–0.16 estimated, CNY 0.45 ceiling. The checker,
per-task limits and provider settings were identical.

Build C only appends a separate continuation hint to unbounded pages of at
least 4096 bytes that have more data and enough remaining serialized budget.
The schema and system prefix did not change between B and C. Small search
results never met this threshold in the original six B trials. Search was
not rerun on C.

| Group | Pass | Sends | Mean s | Reads ok / tried | Bytes | First | Issue first read | Final answer | Overall | Est. CNY |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| PC | 6/6 | 24 | 9.2127 | 12/12 | 67184 | 90.82% | 82.54% | 86.87% | 80.04% | 0.07836792 |
| PD | 1/1 | 4 | 7.7920 | 2/2 | 16384 | 88.58% | 82.86% | 73.84% | 74.82% | 0.01484680 |

All 28 follow-up requests returned HTTP 200. The model field was
deepseek-flash on all 112 requests, with no system fingerprint supplied.
On C each of the six first pages was unbounded and each second page
specified the exact closing text. All returned sections ended at their
first terminator with zero extra or repeated bytes. Relative to A,
payload fell 38.10%, estimated cost fell 23.82%, and mean time increased
1.09%. Relative to B, cost fell 20.93% and mean time increased 14.22%.
An offline replay of all six actual search reads compared the B and C
schemas, returned parts and recorded SHA-256 digests. They were identical.
The additional baseline diagnostic passed. It used a fresh random code,
so the single transcription error in B cannot be causally attributed
to a particular change. The original estimate was CNY 0.37487824 and
the follow-up cost was CNY 0.09321472 including the diagnostic.

## Per-run data

| Trial | Order | Pass | Sends | ms | Reads ok / tried | Returned B | Covered / needed | Input | Cached | Output | Reasoning | Est. CNY |
| --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| S1A | AB | yes | 3 | 7282 | 4/5 | 32659 | 22 / 22 | 18062 | 9344 | 841 | 241 | 0.02453776 |
| S1B | AB | yes | 3 | 5357 | 1/1 | 256 | 22 / 22 | 10447 | 7680 | 315 | 120 | 0.00836120 |
| P1B | BA | yes | 4 | 7335 | 2/2 | 16384 | 10001 / 10001 | 19925 | 14976 | 490 | 182 | 0.01441704 |
| P1A | BA | yes | 4 | 8002 | 2/2 | 16384 | 10001 / 10001 | 19775 | 14848 | 672 | 367 | 0.01582392 |
| P2A | AB | yes | 4 | 9755 | 2/2 | 16384 | 12232 / 12232 | 19818 | 14848 | 712 | 407 | 0.01622992 |
| P2B | AB | yes | 4 | 7867 | 2/2 | 12232 | 12232 / 12232 | 19307 | 15360 | 595 | 250 | 0.01326840 |
| S2B | BA | yes | 3 | 6663 | 1/1 | 256 | 22 / 22 | 10473 | 9216 | 425 | 227 | 0.00628264 |
| S2A | BA | yes | 3 | 7310 | 1/1 | 8192 | 22 / 22 | 11948 | 8960 | 648 | 459 | 0.01151840 |
| S3A | AB | yes | 3 | 10060 | 4/5 | 32659 | 22 / 22 | 18103 | 9600 | 903 | 311 | 0.02461400 |
| S3B | AB | yes | 3 | 6295 | 1/1 | 256 | 22 / 22 | 10504 | 9216 | 359 | 178 | 0.00581664 |
| P3B | BA | yes | 4 | 7202 | 2/2 | 16384 | 9322 / 9322 | 20091 | 15104 | 546 | 235 | 0.01494616 |
| P3A | BA | yes | 4 | 10175 | 2/2 | 16384 | 9322 / 9322 | 19799 | 14848 | 653 | 351 | 0.01571992 |
| P4A | AB | yes | 4 | 10902 | 4/4 | 26621 | 13590 / 13590 | 22849 | 15488 | 1195 | 700 | 0.02490152 |
| P4B | AB | no | 4 | 10201 | 4/4 | 26621 | 13590 / 13590 | 22869 | 15488 | 1289 | 778 | 0.02569352 |
| S4B | BA | yes | 3 | 5799 | 1/1 | 256 | 22 / 22 | 10376 | 9216 | 278 | 97 | 0.00491264 |
| S4A | BA | yes | 3 | 7733 | 4/5 | 32659 | 22 / 22 | 18172 | 9600 | 913 | 283 | 0.02483200 |
| S5A | AB | yes | 3 | 8472 | 4/5 | 32659 | 22 / 22 | 18110 | 9600 | 961 | 374 | 0.02509200 |
| S5B | AB | yes | 3 | 5900 | 1/1 | 256 | 22 / 22 | 10491 | 9216 | 355 | 154 | 0.00575864 |
| P5B | BA | yes | 4 | 7676 | 2/2 | 16384 | 11456 / 11456 | 20113 | 15104 | 649 | 334 | 0.01581416 |
| P5A | BA | yes | 4 | 7906 | 2/2 | 16384 | 11456 / 11456 | 19777 | 14848 | 566 | 259 | 0.01497992 |
| P6A | AB | yes | 4 | 7940 | 2/2 | 16384 | 10583 / 10583 | 19832 | 14848 | 582 | 270 | 0.01521792 |
| P6B | AB | yes | 4 | 8115 | 2/2 | 16384 | 10583 / 10583 | 20066 | 15104 | 556 | 255 | 0.01497616 |
| S6B | BA | yes | 3 | 5896 | 1/1 | 256 | 22 / 22 | 10583 | 9344 | 454 | 273 | 0.00648376 |
| S6A | BA | yes | 3 | 7755 | 4/5 | 32659 | 22 / 22 | 18076 | 9600 | 918 | 331 | 0.02468000 |
| D4A | supplement | yes | 4 | 7792 | 2/2 | 16384 | 13590 / 13590 | 19673 | 14720 | 544 | 241 | 0.01484680 |
| C1B | supplement | yes | 4 | 8044 | 2/2 | 10001 | 10001 / 10001 | 18912 | 15360 | 634 | 304 | 0.01279040 |
| C2B | supplement | yes | 4 | 7832 | 2/2 | 12232 | 12232 / 12232 | 19146 | 15104 | 438 | 114 | 0.01219216 |
| C3B | supplement | yes | 4 | 10630 | 2/2 | 9322 | 9322 / 9322 | 18716 | 15232 | 630 | 304 | 0.01261728 |
| C4B | supplement | yes | 4 | 8318 | 2/2 | 13590 | 13590 / 13590 | 19440 | 15104 | 604 | 299 | 0.01410816 |
| C5B | supplement | yes | 4 | 10335 | 2/2 | 11456 | 11456 / 11456 | 19470 | 15616 | 773 | 451 | 0.01451664 |
| C6B | supplement | yes | 4 | 10117 | 2/2 | 10583 | 10583 / 10583 | 18823 | 15232 | 544 | 207 | 0.01214328 |
