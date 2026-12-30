# ADR 0070: Stop a Linux command while its sandbox starts

- Date: 2026-12-30
- Status: implemented

## Context

The first CI run of this repository failed on Linux with "Unable to confirm background process
cleanup". It was not a slow machine. Stopping four commands right after they started failed in 19
of 20 local container runs, and in none when the stop came 500 ms later. The stopped commands were
still running, with their workspace access.

Bubblewrap's `--new-session` moves the command out of the process group that moyyi signals.
Stopping the launcher then depends on `--die-with-parent`, which the sandbox arms at the end of its
own setup. A launcher that ends earlier leaves the command running. Earlier versions reported such
a background command as stopped; the check added with the stop receipt made the gap visible.

## Decision

Foreground and background commands start through one helper, `spawnSandboxGroup`. On Linux it reads
the PID of the namespace init from `--info-fd`, which the launcher writes before it lets the
sandbox continue. A stop signals the original group as before and then kills that init, so the
kernel ends everything in the namespace. The init's start time is checked before each signal.

A command counts as gone only when its group and its namespace init have both ended. macOS keeps
one process group and is unchanged.

[ADR 0031](0031-confined-command-verification.md) already did this for the document parser. The
parser keeps its own version, because it also holds back input until the sandbox is ready.

## Tradeoffs

- The identity check narrows a PID-reuse race; it is not a pidfd.
- Where nothing reaps orphaned processes, such as a container without an init, a stop during start
  can still be reported as unconfirmed.

## Evidence

Two tests stop commands at different moments of the sandbox start and then check that a file they
write to no longer grows. They fail on the previous code on Linux. They ran in a Debian container
with bubblewrap 0.12.0 and Node 26; CI covers Ubuntu 24.04 with bubblewrap 0.9.0.
