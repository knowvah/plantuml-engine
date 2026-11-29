# cuca-model-description (cmde)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #310 (umbrella #299, step 2 of 3: the description engine on the core cuca model). Planned
unattended on 2026-11-28 at `feature/parity-queue` `11e168849`. Worked example: `plans/cuca-model-state/` (cms, step 1
and the state move), whose journal rows 8-31 record what went wrong there. Read its journal once before T4a.

## Objective

The description engine (component, use case, deployment, archimate, C4 through the stdlib) keeps its own copy of
upstream's cuca model: `ParseState` holds a container stack, two by-name indexes (`nodesById`,
`qualifiedNodesById`), a parent-array index, a creation counter, `lastEntityId`; `namespace-groups.ts` resolves names;
`namespace-pack.ts` packs groups; `element-grammar.ts` folds hide/remove at layout time. `src/core/` already holds the
faithful ports. Move description onto them, so that:

- `src/diagrams/description/DescriptionDiagram.ts` ports `descdiagram/DescriptionDiagram.java` (100 lines) whole,
  `extends AbstractEntityDiagram`, a new core port of `classdiagram/AbstractEntityDiagram.java` (D2), built once per
  page by a factory (D7).
- The parser's actions (element create in every form, packages, `}`, `together`, links and `getDummy`, notes, json,
  map, domain, archimate, hide/show/remove/restore, `set separator`, `newpage`) call that diagram, as upstream's
  commands do. The regex grammar in `command-table*.ts`/`*-grammar.ts` stays: porting the commands is umbrella #300.
- `DescriptionDiagramAST`, which layout, ELK and render read, becomes a projection of the diagram (D4). Each
  projected `DescriptiveNode` carries its core `Entity`, each `DescriptiveLink` its core `Link`, and the layout-time
  fold (`effectiveHiddenIds`, `effectiveRemovedIds`) is replaced by `Entity#isHidden`/`CucaDiagram#isRemoved` answers.
- No `src/diagrams/description` file is a pinned fork of `CucaDiagram`, `Entity`, `Link`, `Quark`, `HideOrShow`,
  `Plasma` or `EntityFactory` (9 in 8 files today).
- Members #272 (a hidden entity writes no `entity X` comment) and #273 (`hide @unlinked` hides nothing) pass.

Upstream root: `~/git/knowvah/plantuml/src/main/java/net/`. The layer: `atmp/CucaDiagram.java`,
`sourceforge/plantuml/abel/{Entity,Link,EntityFactory}.java`, `plasma/{Plasma,Quark}.java`,
`cucadiagram/HideOrShow.java`, `classdiagram/AbstractEntityDiagram.java`, `descdiagram/DescriptionDiagram.java`,
`DescriptionDiagramFactory.java` (the command list), `descdiagram/command/*.java`, `command/note/*.java`,
`command/CommandEndPackage.java`, `command/CommandNamespaceSeparator.java`.

## Starting state, measured 2026-11-28 on `11e168849`

