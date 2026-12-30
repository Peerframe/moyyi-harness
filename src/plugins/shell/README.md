# shell

Registers one process-effect tool through `ToolContext.processes`. It takes `command`, an
optional workspace-relative `cwd` (default `.`), and `timeoutMs` (default 30 seconds, at most
120 seconds). The runtime supplies the OS sandbox, explicit root grant and clean environment.
It never accepts a model-selected shell executable, environment, network grant or backend.

## Model experience

The `shell_stop` receipt can include `stoppedGroup: true` after the runtime
observes process exit, closed streams and the disappearance of the session's
process group. A status poll during shutdown can already say `stopped` and
does not carry that confirmation. When the handle matches and the stop
returned all remaining bytes without a gap, the receipt also includes `next`.

> Stop verified: the process exited, streams closed and the process group is gone. Do not poll, run shell checks or stop it again to confirm. If no separate work remains, answer now from the recorded results.

The extra fields cost roughly 50 tokens once in the tool result and leave
the shared prefix unchanged. Both are omitted if they would push the receipt
over its byte limit. Unread or dropped output suppresses the final-answer
hint. The model retains tools for separate work and explicit verification.

The static `command` field guidance in the [tool catalog](../../../docs/tool-catalog.md)
asks for verbatim execution when the user wants only a command run. A completed foreground
exit code and output (including empty output) suffice to report execution. Separate requested
outcomes still need evidence. This costs about 40 tokens per request and changes the shared
schema prefix once. The tool result JSON, cancellation advice and background handles are
unchanged. No output is hidden and no command is rewritten.

The static `cwd` field description asks the model to omit the workspace root and use relative
directories elsewhere. It adds about 20 tokens to the shared tool prefix, changing the cache
key once without embedding a host path. If a model repeats the exact host-provided workspace
root, the plugin sends `.` for validation, approval and execution. Other absolute paths and
parent components still fail runtime validation. The original call remains in the transcript.

Runtime uses `createShellPlugin` to describe its captured process configuration in the tool
definition: configured/unconfigured command access, workspace mode, platform interpreter and a
bounded list of host-selected executable names. Only safe basenames are presented, never host
paths or inherited environment. The description does not discover other tools, grant permission
or promise that a command will launch. Runtime checks the actual capability, approval and current
preconditions on every invocation. The same captured grants supply guidance and execution.
An unconfigured host is described as unavailable; additional toolchain selection does not imply
Python, packages or a general developer installation.

The host must opt in using `workspaceProcesses`; file-write grants do not enable commands.
The executor owns validation, exact approval, lease, durable journal and capability lifetime.
A cancelled foreground command with verified signal termination, closed streams and group
cleanup reports failure with an instruction to inspect partial changes. Without this evidence
its outcome stays unknown. No command runs during preparation. Execution receives no replacement command arguments.

Normal zero/nonzero exit becomes succeeded/failed, which describes process exit, not task
correctness. Cancellation, timeout, revocation, output exhaustion or uncertain cleanup throws
into the executor's unknown-effect path; no retry or rollback is attempted. Restart reconciliation
cannot infer command outcomes. Commands may partially modify files, without phase 2 snapshots.
See [shell usage](../../../docs/shell.md) and [ADR 0013](../../../docs/decisions/0013-native-process-sandbox.md).
