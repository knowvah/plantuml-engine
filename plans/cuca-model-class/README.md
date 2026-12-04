# cuca-model-class (cmc)

**At every start and after every compaction, read these first:**
1. `~/.claude/docs/reference/autonomous-execution.md`
2. this file
3. [decisions.md](decisions.md)
4. [task-contract.md](task-contract.md)
5. the current batch's `overview.md`

Then tail [decision-journal.md](decision-journal.md) to see where you stopped.

**Source:** GitHub issue #311 (umbrella #299, step 3 of 3: the class engine on the core cuca model). Planned unattended
on 2026-12-03 at `feature/parity-queue` `f58a10e41`. Worked examples: `plans/cuca-model-description/` (cmde, step 2,
landed as `1ed8fee7c`) and `plans/cuca-model-state/` (cms, step 1). Read the cmde decision journal once, whole, before
T4: rows 9-31 record every place the description move deviated from its plan, and each of them has a class twin.

## Objective

The class engine (class, object, map, json-in-class, mixed descriptive leaves under `allowmixing`) keeps its own copy
of upstream's cuca model: `ParseState` holds `classifierIndex`, `activeNamespace`, `namespaceStack`, `togetherStack`,
`togetherEvents`, `creationCounter`, `lastEntity`, `tipGroupsSeen`, `namespaceSeparator`, `intermediatePackages`;
`class-namespace-resolve.ts` re-derives quark names at lookup (`leafName`, `countByName`, `firstWithName`,
`tryReuseExisting`, `eventuallyBuildPhantomGroups`); `class-namespace-pack.ts` packs groups; `class-assoc-*.ts` and
`class-lollipop.ts` rewrite links on the AST; `class-directives*.ts`, `class-hideshow-*.ts`, `class-member-portion.ts`
and `note-hidden.ts` fold hide/remove at parse end and at layout time. `src/core/` holds the faithful ports. Move class
onto them, so that:

- Core gains `src/core/objectdiagram/AbstractClassOrObjectDiagram.ts`, a whole port of
  `objectdiagram/AbstractClassOrObjectDiagram.java` (365 lines) `extends AbstractEntityDiagram` (D2).
- `src/diagrams/class/ClassDiagram.ts` ports `classdiagram/ClassDiagram.java` (101 lines) whole,
  `extends AbstractClassOrObjectDiagram`, built once per page by a factory (D7), with a skin param answering what the
  class commands read (D3).
- The parser's actions (class/object/map/json/descriptive-leaf create in every form, packages, namespaces, brace
  containers, `}`, `together`, `set separator`, `!pragma useIntermediatePackages`, `newpage`, links in every form
  including lollipops and association classes, `A : member`, `stereotype`/`url` commands, notes, tips, notes on links,
  `constraint on links`, hide/show/remove/restore in every form) call that diagram, as upstream's commands do. The
  regex grammar stays: porting the commands is umbrella #300.
- `ClassDiagramAST`, which layout, ELK and render read, becomes a projection of the diagram (D4). Each projected
  `Classifier`/`Namespace`/`ClassNote` carries its core `Entity`, each `Relationship` its core `Link`, and the fold is
  replaced by `Entity#isHidden`, `CucaDiagram#isRemoved`, `Link#isHidden`/`isRemoved` and `showPortion` answers.