| What | Today |
|---|---|
| Core layer | `src/core/cucadiagram/CucaDiagram{,Base,Base2}.ts`, `abel/{Entity,EntityBase,Link,LinkBase,LinkArg,EntityFactory}.ts`, `plasma/*`, `cucadiagram/HideOrShow.ts`. Used by state (since cms), activity-legacy, cheneer, gantt. |
| Upstream calls from description commands | `quarkInContext` 10, `reallyCreateLeaf` 13, `cleanId` 12, `getCurrentGroup` 3, `gotoGroup` 2, `getUniqueSequence` 2, `isGroup` 4, `getGroup` 2, `addLink` 2, `gotoTogether`, `getLabeldistance`/`getLabelangle` 3: all in core (`CucaDiagramBase.ts:162,309,348,358`, `CucaDiagramBase2.ts:154,168`, `CucaDiagram.ts:163,351`). Common commands: `endGroup`, `setNamespaceSeparator`, `hideOrShow2`, `removeOrRestore`, `hideOrShow(gender, portion)`, `showPortion`: in core. **Gap:** `AbstractEntityDiagram` (`getDotStrings`, `getDescription`, `packSomePackage`, `AbstractEntityDiagram.java:56-107`) has no core class; `StateDiagram.ts:37-46,84-92` and `ChenEerDiagram.ts:30-41,85-92` each copy `getDotStrings`. `Entity#canBePacked`/`setPacked` are in core (`Entity.ts:424-446`). |
| Skin param members the model reads | `actorStyle()`/`componentStyle()` (`USymbols.fromString`, `isUsecase`, `DescriptionDiagram.java:69-89`; `CommandCreateElementFull.java:282,303`), `packageStyle()` (`CommandPackageWithUSymbol.java:202`). Core `ISkinParam` declares none of them; core `USymbols.ts:119` has `SkinParamSymbolStyles` (actor + component). Description resolves them at layout today (`layout-types.ts:48`, `resolveActorStyle`). |
| Description engine | 71 files, 15,075 lines. Model code: `parse-state.ts` (406), `parse-state-notes.ts`, `parser.ts` (475), `command-table*.ts`, `command-{archimate,create-element-full,domain,json,map}.ts`, `element-grammar{,-nosymbol}.ts`, `namespace-{groups,pack}.ts`, `note-{grammar,dispatch}.ts`, `together.ts`, `link-grammar*.ts`. Single parse pass. |
| Over the 500-line cap already | `description-elk-adapter.ts` 587, `parse-helpers-strings.ts` 604, `layout-dot-tree.ts` 668, `link-edge-attrs.ts` 535. Shrink them when you touch them; never add to them. |
| Forks of this layer (`tests/architecture/cuca-fork-pin.json`) | `CucaDiagram` 5 (`ast-link`, `ast`, `command-table-directives`, `description-elk-adapter`, `element-grammar`), `HideOrShow` 1 (`ast`), `Plasma` 2 (`namespace-groups`, `renderer-uid`), `Entity` 1 (`namespace-pack`). |
| Description survey | `test-results/dot-cache/component` 276 rows (272 conformant), `usecase` 94 (92, 1 oracle-error), `c4` 11 (9), plus `unknown` rows the dispatcher sends to description (T3 counts them). |
| Members | #272: 10 `hidden-note-host` rows at `maxComments: 1` (`hidden-note-host.authored.test.ts:144-155`). #273: `hnh-desc-hide-unlinked-note` at `maxDiffs: 15` (`:156`). |
| Unit tests reaching helpers this mission retires | 5 under `tests/unit/description/` (`container-classification`, `namespace-pack`, `hidden-note-delegation`, `parser`, `renderer`); 121 description test files in all. |
| `dist/*.d.ts` | names no description or cuca type. It must not move (stop condition 5). |

The every-engine baseline is the committed `tests/oracle/svg-conformance/parity-*.json` at the mission base.

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `cuca-model-description/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- **The AST snapshot (D5) after every task from T4a on:** 0 differences, or each one journaled with upstream
  `file:line` and a survey showing it moves toward the jar.
- **The authored gates after every task from T4a on:** `npx vitest run tests/oracle/svg-conformance`. The corpus
  survey does not read the authored fixtures (`.agent-notes/cms-T5.md`, cms journal 23).
- A task that retires a fork regenerates `tests/architecture/cuca-fork-pin.json` with
  `npx tsx scripts/update-cuca-fork-pin.ts` **in the same commit**: the pin test fails on a stale entry too.
- New exports need `npm run catalog` (drift-gated). Run `npm run parity:dashboard` at every batch close.
- Never write under `src/`, `tests/`, `docs/` or `plans/` while a gate is running.
- The complexity hook blocks a file over 500 lines or a function over 30 NLOC / CCN 10 / 5 params.
- `npm run svg:survey` takes about 16 minutes at normal load. The session is headless: start it in the background and
  wait on a marker in its log **in the same turn** (Monitor until-loop); never end a turn while it runs. At load
  above ~20 it times out whole worker blocks: rerun with `SVG_PARITY_TIMEOUT_MS=240000 SVG_PARITY_CONCURRENCY=4`
  before you call a timeout a finding.

## Measurement commands

Type every command literally. Run producers **alone**, and never `cd` below the repo root.

- **AST snapshot:** `npx tsx plans/cuca-model-description/measurements/ast-snapshot.mts capture /tmp/cmde-ast-base`
  (T3, once) and `npx tsx plans/cuca-model-description/measurements/ast-snapshot.mts compare /tmp/cmde-ast-base`
  (every task from T4a). If `/tmp/cmde-ast-base` is gone, recapture it from a clean tree: `git checkout <T3 sha> --
  src`, capture, then `git checkout HEAD -- src`. The script lives under `plans/`, so it survives the checkout.
- **Every engine, at batch close:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>` (a **git ref**). Exit 1 = a loss.
- **Members:** `npx tsx plans/hidden-note-host/measurements/measure.mts tests/fixtures/hidden-note-host /tmp/cmde.json`.
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar, and you cannot state its mechanism with
   upstream `file:line`.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D8. Amend `decisions.md` with the date, then halt. Example: the projection cannot
   reproduce an AST field from the diagram, a side table (D6) or a core method, and the field changes output.
