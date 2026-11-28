# cuca-model-state (cms)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #299 (umbrella, layer 1 of 8: the cuca model). Planned unattended on 2026-11-28 at
`feature/parity-queue` `92e7252b4`. This mission covers **step 1** (port the classes core lacks; the survey found none
for state, T1 checks it again) and **the state move**. Description, then class, are later missions this one files at
exit (D1).

## Objective

The state engine keeps its own copy of upstream's cuca model: a scope stack, by-name resolution, phantom parents,
a creation counter, a hide/remove fold and Entity-method helpers recomputed on its AST. `src/core/` already holds
the faithful ports. Move state onto them, so that:

- `src/diagrams/state/StateDiagram.ts` ports `statediagram/StateDiagram.java` (282 lines) whole, `extends CucaDiagram`,
  the way `ActivityDiagram.ts` and `ChenEerDiagram.ts` already do.
- The parser's actions (declare, resolve, open/close a composite, concurrent regions, pseudostates, transitions,
  hide/remove, entity attributes, notes, json) call that diagram, as upstream's commands do. The regex grammar in
  `state-commands*.ts` stays: porting the commands is umbrella #300.
- `StateDiagramAST`, which layout and render read, becomes a projection of the diagram built once after the three
  passes (D3). Each projected `State`/`Transition` carries its core `Entity`/`Link`, so the downstream helpers that
  recompute `Entity#isAutarkic`, `getEntityPosition`, `Link#getInv` and so on call the core method instead.
- No `src/diagrams/state` file is a pinned fork of `CucaDiagram`, `Entity`, `Link`, `Quark`, `HideOrShow`, `Plasma` or
  `EntityFactory` (19 forks in 14 files today).

Upstream root: `~/git/knowvah/plantuml/src/main/java/net/`. The layer: `atmp/CucaDiagram.java`,
`sourceforge/plantuml/abel/{Entity,Link,EntityFactory}.java`, `plasma/{Plasma,Quark}.java`,
`cucadiagram/HideOrShow.java`, `statediagram/StateDiagram.java`, `statediagram/command/*.java` (what each command asks
of the diagram).

## Starting state, measured 2026-11-28 on `92e7252b4`

| What | Today |
|---|---|
| Core layer | `src/core/cucadiagram/CucaDiagram{,Base,Base2}.ts`, `abel/{Entity,EntityBase,Link,LinkBase,LinkArg,EntityFactory}.ts`, `plasma/{Plasma,Quark,PEntry}.ts`, `cucadiagram/HideOrShow.ts` (3,915 lines). Used by activity-legacy (13 files), cheneer (7), gantt (1). |
| Upstream calls from state commands | `quarkInContext`, `getCurrentGroup`, `cleanId`, `getPragma`, `reallyCreateLeaf`, `hideOrShow`, `hideOrShow2`, `addLink`, `gotoGroup`, `endGroup`, `setLastEntity`, `setHideEmptyDescription` are all in core. `getStart`, `getEnd`, `getHistorical`, `getDeepHistory`, `concurrentState`, `checkConcurrentStateOk`, `ensureParentState` are `StateDiagram`'s own (T1). `getUniqueSequence2` is at `CucaDiagram.ts:168`. |
| State engine | 88 files, 20,190 lines. Parser: `parser.ts`, `state-parse-state.ts` (`ParseState`, scope stack), `state-parse-resolve.ts` (`quarkInContextSafe` copy), `state-parse-phantom.ts`, `state-link-add.ts`, `state-commands{,-declarations,-notes}.ts`, `state-json-commands.ts`, `state-directives.ts`, `state-check-final.ts`. |
| Forks of this layer (`tests/architecture/cuca-fork-pin.json`) | `CucaDiagram` 8 (`ast-notes`, `ast`, `state-directives`, `state-json-commands`, `state-notes`, `state-orphan-label`, `state-parse-resolve`, `state-parse-state`), `Entity` 6 (`ast`, `state-composite-classify`, `state-composite-description-block`, `state-composite-detect`, `state-entity-position`, `state-hidden`), `Link` 3 (`ast`, `state-composite-pass-edges`, `state-hidden`), `Quark` 1 (`state-parse-resolve`), `HideOrShow` 1 (`state-directives`). |
| State survey | 299 rows in `test-results/dot-cache/state`: 297 conformant, 2 diverged (`parity-state.json`). 334 `.puml` under `tests/fixtures/*state*`. |
| Member #274 | `hnh-state-host-in-hidden-composite` (`tests/fixtures/hidden-note-host/`): 8 diffs, ours `0 0 104 197`, jar `0 0 72 181`. Mechanism not traced. |
| `dist/*.d.ts` | names no state or cuca type. It must not move (stop condition 5). |