- No `src/diagrams/class` file is a pinned fork of `CucaDiagram`, `Entity`, `Link`, `Quark`, `HideOrShow`, `Plasma` or
  `EntityFactory` (29 in 24 files today), except a residual whose owner umbrella is named and commented (cmde
  `renderer-uid.ts` precedent, #301).
- Members #203 (a `set separator` change re-resolves earlier names) and #277 (a member tip ignores its own hide fold)
  pass.

Upstream root: `~/git/knowvah/plantuml/src/main/java/net/`. The layer: `atmp/CucaDiagram.java`,
`sourceforge/plantuml/abel/{Entity,Link,LinkArg,EntityFactory}.java`, `plasma/{Plasma,Quark}.java`,
`cucadiagram/HideOrShow.java`, `classdiagram/{AbstractEntityDiagram,ClassDiagram,ClassDiagramFactory}.java`,
`objectdiagram/AbstractClassOrObjectDiagram.java`, `classdiagram/command/*.java`, `objectdiagram/command/*.java`,
`command/note/*.java`, `command/CommandNamespace*.java`, `command/CommandPackage*.java`,
`command/CommandEndPackage.java`, `descdiagram/command/{CommandPackageWithUSymbol,CommandTogether,CommandNewpage,
CommandCreateElementParenthesis,CommandCreateElementMultilines}.java`.

## Starting state, measured 2026-12-03 on `f58a10e41`

| What | Today |
|---|---|
| Core layer | `src/core/cucadiagram/CucaDiagram{,Base,Base2}.ts`, `abel/*`, `plasma/*`, `cucadiagram/HideOrShow.ts`, `classdiagram/AbstractEntityDiagram.ts` (cmde T1). Used by state, description, activity-legacy, cheneer, gantt. |
| Upstream calls from the class command list | `quarkInContext` 44, `cleanId` 33, `reallyCreateLeaf` 24, `getCurrentGroup` 8, `gotoGroup` 6, `addLink` 6, `hideOrShow` 5, `setVisibilityModifierPresent` 4, `quarkInContextSafe` 4, `getUniqueSequence` 4, `setLastEntity` 3, `endGroup` 3, `associationClass` 3, `firstWithName` 2, `getPortId`/`removePortId` 2, `hideOrShow2` 2, `checkIfPackageHierarchyIsOk` 2, `setNamespaceSeparator` 2, and one each of `removeOrRestore`, `gotoTogether`, `getTwoLastLinks`, `getLastLink`, `getLastEntity`, `constraintOnLinks`, `resetPragmaLabel`, `getNbOfHozizontalLollipop`, `setAllowMixing`/`isAllowMixing`, `layoutNewLine`. **Gap:** `associationClass` (both overloads, inner `Association`), `insertBetween`, `foundLink`, `getNbOfHozizontalLollipop`, `setLegend` (`AbstractClassOrObjectDiagram.java:68-363`) and the whole of `ClassDiagram.java` have no core class. Every other call is in core; every `Link`/`LinkArg`/`LinkType` member those bodies use is in core (`isBetween`, `containsType`, `addNoteFrom`, `setLinkArrow`, `getPart1/2`, `setInvis`, `getInv`, `withQuantifier`, `withDistanceAngle`, `NoteLinkStrategy`). `getOrCreateLeaf`, `buildFromName`, `buildFromFullPath`, `cleanIdForQuark` appear only in commented-out lines (`CommandLinkLollipop.java:203-206`); `hideOrShowStereotype` only on the `SequenceDiagram` branch (`CommandHideShowByGender.java:161-174`). |
| Skin param members the model reads | `getCurrentStyleBuilder`, `getIHtmlColorSet`, `classAttributeIconSize()` (`AbstractClassOrObjectDiagram.java:74,78`, `SkinParam.java:583-584`), `getRankdir()` (tips, `CommandFactoryTipOnEntity.java:222`), `actorStyle()`/`componentStyle()` through `USymbols.fromString` (`CommandCreateElementFull2`), `packageStyle()` (`CommandPackageWithUSymbol.java:203`). Core `ISkinParam` declares none of the last four; `description/description-skin-param.ts` answers the three symbol styles. |
| Class engine | 266 files, 57,981 lines; single parse pass; `parseClass` in `parser.ts`. Model code: `class-parse-state.ts` (256), `parser.ts` (500), `class-ensure-classifier.ts`, `class-namespace{,-resolve,-pack}.ts`, `class-container.ts`, `class-command-*.ts`, `class-together.ts`, `class-notes.ts`, `class-note-*.ts`, `class-assoc-*.ts`, `class-lollipop.ts`, `class-directives*.ts`, `class-hideshow-*.ts`, `class-member-portion.ts`, `note-hidden.ts`. 34 files read the `ParseState` model fields listed in the Objective. `ClassDiagramAST` is read only inside `src/diagrams/class/`. |
| Hide/remove fold | Parse end: `applyDirectives`, `applyHideShowKindDirectives`, `applyHideShowEntityDirectives`, `applyVisibilityHideShow`, `normalizeSameConnectionLengths`, `resolveTogetherMembers`, `packSomePackage` (`parser.ts:83-110`, `:474-487`). Layout time: `filterRemovedEntities`, `computeRemovedRanks`, `computeHiddenIds`, `markHiddenNotes`, `memberPortionSuppressed` (`layout.ts:157-158,296-309,404`; `class-elk-layout.ts:119,142-143`). |
| At or over the 500-line cap already | `class-assoc-couple.ts` 548, `renderer-edge.ts` 560, `renderer-note.ts` 519, `class-container.ts` 513, `class-layout-header-geo.ts` 513, `class-declaration-extractors.ts` 505, `class-namespace-title-runs.ts` 503, `parser.ts` 500, `class-directives-removal.ts` 500, plus nine files at 491-499. Shrink them when you touch them; never add to them. `class-notes.ts` is in `~/.claude/hooks/complexity-ignore`. |
| Forks of this layer (`tests/architecture/cuca-fork-pin.json`) | 29 in 24 files: `CucaDiagram` 14 (`ast`, `class-container`, `class-directives-removal`, `class-edge-geo`, `class-hideshow-ast`, `class-member-portion`, `class-namespace-resolve`, `class-note-decl-ast`, `class-note-endpoint`, `class-notes`, `class-parse-state`, `class-relationship-id-grammar`, `class-together`, `note-hidden`), `Entity` 6 (`ast`, `class-classifier-ast`, `class-directives-hide-cascade`, `class-directives-removal`, `class-namespace-pack`, `class-usymbol-title-style`), `Link` 7 (`class-arrow-decor-map`, `class-arrow-grammar`, `class-assoc-circle-group`, `class-classifier-ast`, `class-edge-label-attach`, `class-relationship-ast`, `renderer-note-connector`), `HideOrShow` 1, `Plasma` 1 (`class-namespace-resolve`). The issue body lists them. |
| Survey | `test-results/dot-cache/class` 874 rows (872 conformant, 2 structural-match), `object` 81 (81), plus `unknown` rows the dispatcher sends to class (T3 counts them). |
| Members | #203: `separator-changed-mid`, `separator-none-then-dot` at `maxMismatch: 1` (`tests/oracle/svg-conformance/class-comment-bytes.authored.test.ts:73-74`). #277: `hnh-tips-hide-star`, `hnh-tips-hide-star-show-host` at `maxDiffs: 1` (`hidden-note-host.authored.test.ts:144-145`), ruling 2026-11-24 on the issue: a tip follows its own hide fold. |
| Unit tests reaching helpers this mission retires | 20 under `tests/unit/class/` name `ensureClassifier`, `resolveReference`, `countByName`, `firstWithName`, `computeHiddenIds`, `computeRemovedIds`, `filterRemovedEntities`, `markHiddenNotes`, `packSomePackage`, `eventuallyBuildPhantomGroups`, `normalizeSameConnectionLengths`, `resolveTogetherMembers` or `applyDirectives`; 28 unit test files hand-build a `ClassDiagramAST`. 326 files under `tests/unit/class/`. |
| `dist/*.d.ts` | names no class or cuca type (four `Classifier` mentions are doc comments on theme fields). It must not move (stop condition 5). |

The every-engine baseline is the committed `tests/oracle/svg-conformance/parity-*.json` at the mission base.

## Branch

`feature/parity-queue` is the one branch every queue mission stacks on, and the driver has already checked it out.

- T0 commits this brief. One unsigned commit per task, in the **main checkout, serially, no worktrees**.
- Do not create another branch, and do not merge main into this one.
- The squash batch collapses the mission into **one commit** on the mission base sha named in the execution prompt,
  and tags `cuca-model-class/pre-squash`. Never push: the user reviews, signs and pushes.

## Quality gates (all of them at every batch close)

```sh
uptime   # above ~10, wait: vitest per-test timeouts fail with no diff under load
npm test -- --maxWorkers=4 && npm run typecheck && npm run lint && npm run build
npm run format:check
```

- Run `npm test`, never `vitest run tests/unit`. A `vitest run <paths>` that collects nothing exits 0: read the count.
- **The AST snapshot (D5) after every task from T4 on:** 0 differences, or each one journaled with upstream
  `file:line` and the jar's oracle showing it moves toward the jar.
- **The authored gates after every task from T4 on:** `npx vitest run tests/oracle/svg-conformance`. The corpus survey
  does not read the authored fixtures (`.agent-notes/cms-T5.md`).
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

- **AST snapshot:** `npx tsx plans/cuca-model-class/measurements/ast-snapshot.mts capture /tmp/cmc-ast-base` (T3, once)
  and `npx tsx plans/cuca-model-class/measurements/ast-snapshot.mts compare /tmp/cmc-ast-base` (every task from T4). If
  `/tmp/cmc-ast-base` is gone, recapture it from a clean tree: `git checkout <T3 sha> -- src`, capture, then
  `git checkout HEAD -- src`. The script lives under `plans/`, so it survives the checkout.
- **Every engine, at batch close:** `npm run svg:survey`, then
  `node plans/description-divergence-drive/measurements/verdict-diff.mjs <base>` (a **git ref**). Exit 1 = a loss.
- **Members:** `npx vitest run tests/oracle/svg-conformance/class-comment-bytes.authored.test.ts` (#203) and
  `npx tsx plans/hidden-note-host/measurements/measure.mts tests/fixtures/hidden-note-host /tmp/cmc.json` (#277).
- **Oracles:** `scripts/oracle-render.sh <absolute-out-dir> <puml...>`, never a hand-typed `java -jar`. Delete any
  `svek-N.dot` it leaves in the out dir.

## Stop conditions (halt, journal, report)

1. A conformant row in any engine, or a pinned golden, leaves its bar, and you cannot state its mechanism with
   upstream `file:line`.
2. A pinned golden would have to be re-captured or removed.
3. The same gate fails on 2 consecutive fix attempts.
4. A finding contradicts D1 to D9. Amend `decisions.md` with the date, then halt. Example: the projection cannot
   reproduce an AST field from the diagram, a side table (D6) or a core method, and the field changes output.
5. Any `dist/*.d.ts` change, or a new dependency.
6. A fix needs a write outside this repository (`@knowvah/dot-engine`, `~/git/knowvah/plantuml`, `~/git/graphviz`).
7. A row would need a new `DIVERGENCES.md` entry or a signed row in `oracle/accepted-divergences.json`.
8. A DOT-parity gate inside `npm test` leaves EQUAL, and the jar's `svek-N.dot` does not move with it.

**These are not stops:**

- A file outside a task's write-set inside this repository. Change it and journal why.
- A core method (`src/core/`) that disagrees with upstream once class reaches it. Fix the core port to the Java, quote
  the line, and check state, description, activity-legacy, cheneer and gantt with the survey. Journal it (cms journal
  21 precedent).
- A task order that cannot hold (cms D6, cmde D8 amendments): amend D9 with the date and the evidence, keep every step
  snapshot-clean, and continue.
- A unit test that reaches into a retired helper (`ensureClassifier`'s internals, `resolveReference`, `countByName`,
  `computeHiddenIds`, `packSomePackage` of `class-namespace-pack.ts`, …). Rewrite it against `ClassDiagram` or
  `parseClass`, asserting the same values, and journal each one.
- A row that moves **toward** the jar. Pin it, retire any accepted divergence it had (cmde journal 16 procedure), and
  journal which member issue it belongs to.
- A residual with a separable mechanism: file it under the driver's filing rules (`queue:held` + `parity` +
  `Blocked by #<umbrella>.` when an open umbrella owns its mechanism, else `queue:ready` + `parity`), with the
  measurement and `file:line`, and continue.
- A question only a maintainer can end: file a `needs-ruling` issue, leave those rows as they are, and continue.

## Push-forward (decide, journal, continue)

- Split a task further when the hook or the AST snapshot needs it; one commit per green step. Merge two tasks into one
  commit when the first alone would need throwaway glue the second deletes (cmde journal 9); journal it.
- Author extra `.puml` probes for a branch you touch (each with its oracle from `scripts/oracle-render.sh`); add them to
  `tests/fixtures/class/` (or the existing family directory) so the snapshot and the survey cover them.
- Fix what a probe exposes when the fix is under ~20 lines, has a `file:line` origin and moves no conformant row.
- Rerun a timed-out vitest or survey at lower load before you call the timeout a finding.

## Blast radius

- **Data model / API:** none public. `ClassDiagramAST` is internal; `Classifier`, `Namespace`, `ClassNote` gain an
  optional `entity` back-pointer and `Relationship` an optional `link`; the hidden/removed answers move from the
  parse-end and layout-time folds onto core (D4). `dist/*.d.ts` must stay byte-identical (T0 snapshot, exit check).
- **Dependencies:** nothing new. Core gains `objectdiagram/AbstractClassOrObjectDiagram` (D2). Core files may change
  where class exposes a core bug.
- **Other engines:** description exports `DescriptionSkinParam` to class (D3, one new `layering.test.ts` allow entry);
  class keeps importing description's string helpers (`extractNodeStereotype`). State, description, activity-legacy,
  cheneer and gantt share every core file class starts calling: the batch-close survey covers them.
- **Behaviour:** identical by construction (D5). The intended moves are #203 (T4) and #277 (T8/T9), plus refusals the
  jar makes that the old port did not (cmde journals 12, 21, 24 precedent), each oracle-checked.

| File | Action | Task |
|---|---|---|
| `src/core/objectdiagram/AbstractClassOrObjectDiagram.ts`, `tests/unit/core/objectdiagram/AbstractClassOrObjectDiagram.test.ts` | Create | T1 |
| `src/diagrams/class/ClassDiagram.ts`, `class-skin-param.ts`, `tests/unit/class/ClassDiagram.test.ts`; `src/diagrams/description/description-skin-param.ts` (export only), `tests/architecture/layering.test.ts` (allow entry) | Create / Modify | T2 |
| `plans/cuca-model-class/measurements/ast-snapshot.mts` | Create | T3 |
| `src/diagrams/class/{class-parse-state,parser,class-ensure-classifier,class-namespace,class-namespace-resolve,class-declaration-parser,class-command-declarations,class-object-commands,class-map-commands,class-json-commands,class-multiline-element,class-descriptive-leaf-command,class-relationship-id-grammar}.ts`, `class-parse-entities.ts`, `class-ast-from-diagram.ts`, `class-note-entities.ts`, `class-page-finish.ts` (new); `class-existing-entity.ts` (deleted, callers use `existingEntityOf`) | Modify / Create / Delete | T4a (done, journal 14-20) |
| `src/diagrams/class/{class-container,class-command-containers,class-command-package,class-together,class-command-directives}.ts` (`set separator`, `newpage`, `!pragma useIntermediatePackages`), `class-group-entities.ts` (new) | Modify / Create | T4b (done, journal 14-20) |
| `src/diagrams/class/{class-command-relationships,class-relationship-parser,class-relationship-ast,class-lollipop,class-command-containers,class-command-directives,class-map-commands,class-declaration-parser,class-ensure-classifier,class-parse-entities,class-ast-from-diagram}.ts`, `class-link-entities.ts`, `class-link-type.ts`, `class-assoc-entities.ts` (new); `class-assoc-{couple,double-couple,subsume,circle-group}.ts` (deleted); `class-link-order.ts` kept to T7 | Modify / Create / Delete | T5 (done, journal 23-24) |
| `src/diagrams/class/{class-declaration-parser,class-declaration-extractors,class-stereotype-command,class-url-command,class-object-commands,class-map-commands,class-json-commands,class-command-relationships,class-container,class-command-containers,parser}.ts`, `class-entity-attributes.ts` (new); `src/core/abel/Entity.ts` | Modify / Create | T6 (done, journal 25) |
| `src/diagrams/class/{class-notes,class-note-decl-ast,class-note-on-link,class-note-entities,class-link-entities,class-ast-from-diagram,class-page-finish,class-command-containers,parser}.ts`, `class-final-error.ts` (new); `class-namespace-pack.ts`, `class-note-endpoint.ts` (deleted); `class-magma.ts` kept to T10 | Modify / Create / Delete | T7 (done, journal 26) |
| `src/diagrams/class/{class-hideshow-dispatch,class-command-directives,class-directives,class-directives-removal,class-directives-hide-cascade,class-directives-remove-ranks,class-directives-visibility,class-hideshow-ast,class-member-portion,layout,class-elk-layout}.ts`, `class-visibility.ts`, `class-hide-commands.ts` (new), `tests/helpers/class-model.ts` (new); the `class-directives*` files and `class-member-portion.ts` (deleted) | Modify / Create / Delete | T8 (done, journal 28) |
| `src/diagrams/class/{note-hidden,renderer-note-dispatch,note-layout-types}.ts` (#277, traced in T9) | Modify | T9 (done, journal 29) |
| `src/diagrams/class/{ast,class-edge-geo,class-edge-label-attach,class-usymbol-title-style,class-classifier-ast,renderer-note-connector,renderer-uid}.ts` | Modify | T10 (done, journal 31) |
| retired helpers, `tests/architecture/cuca-model-class.test.ts` | Delete / Create | T11 (done, journal 32) |
| `tests/unit/class/*.test.ts` that reach retired helpers | Modify | as found |
| `docs/catalog.md`, `docs/parity-report.md`, `parity-*.json`, `cuca-fork-pin.json`, `class-comment-bytes.authored.test.ts`, `hidden-note-host.authored.test.ts` | Modify | every task / batch close |

## Batches

| batch | tasks | status |
|---|---|---|
| [0: brief, baseline](batch-0/overview.md) | T0 | [x] |
| [1: AbstractClassOrObjectDiagram, ClassDiagram, snapshot harness](batch-1/overview.md) | T1, T2, T3 | [x] |
| [2: identity and hierarchy through the diagram (#203)](batch-2/overview.md) | T4a, T4b | [x] |
| [3: links and associations, entity attributes and bodies, notes and tips](batch-3/overview.md) | T5, T6, T7 | [x] |
| [4: hide/show/remove and portions, #277](batch-4/overview.md) | T8, T9 | [x] |
| [5: downstream forks, retire the copies](batch-5/overview.md) | T10, T11 | [x] |
| [exit](batch-exit/overview.md) | T12 | [x] |
| [squash](batch-squash/overview.md) | T13 | [x] |

## Done when (the class step of #299, issue #311)

- [x] `AbstractClassOrObjectDiagram.ts` (core) and `ClassDiagram.ts` port every method of their Java with a `@see`;
      `ClassDiagram` extends the core class, and the parser's actions reach the model only through it and core
      `CucaDiagram`/`Entity`/`Link`/`Quark`/`HideOrShow`.
- [x] `ParseState` holds none of `classifierIndex`, `activeNamespace`, `namespaceStack`, `togetherStack`,
      `togetherEvents`, `creationCounter`, `lastEntity`, `tipGroupsSeen`, `namespaceSeparator`,
      `intermediatePackages`; `class-namespace-pack.ts` is gone; `class-namespace-resolve.ts` carries no copy of
      `quarkInContext`, `Plasma#countByName`/`firstWithName` or `eventuallyBuildPhantomGroups`; `class-assoc-*.ts`
      carry no copy of `associationClass`/`insertPointBetween`.
- [x] `cuca-fork-pin.json` lists no `src/diagrams/class` fork of `CucaDiagram`, `Entity`, `Link`, `Quark`,
      `HideOrShow`, `Plasma` or `EntityFactory` (each residual names its owner umbrella and is commented there), and
      `tests/architecture/cuca-model-class.test.ts` keeps it so.
- [x] The AST snapshot shows 0 unexplained differences against T3's capture.
- [x] #203's two rows and #277's two rows are in `ZERO` (or traced to another umbrella's layer with the Java quoted).
- [x] 0 conformant losses in every engine, base survey against final survey; every DOT-parity gate stays EQUAL;
      `dist/*.d.ts` unchanged.
- [x] #311, #299, #203 and #277 carry the status comment (T12); the #299 comment states whether the umbrella's
      done-when now holds across all three engines.
- [x] `npm test`, `npm run typecheck`, `npm run lint`, `npm run build`, `npm run format:check` pass.

## Mission summary

**Tasks and pre-squash commits** (tag `cuca-model-class/pre-squash`):

| Task | Commit | What |
|---|---|---|
| T0 | `3884658eb` | brief |
| T1 | `576490356` | core `AbstractClassOrObjectDiagram`, `Association`, `TitledDiagram` legend |
| T2 | `ffc08cccc` | `ClassDiagram` and `ClassSkinParam` |
| T3 | `cf1f5853e` | AST snapshot harness |
| batch 1 | `304a1c341` | close |
| T4a | `8b78ee53c` | identity and hierarchy through `ClassDiagram` (#203) |
| T4b | `1ce81067c` | association classes through core `associationClass` |
| batch 2 | `afd8a6e5e` | close |
| T5 | `4cbb62860` | class links and lollipops as core `Link`s |
| T6 | `72b6f0e99` | attributes and bodies on the entity |
| T7 | `89b1e01d8` | note links, `checkFinalError` on the model |
| batch 3 | `8f57ba9a5` | close |
| T8 | `ae91a7c78` | hide/show/remove on the core model |
| T9 | `22c893b35` | member tip under its own hide fold (#277) |
| batch 4 | `1782931e8` | close |
| T10 | `2a13f342c` | remaining layer forks routed through core |
| T11 | `4e19eba0a` | fitness test, dead-export sweep |
| batch 5 | `3d4dfcc00` | close |
| T12 | `ea58d7db9` | exit measurements, issue comments |
| T13 | squash | one commit on `f58a10e41`; history under the tag |

**Gates at the last `src/` change (review 2, journal 38):** `npm test -- --maxWorkers=4` 52230 passed, coverage
thresholds met; `typecheck`, `lint`, `format:check`, `build` 0; `tests/oracle/svg-conformance` 16230 passed. Survey
against `f58a10e41`: lost 0, timeout or errored 0 in every engine. `dist/*.d.ts` unchanged. Layer forks for class: 29
entries in 24 files, now 1. AST snapshot against the pre-review-2 capture: 2190 inputs, 3 differ, all explained
(journal 38). At T11 the gates were 52171 passed, with 38 of 2185 AST inputs differing, all explained (journal 34).

**Decisions flagged for review:**

- `EdgeGeo.linkSvgId`/`linkSvgComment` are optional: hand-built geometry with no diagram draws no link id (journal 31).
- The fitness test exempts `class-usymbol-title-style.ts` (Entity), owned by #308 (journal 31, 32).
- `fixture/odd-T3c__oo-style` lost its `<<O-O>>` stereotype label in the AST, per `Stereotype.java:168-170`. Neither
  output draws it (journal 31).
- A link endpoint's `::port` splits through the diagram's quarks (`CommandLinkClass.java:303-321`); the first-`::`
  split stays only as the note-tip grammar (`CommandFactoryTipOnEntity.java:85-106`) (journal 31).

**Follow-ups (blocked, owned elsewhere):** #308 (class style builder, the last class fork), #301 (description
`renderer-uid.ts`, and DOT edges from core links for `class-magma.ts`), #302 (state composite block; #274), #329
(kermor note on a group, held on #302).

## Documents

- [decisions.md](decisions.md): D1 to D9, operational readiness, auto-confirmed decisions, pre-flight.
- [task-contract.md](task-contract.md): what every task does, and how a batch closes.
- [decision-journal.md](decision-journal.md): appended during execution.
- [diagrams/component-map.md](diagrams/component-map.md): what each task retires.

**Settings:** the existing `.claude/settings.autonomous.json` covers every command in this brief (`node`, `npx tsx`,
`npx vitest`, `npm`, `python3`, `scripts/oracle-render.sh`, `git`, `gh`). It is deliberately not regenerated: the
SessionStart hook compares it with the live `.claude/settings.json`.
