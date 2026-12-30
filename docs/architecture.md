# Architecture

moyyi is a personal, general-purpose agent with a small, self-owned core. Everything that is a
capability rather than a guarantee is a plugin. This document owns
layer boundaries; [decisions](decisions/) own accepted choices.

## Core and plugins

The **core** owns the guarantees: what is recorded, what is allowed, what happens on cancel and
crash. These cannot be replaced or bypassed by a plugin.

The **plugins** own the capabilities: which models, which tools, which context. They extend the
core through five fixed points and can be added or removed without touching anything else.

```
cli / bridge ───────┐   (bridge: the moyyi window, ADR 0056)
             │   cli --connect ──► daemon (private Unix socket, ADR 0048)
             ▼                        │
          runtime ◄───────────────────┘ ─────────── plugin registry ◄──── src/plugins/<name>/
             │                                       provider-*, fs, shell,
   ┌─────────┼──────────┬──────────┐                 web, mcp, skills, memory …
   ▼         ▼          ▼          ▼
  core     store     context     policy
   └─────────┴──────────┴──────────┘
             ▼
         contracts ──► contracts/persisted   (the on-disk format, locked by fixtures)
```

### Core inventory

| Part | Path | Owns |
|---|---|---|
| Persisted format | `src/contracts/persisted` | Content parts, transcript tree, effect journal and its transition table, IDs. Versioned, locked by `fixtures/v<N>.ts` |
| Contracts | `src/contracts` | Model client contract and its conformance check, tool contract, ports, client protocol, plugin API |
| Core | `src/core` | Run loop, tool executor, approvals, budgets, cancellation and steering, error classification and retries, recovery |
| Store | `src/store` | SQLite, blob store, migrations, durability levels |
| Context | `src/context` | Rendering a model request, section ordering for prompt caching, compaction |
| Policy | `src/policy` | Base permission policy and approval modes |
| Runtime | `src/runtime` | Plugin registry, wiring, the client protocol, and the confined capabilities plugins use through ports (layout below) |
| Daemon | `src/daemon` | Local server for one runtime over a private Unix socket, its client and event routing ([ADR 0048](decisions/0048-local-daemon.md)); wire protocol in `src/contracts/wire.ts` |
| CLI | `src/cli` | Terminal client, in process or connected to the daemon |
| Bridge | `src/bridge` | `moyyi-harness serve`: one conversation for the moyyi window as JSON lines over stdio ([ADR 0056](decisions/0056-window-bridge.md)) |

The window may close tool use for a turn on an explicit approval refusal.
[ADR 0060](decisions/0060-explicit-decline.md) covers queued calls, user steering and
the answer-only response. [ADR 0061](decisions/0061-command-report.md) covers the
narrow success case where one command receipt answers the entire request.
[ADR 0062](decisions/0062-literal-command.md) limits the tools, command and workspace
presentation on that path before approval. Other clients keep the existing approval behavior by default.
[ADR 0063](decisions/0063-window-tool-catalog.md) keeps the workspace path out of the
shared system prefix for ordinary window requests.
[ADR 0064](decisions/0064-stable-undo.md) keeps the granted undo schema stable and checks
the session's successful write before preparing a requested snapshot restoration.
[ADR 0065](decisions/0065-stable-handles.md) retains the granted process and output
schemas and checks handles against the session before preparation.

[ADR 0066](decisions/0066-window-prefix-section.md) groups the DeepSeek window's
granted tools by expected change frequency and permits a second page to
complete a bounded section within the original result limit.
[ADR 0067](decisions/0067-compact-sections.md) selects that bounded mode with
an end marker and no explicit length. The output plugin can encode repeated
lines losslessly after the runtime verifies the original byte range.
[ADR 0068](decisions/0068-first-marker.md) keeps marker advice in the preview
and allows a verified consecutive number range within a group of repeated lines.

### Runtime layout

Runtime is one layer; its subfolders group the capabilities it owns so each concern has one place.
Imports between them stay inside the runtime layer and are not separate boundary rules.

| Folder | Owns |
|---|---|
| `src/runtime` (root) | `createRuntime` wiring, plugin registry, development reload, CLI host, history, session facts, argument validation, tool-result processing, local maintenance |
| `providers/` | DeepSeek, Kimi and Anthropic HTTP transports; model request recording and replay |
| `files/` | Confined workspace reads, navigation and controlled writes |
| `processes/` | Native process sandbox, Node toolchain discovery, confined command execution |
| `web/` | Granted fetch and search, DNS-over-HTTPS, search context and source selection |
| `documents/` | Sandboxed document parser worker, its dependency graph and fixtures |
| `guidance/` | Fixed-path instruction and Skill document reading for context sources |