The every-engine baseline is the committed `tests/oracle/svg-conformance/parity-*.json` at the mission base.

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `cuca-model-state/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- **The AST snapshot (D4) after every task from T3 on:** 0 differences, or each one journaled with upstream
  `file:line` and a survey showing it moves toward the jar.
- A task that retires a fork regenerates `tests/architecture/cuca-fork-pin.json` with
  `npx tsx scripts/update-cuca-fork-pin.ts` **in the same commit**: the pin test fails on a stale entry too.
- New exports need `npm run catalog` (drift-gated). Run `npm run parity:dashboard` at every batch close.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.
- The complexity hook blocks a file over 500 lines or a function over 30 NLOC / CCN 10 / 5 params. `StateDiagram.java`
  is 282 lines and fits. `state-parse-state.ts` (504) and `state-parse-resolve.ts` (505) are already over: shrink them
  as you retire code, and never add to them.
- `npm run svg:survey` takes about 16 minutes at normal load. Run it in the background and wait on a marker in its log.
  At load above ~20 it times out whole worker blocks: rerun with `SVG_PARITY_TIMEOUT_MS=240000
  SVG_PARITY_CONCURRENCY=4` before you call a timeout a finding.

## Measurement commands

Type every command literally. Run producers **alone**, and never `cd` below the repo root.

- **AST snapshot:** `npx tsx plans/cuca-model-state/measurements/ast-snapshot.mts capture /tmp/cms-ast-base`
  (T2, once) and `npx tsx plans/cuca-model-state/measurements/ast-snapshot.mts compare /tmp/cms-ast-base` (every task
  from T3). If `/tmp/cms-ast-base` is gone, recapture it with a clean tree: `git checkout <T2 sha> -- src`, capture,
  then `git checkout HEAD -- src`. The script itself lives under `plans/`, so it survives the checkout.
- **Every engine, at batch close:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>` (a **git ref**). Exit 1 = a loss.
- **Authored rows:** `npx tsx plans/hidden-note-host/measurements/measure.mts tests/fixtures/hidden-note-host /tmp/cms.json`.
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar, and you cannot state its mechanism with
   upstream `file:line`.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D6. Amend `decisions.md` with the date, then halt. Example: the projection cannot
   reproduce an AST field from the diagram, a side table (D5) or a core method, and the field changes output.
5. Any `dist/*.d.ts` change, or a new dependency.
6. A fix needs a write outside this repository (`@knowvah/dot-engine`, `~/git/knowvah/plantuml`, `~/git/graphviz`).
7. A row would need a new `DIVERGENCES.md` entry or a signed row in `oracle/accepted-divergences.json`.

**These are not stops:**

- A file outside a task's write-set inside this repository. Change it and journal why.
- A core method (`src/core/`) that disagrees with upstream once state reaches it. Fix the core port to the Java,
  quote the line, and check activity-legacy and cheneer with the survey. Journal it.
- A unit test that reaches into a retired helper (`ensureState`, `makeScope`, `globalByName`, `markHidden`, …).
  Rewrite it against `StateDiagram` or `parseState`, asserting the same values, and journal each one.