5. Any `dist/*.d.ts` change, or a new dependency.
6. A fix needs a write outside this repository (`@knowvah/dot-engine`, `~/git/knowvah/plantuml`, `~/git/graphviz`).
7. A row would need a new `DIVERGENCES.md` entry or a signed row in `oracle/accepted-divergences.json`.

**These are not stops:**

- A file outside a task's write-set inside this repository. Change it and journal why.
- A core method (`src/core/`) that disagrees with upstream once description reaches it. Fix the core port to the Java,
  quote the line, and check state, activity-legacy and cheneer with the survey. Journal it (cms journal 21 precedent).
- A task order that cannot hold (cms D6 amendment precedent): amend D8 with the date and the evidence, keep every
  step snapshot-clean, and continue.
- A unit test that reaches into a retired helper (`emitNode`, `ensureEndpoint`, `effectiveHiddenIds`,
  `packSomePackage` of `namespace-pack.ts`, …). Rewrite it against `DescriptionDiagram` or `parseDescription`,
  asserting the same values, and journal each one.
- A row that moves **toward** the jar. Pin it, and journal which member issue it belongs to.
- A residual with a separable mechanism: file it under the driver's filing rules (`queue:held` + `parity` +
  `Blocked by #<umbrella>.` when an open umbrella owns its mechanism, else `queue:ready` + `parity`), with the
  measurement and `file:line`, and continue.
- A question only a maintainer can end: file a `needs-ruling` issue, leave those rows as they are, and continue.

## Push-forward (decide, journal, continue)

- Split a task further when the hook or the AST snapshot needs it; one commit per green step. Merge two tasks into one
  commit when the first alone would need throwaway glue the second deletes (cms journal 8); journal it.
- Author extra `.puml` probes for a branch you touch (each with its oracle from `scripts/oracle-render.sh`); add them to
  `tests/fixtures/description/` (or the existing family directory) so the snapshot and the survey cover them.
- Fix what a probe exposes when the fix is under ~20 lines, has a `file:line` origin and moves no conformant row.
- Rerun a timed-out vitest or survey at lower load before you call the timeout a finding.

## Blast radius

- **Data model / API:** none public. `DescriptionDiagramAST` is internal; `DescriptiveNode`/`DescriptiveLink` gain
  optional `entity`/`link` back-pointers and the hidden/removed answers move from layout-time folds onto the
  projection (D4). `dist/*.d.ts` must stay byte-identical (T0 snapshot, exit check).
- **Dependencies:** nothing new. Core gains `AbstractEntityDiagram` (D2); `StateDiagram` and `ChenEerDiagram` are
  reparented onto it (their `getDotStrings` copies go). Core files may change where description exposes a core bug.
