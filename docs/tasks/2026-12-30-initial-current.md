# Initial installation and current installation, paired window evaluation

2026-12-30 · One closed run, 72 pairs. The budget was for these 144 trials only.
The first installation uses window 30da5bd47af35ef39357aefeab555ef1f63adcd3 and Harness 0e6ba71ef4f6a8649a339f7719398321d64a450f.
The current window HEAD is 163447d258916459dcc7269bd92afe1607de983c and the Harness HEAD is unchanged,
with local changes in both products. File manifests cover core, UI and bridge distribution.

- Initial manifest 8a3689af88629e04e650ef83dde3056f125ab6d386c5ff39238a85bed566c0d0
- Current manifest 84f7f21ba137a71ea7b2e93d661834c8c00fc9024ac9cbd65ef8e1c3e9ca263b
- Frozen task plan eb7f673af43a3609f531b5efc52aa784ed4470df21239f75f5e2081ff2818dba
- Node v26.13.1, DeepSeek Responses deepseek-flash, low reasoning, output cap 8,192.
- Accounted for 585 actual sends. Global cap 1,848, CNY 8.00 guard, expected CNY 1.40–4.50.
  Published peak rates were 0.04, 2 and 8 CNY per million cached input,
  uncached input and output tokens. Reasoning is inside output. Charges below are usage estimates.
- Codex gpt-6.3-astra low via existing membership only, at most one ephemeral read-only
  turn per H. Member turns were 6 and 6, covering 83696 and 83730 input tokens
  (56064 and 56064 cached), 175 and 172 output (0 and 0 reasoning).
  No API equivalent is imputed. Measured duration includes the member turn.
- Before live calls, 24 simulated trials covered all scenarios and both arms.
  No live warm-ups, runner retries, replacements, or extra baseline calls.
  Three independent lanes, paired in sequence with three AB and three BA per scenario.
  Identical prompts and fixtures per pair. Each task used a separate store, session and workspace.
  Both versions used App.send and scripted approvals in the window backend.
  Time runs from first dispatch to final completion, including all turns and automatic approval.
- T used ten real user turns. Nine input batches each contain 52 irrelevant records,
  changes and corrections. Check five final values, continuity and no tools.
  X verifies a failing command, uses two data sources, checks three edited files,
  a successful retest and the exact final summary. H checks the explicit return path and values.
  The search and reading logs were padded equally on both builds before freeze to hide
  the same targets from the original longer preview. Random codes are generated on execution.
  Require the original command and exact range coverage. For Y and N accept the requested
  command or its one specified directory listing. Deny additional or unmatched approvals.
- The primary verdict uses the frozen checker and includes failures. Supplementary review
  checks end state and supporting evidence even after a correction or extra action. It does
  not replace the score. Examples include a correct file tree and final passing test after
  a missed reproduction, or full range coverage and exact codes after an initial cwd error.
  Separate matched-success counts below condition on both arms passing, which changes the mix.