- A row that moves **toward** the jar. Pin it, and journal which member issue it belongs to.
- A residual with a separable mechanism: file it under the driver's filing rules (`queue:held` + `parity` +
  `Blocked by #<umbrella>.` when an open umbrella owns its mechanism, else `queue:ready` + `parity`), with the
  measurement and `file:line`, and continue.
- A question only a maintainer can end: file a `needs-ruling` issue, leave those rows as they are, and continue.

## Push-forward (decide, journal, continue)

- Split a task further when the hook or the AST snapshot needs it; one commit per green step.
- Author extra `.puml` probes for a branch you touch (each with its oracle from `scripts/oracle-render.sh`); add them to
  `tests/fixtures/state/` so the snapshot and the survey cover them.
- Fix what a probe exposes when the fix is under ~20 lines, has a `file:line` origin and moves no conformant row.
- Rerun a timed-out vitest or survey at lower load before you call the timeout a finding.

## Blast radius

- **Data model / API:** none public. `StateDiagramAST` is internal; its `State`/`Transition` gain optional `entity`/`link`
  back-pointers. `dist/*.d.ts` must stay byte-identical (T0 snapshot, exit check).
- **Dependencies:** nothing new. Core files may change where state exposes a core bug (not-a-stop above).
- **Behaviour:** identical by construction (D4). The only intended move is member #274, if its mechanism is in this
  layer (T6).