### Plugin inventory

| Plugin | Extension points | Phase |
|---|---|---|
| `provider-scripted` | model provider | exists (tests and evals) |
| `provider-deepseek` (Responses subset; [ADR 0007](decisions/0007-first-model-provider.md)) | model provider | implemented; connection/continuation evidence and task-quality gaps are separate in the system overview |
| `default-instructions` (original working guidance) | context source | implemented; static |
| `project-instructions` (workspace root AGENTS.md; opt-in nested files from touched directories, [ADR 0052](decisions/0052-nested-instructions.md)) | context source | implemented; refreshed per request |
| `workspace-navigation` (opt-in bounded file paths) | context source | implemented; refreshed per request; real-model quality unverified |
| `fs` (read, list, search; create, edit, undo) | tools | read-only merged in batch 5; writes merged in phase 2 |
| `todo` | read-class planning tool | whole-list task updates in recorded calls; no second context copy |
| `tool-output` | read-only session output retrieval | typed format 2 references; runtime owns blobs and session confinement |
| `documents` (seven-format body text) | read-only tool; dedicated runtime parser port | implemented candidate; two fixed live document tasks passed once; broader quality unmeasured |
| `shell` | tools | merged in phase 3 |
| `provider-anthropic` | model provider | merged in phase 5; live acceptance pending |
| `provider-kimi` (Chat Completions; [ADR 0036](decisions/0036-kimi-chat-provider.md)) | model provider | opt-in K3.1 Pro; connection and task-quality evidence tracked separately |
| `web` (fetch, search) | tools; runtime capability and base policy | merged in phase 5 |
| `subagent` (`agent`, read-only child sessions; [ADR 0051](decisions/0051-read-only-subagents.md)) | tool; runtime `SubagentRunner` and `subagents` port | implemented; opt-in; offline-tested, not live-task-verified |
| `skills` (explicitly activated Agent Skills documents) | context source | implemented; refreshed per request |
| `mcp` (owner-configured stdio MCP servers; [ADR 0050](decisions/0050-mcp-client.md)) | tools; runtime transport, `mcp` port and `McpPolicy` | implemented; offline-tested, not live-task-verified |
| `memory` (Hermes Agent–inspired learning) | context source, event observer | later |

Runtime-level, not plugins: owner notification hooks (`RuntimeOptions.hooks`, observe-only external
commands; [ADR 0053](decisions/0053-notification-hooks.md)) and CLI prompt templates (`--commands`,
client-side text expansion).

Not plugins, because they are clients of the protocol: GUI, automation and scheduling.
Sub-agents are the `agent` tool: a read-only child session on a second core with only read-class
tools ([ADR 0051](decisions/0051-read-only-subagents.md)).

## Extension points

Defined in [plugin.ts](../src/contracts/plugin.ts):

| Point | A plugin can | A plugin cannot |
|---|---|---|
| Tool | Add a tool with its schema, effect profile, prepare, execute, reconcile | Skip validation, policy, approval or the journal; the executor runs those |
| Model provider | Add models and their profiles | Retry, loop or execute tools |
| Context source | Contribute sections, marked by stability and optional admission | Remove or reorder history, or hide unsettled effects |
| Policy rule | Return `ask` or `deny` | Return `allow`; a throwing rule denies |
| Event observer | Observe runtime events | Block or change a run; a throwing observer is recorded and ignored |

Loading is atomic. A plugin's registrations become visible only after its whole `setup`
succeeds; a failure removes everything it registered and runs its cleanups. Name conflicts fail
the later plugin. Each registration has one owner and disappears when the owner is unloaded.
Load failures are reported in `Runtime.plugins`, so clients never assume readiness. Batch 7 adds
explicit development loaders and the nonpersisted `plugin.reload`/`plugin.status` protocol. Runtime
admits reload only while idle, unloads first, then rebinds the core to current registrations while
retaining store/session/policy and unaffected provider clients. A failed replacement stays unloaded.
See [CLI usage](cli.md) and [ADR 0011](decisions/0011-interactive-cli-and-development-reload.md).
Development reload is incompatible with recording/replay and refreshes only explicit ESM entries.

### Trust