| Group | A → B passed | Sends | Mean seconds | Pooled hit | Reasoning | Fixed CNY |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| All | 46/72 → 68/72 | 327 → 258 | 10.904 → 8.290 | 71.99% → 87.77% | 22781 → 9008 | 1.59825960 → 0.55133232 |
| Original nine | 31/54 → 53/54 | 223 → 166 | 9.548 → 6.492 | 65.89% → 89.73% | 18646 → 5629 | 1.21245840 → 0.27625624 |
| Three additional | 15/18 → 15/18 | 104 → 92 | 14.973 → 13.682 | 81.82% → 86.15% | 4135 → 3379 | 0.38580120 → 0.27507608 |
| Both passed | 44/44 → 44/44 | 176 → 167 | 9.670 → 9.147 | 73.84% → 87.12% | 7385 → 6206 | 0.80721512 → 0.38970096 |
| Allow once | 5/6 → 6/6 | 15 → 12 | 5.668 → 4.145 | 60.28% → 71.70% | 574 → 200 | 0.05014512 → 0.01106784 |
| Decline | 3/6 → 6/6 | 16 → 12 | 6.135 → 4.207 | 62.74% → 74.21% | 1132 → 299 | 0.05535024 → 0.01260608 |
| Reconcile records | 6/6 → 6/6 | 18 → 18 | 5.112 → 5.147 | 62.23% → 87.02% | 771 → 598 | 0.05516344 → 0.02534088 |
| Sync config and docs | 6/6 → 6/6 | 22 → 20 | 8.040 → 8.277 | 69.17% → 89.67% | 502 → 751 | 0.07973368 → 0.05057408 |
| Repair and verify | 2/6 → 6/6 | 27 → 24 | 9.575 → 7.650 | 76.13% → 92.31% | 361 → 109 | 0.07242432 → 0.03352416 |
| Stop a background job | 2/6 → 5/6 | 34 → 24 | 10.349 → 7.207 | 81.09% → 93.20% | 996 → 174 | 0.07384048 → 0.02552280 |
| Read known offset | 4/6 → 6/6 | 25 → 18 | 9.396 → 6.388 | 70.39% → 92.14% | 1927 → 508 | 0.09599016 → 0.02673664 |
| Search unknown offset | 2/6 → 6/6 | 34 → 18 | 15.952 → 7.162 | 57.62% → 89.58% | 5772 → 1016 | 0.39693056 → 0.03554640 |
| Read full section | 1/6 → 6/6 | 32 → 20 | 15.699 → 8.246 | 66.05% → 86.92% | 6611 → 1974 | 0.33288040 → 0.05533736 |
| Ten-turn recall | 6/6 → 6/6 | 60 → 60 | 23.636 → 23.836 | 84.71% → 86.22% | 2836 → 2640 | 0.23743320 → 0.21034672 |
| Rollout and verify | 3/6 → 3/6 | 32 → 20 | 10.974 → 7.175 | 77.65% → 87.26% | 778 → 412 | 0.10450696 → 0.04761216 |
| Member relay | 6/6 → 6/6 | 12 → 12 | 10.309 → 10.036 | 49.29% → 81.90% | 521 → 327 | 0.04386104 → 0.01711720 |

Final outcomes in the supplementary review were 66 and 68 of 72.
X had three strict successes per arm. In X2B, X3B and X6B, an added exit-status print
changed the requested verification command. The approval gate refused it and the task stopped.
The initial version delivered five correct end results compared with three now.
The lower mean cost and duration for X include early exits and cannot demonstrate improvement.
In P4B the model read the complete 13,590-byte span and then read it again in two parts.
The owner-side record contains the frozen plan, structured scores, per-request accounting,
offline audit and paired details. This is a small fixed workload, not a production estimate.

## Trial ledger

A is the first installation. B is the current installation. Each ID combines a group,
a round and an arm. Inputs and hit counts are raw DeepSeek tokens. Member use is above.
The limits are sends per task and seconds. T has a three-send cap per turn.