| File | Action | Task |
|---|---|---|
| `src/diagrams/state/StateDiagram.ts`, `tests/unit/state/StateDiagram.test.ts` | Create | T1 |
| `plans/cuca-model-state/measurements/ast-snapshot.mts` | Create | T2 |
| `src/diagrams/state/{parser,state-parse-state,state-parse-resolve,state-parse-phantom,state-parse-helpers,state-commands-declarations,state-pseudokind}.ts`, `ast.ts`, `state-ast-from-diagram.ts` (new) | Modify / Create / Delete | T3a-T3c |
| `src/diagrams/state/{state-link-add,state-node-style,state-transitions,state-composite-pass-edges}.ts` | Modify | T4 |
| `src/diagrams/state/{state-directives,state-hidden,state-orphan-label}.ts`, `layout.ts` | Modify / Delete | T5 |
| #274's mechanism (unknown until traced) | Modify | T6 |
| `src/diagrams/state/{state-commands,state-commands-declarations}.ts`, `state-ast-from-diagram.ts` | Modify | T7a |
| `src/diagrams/state/state-json-commands.ts`, body lines (`CommandAddField`) | Modify | T7b |
| `src/diagrams/state/{ast-notes,state-notes,state-commands-notes,state-note-multiline}.ts` | Modify | T8 |
| `src/diagrams/state/{state-composite-classify,state-composite-detect,state-composite-description-block,state-entity-position,ast}.ts` | Modify | T9 |
| `src/diagrams/state/state-check-final.ts`, retired helpers, `tests/architecture/cuca-model-state.test.ts` | Delete / Create | T10 |
| `tests/unit/state/*.test.ts` that reach retired helpers | Modify | as found |
| `docs/catalog.md`, `docs/parity-report.md`, `parity-*.json`, `cuca-fork-pin.json` | Modify | every task / batch close |

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: StateDiagram, snapshot harness](batch-1/overview.md) | T1, T2 | [x] |
| [2: identity and hierarchy through the diagram](batch-2/overview.md) | T3a-T3c | [x] |
| [3: links, hide/remove, #274](batch-3/overview.md) | T4-T6 | [x] |
| [4: entity attributes, json, notes](batch-4/overview.md) | T7a, T7b, T8 | [x] |
| [5: downstream forks, retire the copies](batch-5/overview.md) | T9, T10 | [x] |
| [exit](batch-exit/overview.md) | T11 | [x] |
| [squash](batch-squash/overview.md) | T12 | [x] |

## Done when (step 1 and the state step of #299)

- [ ] `StateDiagram.ts` ports every method of `StateDiagram.java` with a `@see`, and the parser's actions reach the
      model only through it and core `CucaDiagram`/`Entity`/`Link`/`Quark`.
- [ ] `ParseState` holds no scope stack, by-name index or creation counter of its own; `state-parse-resolve.ts`,
      `state-parse-phantom.ts`, `state-hidden.ts`, `state-orphan-label.ts`, `state-check-final.ts` are gone or carry
      no copy of a core method.
- [ ] `cuca-fork-pin.json` lists no `src/diagrams/state` fork of `CucaDiagram`, `Entity`, `Link`, `Quark`,
      `HideOrShow`, `Plasma` or `EntityFactory`, and `tests/architecture/cuca-model-state.test.ts` keeps it that way.
- [ ] The AST snapshot shows 0 unexplained differences against T2's capture.
- [ ] #274 passes its done-when, or is traced to another umbrella's layer with the Java quoted (T6).
- [ ] 0 conformant losses in every engine, base survey against final survey; every DOT-parity gate stays EQUAL;
      `dist/*.d.ts` unchanged.
- [ ] The description and class step issues are filed and #299 carries the status comment (T11).
- [ ] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` pass.

The rest of #299's done-when (description and class on the core model; members #272, #273, #203, #277) belongs to the
next two steps (D1).

## Documents

- [decisions.md](decisions.md): D1 to D6, operational readiness, auto-confirmed decisions, pre-flight.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command in this brief (`node`, `npx tsx`,
`npx vitest`, `npm`, `python3`, `scripts/oracle-render.sh`, `git`, `gh`). It is deliberately not regenerated: the
SessionStart hook compares it with the live `.claude/settings.json`.

## Mission summary (2026-11-29)

**Tasks:** T0-T11 complete (T3a-T3c landed as one commit, journal 8; T7a/T7b/T8 ran before T5/T6, D6 amendment, journal 15). T12 squashes.

**Pre-squash commits** (tag `cuca-model-state/pre-squash`): `4507264b6` brief, `6c65852a1` batch 0, `c034a1723` T1, `da2ba5e7d` T2,
`d57b8f0d5` batch 1, `9c48ddb86` T3, `489b85701` batch 2, `d213fa3cf` T4, `3a69d3524` D6 amendment, `8b2923fe9` T7a,
`752923a37` T7b, `ac086771d` T8, `9c5e098cd` T5, `d56ae0af6` T6, `64f824f83` T5 gate fix, `c3ee3582a` batches 3+4,
`c16fd6c87` T9, `ba216fb1d` T10, then the exit commit.

**Gates (final, `ba216fb1d`):** `npm test` 2396 files / 51,760 tests passed; typecheck, lint, build, format:check clean;
survey 0 conformant lost in every engine against `92e7252b4`; `dist/*.d.ts` byte-identical; AST snapshot 0 over 645
inputs after every task.

**Outcome:** state builds its model through `StateDiagram extends CucaDiagram`; the AST is a projection with
`Entity`/`Link` back-pointers. State forks of this layer 19 -> 1 (`state-composite-description-block.ts`,
`Entity#getStateDescription`, waits on #302's `ClusterHeader`; commented there). Core fix: `isOrphanedTransitionLabel`.

**Flagged for review:** (1) the D6 order amendment (T5 after T8); (2) the one allowed fork in
`tests/architecture/cuca-model-state.test.ts`; (3) the transitional side tables kept until the svek umbrellas
(`stateOf` raw display/stereotype/colour/url strings, `transitionOf`, `noteOf`, `StateDiagram#getLinkScope`, D3/D5);
(4) the one gate fix (journal 23): authored fixtures need their own gate run per task.

**Follow-ups:** #310, #311 (steps 2-3); #274 blocked by #302; #302 comment on the description block; root-level `}` is
still ignored rather than the jar's "No inner state defined" (no fixture yet, journal 9).