[ADR 0046](decisions/0046-recorded-tool-output.md) adds a trusted result-processing port and a
session-bound output reader. Core commits typed full-output references with results/effects;
runtime owns storage and retrieval. After storing a successful oversized text observation,
runtime caps the initial serialized preview at 2 KiB or the host limit, whichever is smaller.
This leaves inline results and range reads at their existing limits.
Context projects older previews only under pressure and never
mutates records. Format 2 is distinct from the unchanged SQL schema 3. Backup and rollback validate
both dimensions. [ADR 0047](decisions/0047-read-tool-deadlines.md) supplies cooperative read deadlines
through runtime ports and records advisory repeat-call text before returning results to the model.
Neither feature lets plugins intercept the loop, grant authority or raise existing output bounds.

[ADR 0027](decisions/0027-bounded-workspace-navigation.md) adds explicitly enabled, path-only
workspace navigation through the context-source port. Runtime authorizes directory listing and
ignore-file reads separately, including restrictive plugin rules in both phases. The bounded
result is refreshed, revocable and untrusted. Context may omit optional sections when capacity
is insufficient; required sections, history and tools retain the original budget and failure
behavior. Neither paths nor the context plugin grant authority. See [setup](instructions.md).

[ADR 0017](decisions/0017-working-and-project-instructions.md) adds original default working
guidance and root AGENTS.md context. Runtime supplies a fixed-path, read-only capability under
an explicit `beforeContextRead` policy decision and restrictive plugin rules; missing grants or
approval-required reads do not load text. It expires after collection and follows run cancellation
and policy revocation. The plugins import no I/O. Root instructions refresh before each model
request, have a 16 KiB complete-file limit and retain source/hash in the recorded request. There
is no automatic nested/parent/home discovery. See [usage and limits](instructions.md).

[ADR 0019](decisions/0019-explicit-skills-context.md) adds explicit host-selected skills through
the same context-source lifecycle. A trusted host chooses one library root and at most eight
activated names; runtime exposes only their fixed SKILL.md documents after read-policy checks.
The plugin validates bounded YAML and renders source/hash/text as guidance. No discovery,
references, scripts or permissions are imported. See [Skills setup](skills.md).

| Kind | Runs | Trusted | Example |
|---|---|---|---|
| Built-in plugin | In process | Yes; reviewed in this repository | `fs`, providers |
| Local code plugin | In process | Yes, like any installed package; installed explicitly by the user | a personal tool |
| MCP server | Out of process | No; its effect profile is assigned by the `mcp` plugin, never by the server | third-party integrations |
| Skill | Data only | No authority; it is text in the context | Agent Skills folders |

## Layer rules

Enforced by [tests/boundaries.ts](../tests/boundaries.ts):

- `contracts/persisted` imports nothing else, so an interface change elsewhere cannot silently
  change the stored format.
- `contracts`, `persisted` and `core` import no Node built-ins and no packages; the world is
  reached through ports.
- Each `src/plugins/<name>` is its own layer: it imports only contracts and its own files, never
  another plugin or the internals, and never `node:fs` or `node:child_process`.
- Only `runtime` and `evals` import plugins.
- The scanner covers static imports/re-exports, literal dynamic imports and `require` calls.
  Pure core layers reject computed module paths. This is a dependency check, not an execution
  sandbox: native isolation and runtime policy still enforce behavior.

## Data model

Three kinds of authoritative records, committed together in one SQLite transaction:

1. **Transcript**: immutable entries forming a tree through `parentId`. Compactions are entries;
   originals are never deleted. Each assistant message references the exact request the model
   saw, stored as one content-addressed blob per rendered message, so storage grows linearly.
2. **Effect journal**: one record per tool action, through the states in
   [effects.ts](../src/contracts/persisted/effects.ts).
3. **State tables**: session metadata, current run, heads.

Large payloads live in the blob store. Streaming deltas are not persisted; completed parts are,
and an interrupted assistant message is persisted with `stopReason: "interrupted"`.
Committed transcript, effect and state records use WAL + `synchronous=FULL` by default, under
[ADR 0002](decisions/0002-storage.md). Both store durability intent labels map to FULL in v1.

## Model client contract

One request per call. Every stream ends with exactly one terminal event (`completed` or
`error`). Provider, network and cancellation failures are `error` events, never exceptions; an
exception is a programming error. Every provider runs its recorded fixtures through
`checkModelStream`.

[ADR 0021](decisions/0021-request-budget-closeout.md) reserves the final permitted conversation
request for an answer without increasing the request quota. Core records a countdown notice for
each attempt and sets optional `ModelRequest.toolChoice: "none"` on the last one, retaining tool
definitions and history. Providers disable new calls and core independently refuses any violating
call before preparation/execution. An absent, truncated or tool-only final answer is not completed.

