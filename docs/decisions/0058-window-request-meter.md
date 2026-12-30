# ADR 0058 — Measure window requests at dispatch

2026-12-29 · Accepted

## Problem

A model stream can end locally before a network attempt. The prior window bridge
counted every assistant history entry as a request and replaced absent token reports
with zero. A second run after steering could also start with a fresh per-run limit.

## Decision

The window supplies a synchronous dispatch gate through trusted runtime services.
The core keeps its existing attempt limit within each run. The bridge's meter spans
the runs in one process and shares the allowance provided at startup.

- Check the allowance before invoking a provider. At the final boundary, recheck and
  claim one slot synchronously before calling the sender. Local encoding and credential
  errors use no dispatch slots. If the sender rejects, retain the slot. A response
  status alone cannot establish whether the provider charged for the request.
- The built-in HTTP boundary is the invocation of fetch after credential validation,
  including when a test substitutes fetch. An injected transport is observed at its
  function entry. For a custom model client or replay the observable unit is one
  stream call. The source field distinguishes these observations. The hook receives
  no model content, URLs, headers, or credential material.
- Each newly recorded assistant entry counts as one attempt, including internal
  summaries. Consume the terminal usage once, retain nullable per-counter subtotals
  and report partial and missing responses separately. Cache reads and writes are
  subsets of input. Reasoning is already included in output. A subtotal alone does
  not imply full coverage for an individual counter.
- Using the last slot is legal. The meter reports exhaustion only after refusing an
  additional dispatch. This gate is process-local. The window owns any cross-process
  authorization and crash handling. The meter cannot establish provider receipt or
  a monetary charge. It does not modify persisted history or provider wire formats.

## Sources and checks

The implementation and tests are local to moyyi. These upstream designs informed
the rules and regression cases. No upstream source or fixtures were copied.

- [Omega reserve and settle](https://github.com/future-agi/omega/blob/0bef63439d0e4a77eaac2fd48642a3305b6c5899/packages/core/src/spend-budget.ts#L912-L1028)
  and [race tests](https://github.com/future-agi/omega/blob/0bef63439d0e4a77eaac2fd48642a3305b6c5899/packages/core/src/spend-budget.test.ts#L576-L691)
  ([Apache-2.0](https://github.com/future-agi/omega/blob/0bef63439d0e4a77eaac2fd48642a3305b6c5899/LICENSE)).
  The window uses a single slot per dispatch and does not infer refunds from HTTP codes.
- [Pydantic AI missing-usage tests](https://github.com/pydantic/pydantic-ai/blob/e04ba03cf5f4a7350063d41c13ea47537f2173c1/tests/test_missing_usage.py#L637-L826)
  ([MIT](https://github.com/pydantic/pydantic-ai/blob/e04ba03cf5f4a7350063d41c13ea47537f2173c1/LICENSE)).
  The tests distinguish missing reports, partial totals and explicit zero.

Run `node_modules/.bin/vitest run src/bridge/meter.test.ts src/runtime/providers`
for the offline transport and aggregation checks.
