# ADR 0056: Window bridge

- Date: 2026-12-29
- Status: implemented and merged into the moyyi window on 2026-12-29. Versioned by
  [ADR 0069](0069-separate-release.md).

## Context

moyyi became a light window that starts agent programs already on the computer and speaks to them
over stdio. The old clients of this core (desktop app, chat views) were abandoned. The core itself
is still useful as a third agent, but it calls pay-per-use model APIs.

## Decision

`src/bridge` adds one binary, `moyyi-harness`. `serve` runs one conversation: JSON lines in,
JSON lines out, defined in `src/bridge/protocol.ts`. The bridge is a client of the public runtime
like the CLI, and changes no core guarantee.

- Every write and command is asked. The window answers, on its own or after showing the owner.
  `view` receives no write or command grant.
- Each conversation has its own store, because a store has one writer and the window runs several
  conversations at once.
- Requests per turn are capped (30 unless the host file sets `limits.maxModelRequests`). Time is
  not a useful cap because waiting for an answer counts as run time.
- `status` reports whether the owner's host file loads. It never reads a credential.

## Tradeoffs

No sessions are shared with the CLI. Images are not supported. A host file that contains code is
trusted, as with the CLI.