- **Other engines:** class imports only string helpers from `description/parse-helpers.ts` (`extractNodeStereotype`,
  `class-multiline-element.ts:38`): keep them. Class keeps its own `class-namespace-pack.ts` until step 3 (#311).
- **Behaviour:** identical by construction (D5). The intended moves are #273 (T8) and #272 (T9).

| File | Action | Task |
|---|---|---|
| `src/core/classdiagram/AbstractEntityDiagram.ts` (+ test), `src/diagrams/state/StateDiagram.ts`, `src/diagrams/cheneer/ChenEerDiagram.ts` | Create / Modify | T1 |
| `src/diagrams/description/DescriptionDiagram.ts`, `tests/unit/description/DescriptionDiagram.test.ts`, a symbol-style skin param (D3) | Create | T2 |
| `plans/cuca-model-description/measurements/ast-snapshot.mts` | Create | T3 |
| `src/diagrams/description/{parse-state,parser,command-create-element-full,element-grammar-nosymbol,command-table-shorthand,command-table-helpers,namespace-groups}.ts`, `ast.ts`, `description-ast-from-diagram.ts` (new) | Modify / Create | T4a |
| `src/diagrams/description/{command-table-containers,command-archimate,together,namespace-pack,command-table-directives}.ts` (`set separator`, `newpage`, `!pragma useIntermediatePackages`) | Modify / Delete | T4b |
| `src/diagrams/description/{command-table-links,link-grammar-endpoints,ast-link,renderer-uid}.ts` | Modify | T5 |
| `src/diagrams/description/{command-json,command-map,command-domain,command-entity-image-block,element-grammar}.ts` (stereotype, colours, tags, url on the entity) | Modify | T6 |
| `src/diagrams/description/{parse-state-notes,note-grammar,note-dispatch,link-note-block}.ts` | Modify | T7 |
| `src/diagrams/description/{element-grammar,command-table-directives,layout,layout-dot-tree,description-elk-adapter,layout-helpers-types}.ts` | Modify | T8 |
| `src/diagrams/description/renderer-draw-sequence.ts` (#272's mechanism, traced in T9) | Modify | T9 |
| `src/diagrams/description/{description-elk-adapter,ast-link,renderer-uid,layout-classify}.ts`, `tests/helpers/description-model.ts` (new) | Modify / Create | T10 |
| retired helpers, `tests/architecture/cuca-model-description.test.ts` | Delete / Create | T11 |
| `tests/unit/description/*.test.ts` that reach retired helpers | Modify | as found |
| `docs/catalog.md`, `docs/parity-report.md`, `parity-*.json`, `cuca-fork-pin.json`, `hidden-note-host.authored.test.ts` | Modify | every task / batch close |

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: AbstractEntityDiagram, DescriptionDiagram, snapshot harness](batch-1/overview.md) | T1, T2, T3 | [x] |
| [2: identity and hierarchy through the diagram](batch-2/overview.md) | T4a, T4b | [x] |
| [3: links, entity attributes and bodies, notes](batch-3/overview.md) | T5, T6, T7 | [x] |
| [4: hide/remove (#273), #272](batch-4/overview.md) | T8, T9 | [x] |
| [5: downstream forks, retire the copies](batch-5/overview.md) | T10, T11 | [x] |
| [exit](batch-exit/overview.md) | T12 | [x] |
| [squash](batch-squash/overview.md) | T13 | [x] |

## Done when (the description step of #299, issue #310)

- [x] `DescriptionDiagram.ts` ports every method of `DescriptionDiagram.java` with a `@see`, extends core
      `AbstractEntityDiagram`, and the parser's actions reach the model only through it and core
      `CucaDiagram`/`Entity`/`Link`/`Quark`.
- [x] `ParseState` holds no container stack, by-name index, parent-array index, creation counter or `lastEntityId` of
      its own; `namespace-pack.ts` is gone and `namespace-groups.ts`, `element-grammar.ts` carry no copy of a core
      method.
- [x] `cuca-fork-pin.json` lists no `src/diagrams/description` fork of `CucaDiagram`, `Entity`, `Link`, `Quark`,
      `HideOrShow`, `Plasma` or `EntityFactory`, and `tests/architecture/cuca-model-description.test.ts` keeps it so.
- [x] The AST snapshot shows 0 unexplained differences against T3's capture.
- [x] #273's row and #272's rows are in `ZERO` (or traced to another umbrella's layer with the Java quoted).
- [x] 0 conformant losses in every engine, base survey against final survey; every DOT-parity gate stays EQUAL;
      `dist/*.d.ts` unchanged.
- [x] #310 and #299 carry the status comment (T12).
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` pass.

## Documents

- [decisions.md](decisions.md): D1 to D8, operational readiness, auto-confirmed decisions, pre-flight.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/data-flow.md](diagrams/data-flow.md), [diagrams/component-map.md](diagrams/component-map.md).

**Settings:** the existing `.claude/settings.autonomous.json` covers every command in this brief (`node`, `npx tsx`,
`npx vitest`, `npm`, `python3`, `scripts/oracle-render.sh`, `git`, `gh`). It is deliberately not regenerated: the
SessionStart hook compares it with the live `.claude/settings.json`.

## Mission summary (2026-11-29)

**Tasks:** 14 of 14 planned (T0-T13; T4a and T4b landed as one commit, journal 9). Squashed into one commit on
`11e168849`; per-task history under the tag `cuca-model-description/pre-squash` (18 commits; batch close shas in journal
35).

**Outcome.**
- Core `AbstractEntityDiagram` (`src/core/classdiagram/`); `StateDiagram` and `ChenEerDiagram` reparented.
- `DescriptionDiagram.ts` ports `DescriptionDiagram.java` whole; the parser declares every element, group, link and note
  through it and core `CucaDiagram`/`Entity`/`Link`/`Quark`/`HideOrShow`; the AST is its projection with `entity`/`link`
  back-pointers; layout reads `Entity#isHidden`/`isRemoved`.
- Description forks of the model layer 9 -> 1 (`renderer-uid.ts` Plasma, owned by #301, commented there), pinned by
  `tests/architecture/cuca-model-description.test.ts`.
- AST snapshot over 1,302 inputs: 7 differences, all toward the jar (six refusals the jar also makes, #273).
- Survey vs `11e168849`: 0 conformant rows lost in any engine; six rows diverged -> conformant (their #143 accepted
  divergences retired). `dist/*.d.ts` unchanged.
- Members: #272 (10 rows) and #273 (1 row) in `ZERO`; both repros 0 diffs / 0 comment mismatches.

**Gates (final, `09ef0e9d4`):** `npm test` 2414 files / 51,925 tests passed (5 expected-fail, 7 skipped, 6 todo),
coverage 97.02 / 92.57 / 97.55 / 98.05; typecheck, lint, build, format:check pass.

**Decisions flagged for review.**
- D8 amended twice (journal 9, 18): T4a+T4b one commit; `checkFinalError` waited for note links (T7).
- T8 deviation (journal 26): layout reads core answers through the entity instead of writing `hidden`/`removed` onto
  the projection; the AST keeps its rule lists and `removed` markers unread, so the snapshot stays field-identical.
- Behaviour moves toward the jar, each oracle-checked: redeclaration with another type / free-note reuse / unknown note
  host now refuse (journals 12, 24); unknown colour refuses `No such color` (journal 21; `unknown-color-neutral` cases
  rewritten under ruling #143); `card <<x>>` is an actor (journal 13); note on link skips note links (journal 22).
- Harness changes: `cuca-forks.ts` counts a core-subclass import (journal 7); the snapshot nulls a bodier's `leaf`
  back-pointer (journal 21); `refusal-baseline.json` re-pins `nekote-79-pori818` (journal 15).

**Follow-ups.** #314 (strictuml component style, filed); #301 (phantom-group uids, commented); `hide|show stereotype`
still uses the port's per-label fold (journal 26); `createLinkWithLabelNode` (node-style link labels) has no port and no
fixture (journal 17); a reopened group's record keeps its first attributes while the entity takes upstream's (journal 11).

Stop summary: MISSION done.

