# ADR 0069: Separate release and interface version

- Date: 2026-12-30
- Status: accepted by the owner; released from `Peerframe/moyyi-harness` through GitHub Releases

## Context

This program and the moyyi window live in separate folders but shared a package name, had no
usable version, and assumed that both sides always changed together. The owner wants to manage
them separately and later offer Harness as an optional download inside the window. A window may
then meet an older or newer Harness.

## Decision

- The package is `moyyi-harness`, starting at `0.1.0`. The `moyyi` terminal command, the
  `~/.moyyi` and `~/.moyyi-harness` folders and all persisted formats keep their names.
- `private: true` stays. It blocks an accidental `npm publish`; a release is a verified tarball.
  This replaces the fixed `0.0.0` of [ADR 0016](0016-local-installable-candidate.md).
- `moyyi-harness status` reports `protocol`, the version of the line protocol in
  `src/bridge/protocol.ts`, starting at 1. It is present whether or not a model is configured,
  and reading it needs no credential or network. A Harness that reports none predates this.
- Outbound requests take their product name and version from `package.json`.

## Changing the protocol

- Keep the version for an optional field that the other side may ignore without harm.
- Raise it when a side that does not know the change would behave wrongly. A limit on paid
  requests is an example: an old Harness would accept the message and ignore the limit.
- Release a Harness that accepts the old and the new version first, then the window.

## Tradeoffs

The window does not check `protocol` yet; that belongs with the download. Until then the two are
still updated together. The package version says which build is installed and the protocol version
says what it can talk to, so they change independently.