[ADR 0042](decisions/0042-direct-evidence-answer.md) adds an experimental, default-off
`evidenceAnswer` option for fresh self-contained sessions. Core can transition once to an answer
at a completed draft, last request or absolute one-third investigation deadline. New tool
admissions stop at that deadline; started effects settle under the original run signal. The old
stream and recorder must close within a one-second cleanup cap before final inference. Errors,
user cancellation and the original global deadline remain terminal. Context projects the original
user input and all paired observations without prior assistant interpretations. Context keeps
all sections/effects and refuses oversized inputs. Existing records preserve the original
history and the `moyyi-evidence-answer-v1` request. No extra budget, final tool execution,
steering, automatic retry, implicit compaction or factual-success judgement is introduced.
Budget notices extend the current user turn in context; they do not rewrite the system or old
prefixes. The exact request, including tool choice, is recorded without a persisted schema change.

[ADR 0034](decisions/0034-incomplete-response-outcomes.md) applies response completeness to
every attempt. Token truncation exhausts `model_output_tokens`, including the final request;
before the final request, an empty answer or unsupported terminal fails the run. Partial content
and usage remain recorded, and no automatic continuation is added. Other final-request outcomes
stay unchanged. The CLI distinguishes a partial answer from no answer and displays known final
output/reasoning counts without exposing reasoning content.
Protocol completion does not certify factual correctness or independently checked task success.

The DeepSeek adapter accepts a documented text/reasoning/function subset and delegates fixed-origin
HTTP and credentials to runtime. Context includes the persisted assistant stop reason in the
nonpersisted model port, so partial responses cannot masquerade as complete history. Complete turns preserve
actual visible reasoning when present. Profiles may omit an incomplete text tail in favor
of a notice as described in [ADR 0057](decisions/0057-incomplete-text-history.md). Validated commentary and
final-answer annotations retain their text in the plaintext profile; response terminals govern tools.
Optional model recording/replay lives in runtime; it captures canonical requests and common events,
not HTTP credentials. It requires a sequential stream and exact request/profile match, with no live
fallback. See [deepseek.md](deepseek.md) and [ADR 0010](decisions/0010-deepseek-transport-and-recording.md).

## Effect pipeline

```
parse args → schema validation → policy (prepare) → prepare (read-only)
  → journal: intended → policy (execute) → approval bound to digest when asked
  → journal: approved → recheck preconditions → journal: started (durable before effect)
  → execute → journal: succeeded | failed → tool_result
```

- Tool calls run only after the whole assistant message has completed.
- Approval binds to the `ActionDigest`. If preconditions changed after approval, the record returns
  to `awaiting_approval`.
- `prepare` reads state, so it needs read permission even for a preview.

## Recovery

- No exactly-once promise: file effects and database commits cannot share one transaction.
- At startup every non-terminal effect is reconciled. `started` becomes `unknown` unless the
  tool's `reconcile` finds evidence. Unknown effects are never replayed automatically.
- Every `tool_call` gets a `tool_result`; interrupted ones get `cancelled` or `unknown`, and the
  model is told to verify before retrying.
- Cancelling a run neither discards the session nor undoes completed effects. Undo is a separate
  user action backed by workspace snapshots.

## Concurrency

One writer process per data directory, enforced with an OS file lock. Accepted in
[ADR 0002](decisions/0002-storage.md): one active run per session and a write lease per
workspace. The merged store and core enforce these constraints. The runtime composes
`AgentCore` with the SQLite store, context, policy, validator and precondition ports; see
[core.md](core.md) for the executable core entry point and [files.md](files.md) for runtime-confined
read capabilities. The executor owns capability lifetime and permission checks; runtime performs
filesystem I/O. File tools cannot access Node filesystem APIs directly.

## Security decision

[ADR 0006](decisions/0006-security-boundaries.md) defines workspace permissions, separate
process containment and network authority, credential handling and local session privacy.
Application-level session encryption is not a first-release prerequisite. The
[threat model](threat-model.md) records assumptions and remaining validation.

## Out of scope for the first release

Browser automation, MCP, long-term memory, sub-agents, automation, GUI. Each has a place above.

## Controlled writes (merged phase 2)

The runtime supplies `ToolContext.writes` only to authorized workspace-write tools. Preparation
can inspect; apply is single-use and bound to the executor-approved payload after durable start.
SQLite schema 2 adds immutable touched-file snapshots, with blobs included in backups; persisted
transcript/effect v1 is unchanged. Undo is a new approved effect and refuses later file changes.
Recovery only inspects recorded pre/post-state and never replays a mutation. See
[ADR 0012](decisions/0012-controlled-workspace-writes.md) and [usage](writes.md).

