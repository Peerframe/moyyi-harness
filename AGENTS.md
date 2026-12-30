# moyyi-harness contributor instructions

These apply to human contributors and coding agents. `CLAUDE.md` imports this file; edit this one.

## What this is

The self-owned core that moyyi used to run on, kept as a separate agent program for the moyyi
window. The core owns guarantees (recording, permission, approval, cancellation, recovery);
capabilities are plugins. Read the [README](README.md) first, then
[the architecture](docs/architecture.md) for layer boundaries. The old desktop and chat clients
are gone on purpose; do not bring them back.

It calls pay-per-use APIs. Never send a paid request, or read a credential, without the owner's
explicit agreement for that run.

## Repository layout

```
src/contracts/      plugin API, model/tool contracts, ports, client protocol
src/contracts/persisted/  on-disk format, versioned and locked by fixtures
src/core/           run loop, executor, approvals, budgets, cancellation, recovery
src/store/          SQLite, blob store, migrations
src/context/        model request rendering, section ordering, compaction
src/policy/         base permission policy
src/runtime/        plugin registry and wiring; providers/, files/, processes/, web/, documents/,
                    guidance/ hold the confined capabilities plugins reach through ports
src/daemon/         local daemon: private Unix socket server, client, event routing
src/cli/            terminal client
src/bridge/         moyyi-harness: one conversation for the moyyi window, JSON lines over stdio
src/plugins/<name>/ one capability per folder (providers, fs, shell, web, documents, skills ...)
evals/              task corpus, harness and offline conformance suites
docs/               architecture, ADRs (docs/decisions), recipes, usage
connect/            the change that adds this agent to the moyyi window
```

Nested rules: [src/plugins](src/plugins/AGENTS.md), [evals](evals/AGENTS.md).

## Commands

All commands need Node 26. None reads a credential or sends a paid request unless noted.

```sh
npm run check            # typecheck + lint + unit tests; required before handoff
npm run eval:<suite>     # offline conformance: core, files, documents, deepseek, shell,
                         # long-sessions, anthropic, kimi, web, instructions, runtime, skills, writes
npm run eval             # public task corpus with the null agent (offline)
npm run tool-catalog     # regenerate docs/tool-catalog.md after changing any tool text
npm run eval -- --agent moyyi --source live --allow-live ...   # PAID: real model, see evals/AGENTS.md
npm run verify:package   # packaged CLI/client acceptance (add --offline for no network)
npm run moyyi            # run the CLI from source
```

## Before changing code

- Find the one layer or plugin your change belongs to in the architecture; most changes touch
  only that folder and its tests.
- Recipes: [add a plugin](docs/recipes/add-a-plugin.md),
  [change the persisted format](docs/recipes/change-persisted-format.md),
  [add an eval task](docs/recipes/add-an-eval-task.md),
  [verify a result](docs/recipes/verify-a-result.md).

## Rules

- Layer rules are enforced by `tests/boundaries.ts`. If a check fails, change the import, not the
  rule. Changing a rule means changing `docs/architecture.md` and that file together.
- `src/contracts/persisted` is on users' disks. If its fixtures stop type-checking, follow the
  persisted-format recipe; never edit old fixtures to make them pass.
- `contracts` and `core` perform no I/O and import no packages. Add a port instead.
- New capabilities go in a plugin. Change the core only for a guarantee (recording, permission,
  approval, cancellation, recovery) or a new extension point, and record that in an ADR.
- New side effects need an `EffectProfile`, a policy decision, bounded inputs and outputs, and
  tests for denial, cancellation and interruption.
- Anything a model can see must be reconstructable from recorded requests.
- Behavior changes to prompts, tools or the loop need eval evidence, not only unit tests.
- Code taken from OpenBot, DeepSeek Harness or other projects is recorded in
  [docs/openbot-provenance.md](docs/openbot-provenance.md) or the relevant ADR, with its commit
  and license.
- The messages in `src/bridge/protocol.ts` are shared with the window's `core/harness.js`. Change
  both together, and test the window with `TEST_HARNESS=<dist/bridge/main.js> npm test` there.
  Raise `BRIDGE_PROTOCOL` when [ADR 0069](docs/decisions/0069-separate-release.md) says so.

## Before handing off

- Run `npm run check` and the evals the change affects. Report only commands you actually ran.
- Do not commit credentials, private transcripts or eval results containing personal data.
- English is used for code, comments and documentation; the README is Chinese for the owner.
- Do not equate implemented, installed, offline-tested and tried with a real model.