| ID | Order | Limits | Verdict or failed checks | Sends | ms | Input | Hit | Output | Reasoning | CNY |
| --- | --- | --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Y1A | AB | 10/150 | pass | 2 | 4484 | 6201 | 3072 | 99 | 27 | 0.00717288 |
| Y1B | AB | 10/150 | pass | 2 | 4378 | 1696 | 896 | 79 | 17 | 0.00226784 |
| Y2B | BA | 10/150 | pass | 2 | 3916 | 1696 | 1280 | 68 | 0 | 0.00142720 |
| Y2A | BA | 10/150 | pass | 2 | 3497 | 6161 | 3072 | 87 | 23 | 0.00699688 |
| Y3A | AB | 10/150 | pass | 2 | 4948 | 6150 | 3072 | 66 | 0 | 0.00680688 |
| Y3B | AB | 10/150 | pass | 2 | 4256 | 1696 | 1280 | 149 | 64 | 0.00207520 |
| Y4B | BA | 10/150 | pass | 2 | 4327 | 1696 | 1280 | 91 | 24 | 0.00161120 |
| Y4A | BA | 10/150 | pass | 3 | 5609 | 9655 | 6400 | 217 | 43 | 0.00850200 |
| Y5A | AB | 10/150 | pass | 2 | 3570 | 6186 | 3072 | 86 | 14 | 0.00703888 |
| Y5B | AB | 10/150 | pass | 2 | 3364 | 1696 | 1280 | 90 | 22 | 0.00160320 |
| Y6B | BA | 10/150 | pass | 2 | 4627 | 1696 | 1280 | 150 | 73 | 0.00208320 |
| Y6A | BA | 10/150 | decision,operation | 4 | 11901 | 13633 | 10240 | 804 | 467 | 0.01362760 |
| N1B | BA | 10/150 | pass | 2 | 4627 | 1696 | 1152 | 199 | 77 | 0.00272608 |
| N1A | BA | 10/150 | pass | 2 | 5083 | 6150 | 3072 | 227 | 130 | 0.00809488 |
| N2A | AB | 10/150 | pass | 2 | 4232 | 6128 | 3072 | 122 | 43 | 0.00721088 |
| N2B | AB | 10/150 | pass | 2 | 4279 | 1696 | 1280 | 142 | 56 | 0.00201920 |
| N3B | BA | 10/150 | pass | 2 | 4383 | 1696 | 1280 | 158 | 62 | 0.00214720 |
| N3A | BA | 10/150 | operation | 3 | 6407 | 9644 | 6400 | 339 | 197 | 0.00945600 |
| N4A | AB | 10/150 | decision | 2 | 6235 | 6243 | 3200 | 324 | 185 | 0.00880600 |
| N4B | AB | 10/150 | pass | 2 | 3870 | 1696 | 1280 | 135 | 36 | 0.00196320 |
| N5B | BA | 10/150 | pass | 2 | 3655 | 1696 | 1280 | 98 | 15 | 0.00166720 |
| N5A | BA | 10/150 | decision,operation | 5 | 10163 | 17077 | 13440 | 705 | 431 | 0.01345160 |
| N6A | AB | 10/150 | pass | 2 | 4688 | 6172 | 3072 | 251 | 146 | 0.00833088 |
| N6B | AB | 10/150 | pass | 2 | 4428 | 1696 | 1280 | 150 | 53 | 0.00208320 |
| R1A | AB | 12/150 | pass | 3 | 5051 | 8964 | 5504 | 257 | 113 | 0.00919616 |
| R1B | AB | 12/150 | pass | 3 | 4523 | 7856 | 6784 | 210 | 92 | 0.00409536 |
| R2B | BA | 12/150 | pass | 3 | 5597 | 8050 | 6912 | 304 | 132 | 0.00498448 |
| R2A | BA | 12/150 | pass | 3 | 5095 | 9061 | 5632 | 310 | 138 | 0.00956328 |
| R3A | AB | 12/150 | pass | 3 | 5576 | 9061 | 5632 | 342 | 170 | 0.00981928 |
| R3B | AB | 12/150 | pass | 3 | 5479 | 7853 | 6912 | 204 | 86 | 0.00379048 |
| R4B | BA | 12/150 | pass | 3 | 4776 | 7847 | 6912 | 232 | 114 | 0.00400248 |
| R4A | BA | 12/150 | pass | 3 | 4675 | 8878 | 5504 | 208 | 90 | 0.00863216 |
| R5A | AB | 12/150 | pass | 3 | 5432 | 8849 | 5504 | 280 | 162 | 0.00915016 |
| R5B | AB | 12/150 | pass | 3 | 4416 | 7841 | 6912 | 194 | 76 | 0.00368648 |
| R6B | BA | 12/150 | pass | 3 | 6093 | 8210 | 7040 | 270 | 98 | 0.00478160 |
| R6A | BA | 12/150 | pass | 3 | 4844 | 9078 | 5760 | 242 | 98 | 0.00880240 |
| W1B | BA | 12/150 | pass | 3 | 7116 | 12756 | 11264 | 558 | 100 | 0.00789856 |
| W1A | BA | 12/150 | pass | 4 | 8614 | 14457 | 10240 | 568 | 77 | 0.01338760 |
| W2A | AB | 12/150 | pass | 5 | 9931 | 19476 | 14848 | 698 | 145 | 0.01543392 |
| W2B | AB | 12/150 | pass | 3 | 6567 | 12737 | 11392 | 523 | 104 | 0.00732968 |
| W3B | BA | 12/150 | pass | 3 | 8335 | 13170 | 11776 | 837 | 259 | 0.00995504 |
| W3A | BA | 12/150 | pass | 3 | 7587 | 11080 | 7040 | 565 | 71 | 0.01288160 |
| W4A | AB | 12/150 | pass | 3 | 6981 | 10897 | 6912 | 584 | 96 | 0.01291848 |
| W4B | AB | 12/150 | pass | 3 | 6753 | 12804 | 11520 | 548 | 132 | 0.00741280 |
| W5B | BA | 12/150 | pass | 3 | 7048 | 12946 | 11520 | 546 | 85 | 0.00768080 |
| W5A | BA | 12/150 | pass | 4 | 7882 | 14466 | 10240 | 520 | 66 | 0.01302160 |
| W6A | AB | 12/150 | pass | 3 | 7247 | 10863 | 6912 | 489 | 47 | 0.01209048 |
| W6B | AB | 12/150 | pass | 5 | 13841 | 22523 | 20480 | 674 | 71 | 0.01029720 |
| C1A | AB | 12/150 | pass | 4 | 8432 | 14225 | 10496 | 363 | 46 | 0.01078184 |
| C1B | AB | 12/150 | pass | 4 | 7606 | 16643 | 15360 | 345 | 25 | 0.00594040 |
| C2B | BA | 12/150 | pass | 4 | 7358 | 16655 | 15488 | 283 | 31 | 0.00521752 |
| C2A | BA | 12/150 | pass | 4 | 10132 | 14133 | 10368 | 331 | 27 | 0.01059272 |
| C3A | AB | 12/150 | sequence | 5 | 10490 | 18416 | 14464 | 523 | 32 | 0.01266656 |
| C3B | AB | 12/150 | pass | 4 | 7281 | 16543 | 15232 | 306 | 7 | 0.00567928 |
| C4B | BA | 12/150 | pass | 4 | 8498 | 16587 | 15360 | 270 | 23 | 0.00522840 |
| C4A | BA | 12/150 | approval,sequence | 4 | 8530 | 14626 | 10624 | 488 | 130 | 0.01233296 |
| C5A | AB | 12/150 | sequence | 5 | 9945 | 18585 | 14592 | 536 | 65 | 0.01285768 |
| C5B | AB | 12/150 | pass | 4 | 7181 | 16593 | 15232 | 328 | 18 | 0.00595528 |
| C6B | BA | 12/150 | pass | 4 | 7976 | 16543 | 15232 | 284 | 5 | 0.00550328 |
| C6A | BA | 12/150 | sequence | 5 | 9924 | 18539 | 14464 | 558 | 61 | 0.01319256 |
| G1B | BA | 12/150 | pass | 4 | 7550 | 16009 | 14848 | 266 | 101 | 0.00504392 |
| G1A | BA | 12/150 | pass | 6 | 10564 | 22257 | 18176 | 473 | 165 | 0.01267304 |
| G2A | AB | 12/150 | single | 6 | 11367 | 21627 | 17792 | 520 | 144 | 0.01254168 |
| G2B | AB | 12/150 | pass | 4 | 6403 | 15708 | 14720 | 155 | 8 | 0.00380480 |
| G3B | BA | 12/150 | pass | 4 | 7574 | 15740 | 14720 | 169 | 20 | 0.00398080 |
| G3A | BA | 12/150 | approval,single | 7 | 11509 | 26058 | 22016 | 617 | 198 | 0.01390064 |
| G4A | AB | 12/150 | single | 5 | 8109 | 17442 | 13696 | 404 | 83 | 0.01127184 |
| G4B | AB | 12/150 | pass | 4 | 6772 | 15779 | 14720 | 193 | 25 | 0.00425080 |
| G5B | BA | 12/150 | pass | 4 | 6499 | 15769 | 14720 | 186 | 20 | 0.00417480 |
| G5A | BA | 12/150 | pass | 4 | 6776 | 13998 | 10368 | 424 | 208 | 0.01106672 |
| G6A | AB | 12/150 | approval,single | 6 | 13769 | 21588 | 17664 | 479 | 198 | 0.01238656 |
| G6B | AB | 12/150 | reply | 4 | 8447 | 15758 | 14592 | 169 | 0 | 0.00426768 |
| L1B | BA | 12/150 | pass | 3 | 5386 | 12056 | 11136 | 257 | 81 | 0.00434144 |
| L1A | BA | 12/150 | pass | 3 | 6582 | 13749 | 8320 | 294 | 115 | 0.01354280 |
| L2A | AB | 12/150 | approval,single,recorded,range,reply | 8 | 19367 | 31408 | 27008 | 1612 | 1073 | 0.02277632 |
| L2B | AB | 12/150 | pass | 3 | 6340 | 12127 | 11136 | 257 | 78 | 0.00448344 |
| L3B | BA | 12/150 | pass | 3 | 6797 | 11963 | 11008 | 283 | 122 | 0.00461432 |
| L3A | BA | 12/150 | pass | 3 | 7639 | 13436 | 8320 | 336 | 149 | 0.01325280 |
| L4A | AB | 12/150 | pass | 3 | 5986 | 13795 | 8320 | 358 | 171 | 0.01414680 |
| L4B | AB | 12/150 | pass | 3 | 6710 | 12097 | 11136 | 283 | 100 | 0.00463144 |
| L5B | BA | 12/150 | pass | 3 | 6176 | 12095 | 11136 | 223 | 26 | 0.00414744 |
| L5A | BA | 12/150 | single,recorded,range,reply | 5 | 9887 | 21971 | 15616 | 672 | 233 | 0.01871064 |
| L6A | AB | 12/150 | pass | 3 | 6917 | 13474 | 8320 | 365 | 186 | 0.01356080 |
| L6B | AB | 12/150 | pass | 3 | 6916 | 12174 | 11264 | 281 | 101 | 0.00451856 |
| S1A | AB | 12/150 | approval,single,recorded,range,reply | 11 | 33123 | 48833 | 43648 | 3631 | 3039 | 0.04116392 |
| S1B | AB | 12/150 | pass | 3 | 5980 | 12947 | 11648 | 306 | 128 | 0.00551192 |
| S2B | BA | 12/150 | pass | 3 | 6489 | 13124 | 11648 | 390 | 208 | 0.00653792 |
| S2A | BA | 12/150 | pass | 5 | 12935 | 127376 | 86400 | 1300 | 495 | 0.09580800 |
| S3A | AB | 12/150 | pass | 3 | 9862 | 49696 | 17792 | 929 | 426 | 0.07195168 |
| S3B | AB | 12/150 | pass | 3 | 7848 | 12948 | 11648 | 433 | 272 | 0.00652992 |
| S4B | BA | 12/150 | pass | 3 | 6558 | 12948 | 11648 | 310 | 147 | 0.00554592 |
| S4A | BA | 12/150 | single,recorded,range,reply | 4 | 9959 | 54794 | 21248 | 931 | 338 | 0.07538992 |
| S5A | AB | 12/150 | single,recorded,range,reply | 4 | 11165 | 62045 | 21376 | 1133 | 436 | 0.09125704 |
| S5B | AB | 12/150 | pass | 3 | 7197 | 12925 | 11520 | 303 | 122 | 0.00569480 |
| S6B | BA | 12/150 | pass | 3 | 8903 | 12986 | 11648 | 323 | 139 | 0.00572592 |
| S6A | BA | 12/150 | approval,single,recorded,range,reply | 7 | 18669 | 26700 | 22400 | 1483 | 1038 | 0.02136000 |
| P1B | BA | 12/150 | pass | 3 | 7339 | 13405 | 11776 | 482 | 291 | 0.00758504 |
| P1A | BA | 12/150 | single,recorded,range,reply | 6 | 11207 | 63266 | 41216 | 769 | 287 | 0.05190064 |
| P2A | AB | 12/150 | single,recorded,range,reply | 6 | 14547 | 61970 | 41472 | 910 | 427 | 0.04993488 |
| P2B | AB | 12/150 | pass | 3 | 7123 | 13416 | 11776 | 510 | 299 | 0.00783104 |
| P3B | BA | 12/150 | pass | 3 | 7919 | 13386 | 11776 | 528 | 354 | 0.00791504 |
| P3A | BA | 12/150 | single,recorded,range,reply | 6 | 13402 | 63861 | 41472 | 853 | 375 | 0.05326088 |
| P4A | AB | 12/150 | single,recorded,range,reply | 5 | 31907 | 64626 | 46976 | 5019 | 4603 | 0.07733104 |
| P4B | AB | 12/150 | pass | 5 | 11888 | 29203 | 24832 | 862 | 447 | 0.01663128 |
| P5B | BA | 12/150 | pass | 3 | 7792 | 13374 | 11776 | 591 | 413 | 0.00839504 |
| P5A | BA | 12/150 | pass | 4 | 10614 | 54083 | 33408 | 604 | 287 | 0.04751832 |
| P6A | AB | 12/150 | single,recorded,range,reply | 5 | 12519 | 59419 | 38016 | 1076 | 632 | 0.05293464 |
| P6B | AB | 12/150 | pass | 3 | 7418 | 13377 | 11648 | 382 | 170 | 0.00697992 |
| T1A | AB | 30/330 | pass | 10 | 23237 | 103844 | 87808 | 594 | 541 | 0.04033632 |
| T1B | AB | 30/330 | pass | 10 | 21245 | 99546 | 85376 | 369 | 316 | 0.03470704 |
| T2B | BA | 30/330 | pass | 10 | 23216 | 101173 | 87552 | 693 | 640 | 0.03628808 |
| T2A | BA | 30/330 | pass | 10 | 23556 | 103964 | 88192 | 489 | 436 | 0.03898368 |
| T3A | AB | 30/330 | pass | 10 | 23768 | 103666 | 87808 | 423 | 370 | 0.03861232 |
| T3B | AB | 30/330 | pass | 10 | 23716 | 99937 | 86144 | 409 | 356 | 0.03430376 |
| T4B | BA | 30/330 | pass | 10 | 24523 | 100403 | 86656 | 570 | 516 | 0.03552024 |
| T4A | BA | 30/330 | pass | 10 | 23820 | 104321 | 88448 | 580 | 529 | 0.03992392 |
| T5A | AB | 30/330 | pass | 10 | 22967 | 104832 | 88960 | 540 | 488 | 0.03962240 |
| T5B | AB | 30/330 | pass | 10 | 24500 | 101915 | 88064 | 654 | 602 | 0.03645656 |
| T6B | BA | 30/330 | pass | 10 | 25816 | 99164 | 85376 | 260 | 210 | 0.03307104 |
| T6A | BA | 30/330 | pass | 10 | 24467 | 104192 | 88064 | 522 | 472 | 0.03995456 |
| X1A | AB | 16/210 | pass | 5 | 10358 | 22400 | 17152 | 599 | 54 | 0.01597408 |
| X1B | AB | 16/210 | pass | 4 | 8168 | 20282 | 17792 | 609 | 103 | 0.01056368 |
| X2B | BA | 16/210 | state,approval,sequence,gate,answer | 2 | 4881 | 4842 | 3584 | 313 | 62 | 0.00516336 |
| X2A | BA | 16/210 | pass | 5 | 10509 | 22822 | 17408 | 625 | 70 | 0.01652432 |
| X3A | AB | 16/210 | approval,sequence | 6 | 12335 | 26692 | 20992 | 737 | 161 | 0.01813568 |
| X3B | AB | 16/210 | state,approval,sequence,gate,answer | 2 | 4364 | 4567 | 3712 | 270 | 28 | 0.00401848 |
| X4B | BA | 16/210 | pass | 5 | 10711 | 25950 | 23168 | 643 | 72 | 0.01163472 |
| X4A | BA | 16/210 | approval,sequence | 7 | 13233 | 33629 | 27520 | 1009 | 150 | 0.02139080 |
| X5A | AB | 16/210 | approval,sequence,answer | 5 | 10376 | 22056 | 16896 | 736 | 187 | 0.01688384 |
| X5B | AB | 16/210 | pass | 5 | 10070 | 26505 | 23936 | 655 | 111 | 0.01133544 |
| X6B | BA | 16/210 | state,approval,sequence,gate,answer | 2 | 4858 | 4842 | 3712 | 311 | 36 | 0.00489648 |
| X6A | BA | 16/210 | pass | 4 | 9033 | 17950 | 13056 | 661 | 156 | 0.01559824 |
| H1B | BA | 4/165 | pass | 2 | 9715 | 5501 | 4480 | 147 | 113 | 0.00339720 |
| H1A | BA | 4/165 | pass | 2 | 9841 | 6198 | 3072 | 194 | 163 | 0.00792688 |
| H2A | AB | 4/165 | pass | 2 | 10345 | 6138 | 3072 | 85 | 54 | 0.00693488 |
| H2B | AB | 4/165 | pass | 2 | 10311 | 5446 | 4480 | 62 | 31 | 0.00260720 |
| H3B | BA | 4/165 | pass | 2 | 10870 | 5459 | 4480 | 62 | 28 | 0.00263320 |
| H3A | BA | 4/165 | pass | 2 | 9808 | 6105 | 2944 | 76 | 42 | 0.00704776 |
| H4A | AB | 4/165 | pass | 2 | 9544 | 6128 | 3072 | 100 | 65 | 0.00703488 |
| H4B | AB | 4/165 | pass | 2 | 10441 | 5505 | 4480 | 126 | 94 | 0.00323720 |
| H5B | BA | 4/165 | pass | 2 | 9861 | 5458 | 4480 | 65 | 34 | 0.00265520 |
| H5A | BA | 4/165 | pass | 2 | 11703 | 6120 | 2944 | 85 | 54 | 0.00714976 |
| H6A | AB | 4/165 | pass | 2 | 10611 | 6186 | 3072 | 177 | 143 | 0.00776688 |
| H6B | AB | 4/165 | pass | 2 | 9017 | 5452 | 4480 | 58 | 27 | 0.00258720 |

## Verification and limitations

All 585 sends returned usage that matched the corresponding local stores and
window counts. Combined estimated CNY 2.14959192, observed account change
CNY 2.15 after settlement. Each window ran under the same temporary process
umask 077. All 12 member turns completed. In G6B, the process exited and the
value was right, but the model included a READY= prefix despite the format
instruction. The original failing verdict stands. No additional diagnostic
model sends were made beyond the requested six pairs per scenario.

Separately, catalog, type and lint checks passed. Under umask 077 the source
test run passed 3,100 of 3,136 tests. Three suites precreate mode 0640
fixtures, which the mask changes to 0600. Running those three files under
the normal umask 022 passed all 105 tests. A temporary copy with only the
test setup explicitly setting the intended 0640 after creation passed the
same 105 under 077. No product or checked-in test change was applied.