[ADR 0035](decisions/0035-verified-write-observations.md) returns the existing verified post-write
observation through the same receipt only when independently read-authorized. Runtime supplies
actual bytes and rechecks disclosure after cleanup; fs fits bounded text into one JSON receipt.
No new I/O, core extension point or persisted schema is introduced. Denied reads withhold the
optional body without changing a successful write; content truth remains a separate task check.

## Sandboxed commands (merged phase 3)

[ADR 0013](decisions/0013-native-process-sandbox.md) records accepted D6: native OS sandbox by
default, Docker optional. `ToolContext.processes` adds a per-invocation process capability only
for process-effect tools. `shell` prepares an exact command/cwd/timeout; runtime executes only
that approved payload after the existing core's lease and durable-start barrier. A separate
host grant selects exact roots, with clean environment and mandatory native confinement.

Runtime owns Seatbelt/bubblewrap adaptation, bounded output, deadline and process-group cleanup.
Non-exited/uncertain results become unknown and stop the run; recovery never reruns commands.
macOS detached descendants and host-SIGKILL cleanup limits are explicit. Docker is a future
optional adapter, not an implicit dependency or fallback. See [usage and limits](shell.md).

## Long sessions and recovery

Phase 4 adds optional `ContextBuilder.planCompaction` and `session.compact` to the existing
ports/protocol. The context layer chooses a safe settled prefix and renders an ordinary bounded
model request; core runs it without tools under normal lifecycle limits. An immutable compaction
entry and its selected head are committed together with a sibling request/usage audit entry.
Only the selected path enters subsequent model context. The replaced span's replay is omitted;
untouched messages retain provenance, and unsettled effects stay independently visible.

Stable section/tool order preserves prefix reuse opportunities. Context reports expose the
conservative budget and represented entry IDs. No live cache-hit rate is inferred. Recovery's
run status, notice/result pairing and lease decision commit together, so a crash during recovery
can be retried. See [ADR 0014](decisions/0014-recovery-and-compaction.md) and
[usage](long-sessions.md); persisted v1 and layer import boundaries are unchanged.

## Anthropic and tool network authority (merged phase 5)

[ADR 0015](decisions/0015-anthropic-and-web.md) adds a second provider through the existing model
port. Anthropic-specific prefix/account replay bindings stay opaque to the core, in the existing
D2 envelope. Direct HTTP and credentials remain runtime responsibilities. No shared persisted
format or dependency changes are required.

`ToolContext.web` is a separate port for external tools. The executor supplies it only to external
invocations and withholds their local file capabilities. Runtime enforces exact-origin grants,
no-I/O preparation, frozen action/digest/run binding, durable-start ordering and single execution.
The default `WebPolicy` asks before network execution; installed policy rules can only restrict it.
Production HTTPS validates all A records then pins the connection, verifies TLS, refuses redirects
and bounds output/time. Search uses an explicitly configured SearXNG endpoint. Page content and
search links are untrusted data without authority. Unknown external effects are never replayed.
See [web usage and limits](web.md) and [Anthropic usage](anthropic.md).

## Local candidate packaging (merged phase 6)

[ADR 0016](decisions/0016-local-installable-candidate.md) keeps the existing layers and compiles
production ESM/declarations into a private npm tarball. `moyyi-harness/runtime` exports the composition
root and existing trusted-host configuration helpers; `moyyi-harness/contracts` exports commands, events
and plugin contracts. No internal wildcard entry or new network protocol is introduced. Installed
clients use the same send/subscribe/idle/close lifecycle as the CLI.

A complete package inventory, isolated tarball installation and actual CLI/PTY/client/type checks
are required in CI. The installed process has no source checkout or compiler dependency. This is
an unpublished development candidate with explicit platform and live-service gaps; see
[installation](installation.md) and [client protocol](client-protocol.md).

## Document reading

[ADR 0028](decisions/0028-bounded-document-reading.md) adds an execute-only read capability
for a fixed, native-sandboxed byte-to-text parser. The documents plugin validates arguments and
presents evidence; runtime owns the guarded complete snapshot, hash, parser process and cleanup.
The parser gets no workspace or network grant. Existing read policy and `--approve-reads` apply;
`documents:false` removes the tool. Persisted contracts, generic shell permissions and daily write
grants are unchanged. [Usage and coverage](documents.md) distinguish extracted positions, source
hash, output truncation and incomplete extraction.
