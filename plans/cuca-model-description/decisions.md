# Decisions (cmde)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #310 --branch feature/parity-queue` on 2026-11-28 at `11e168849`. Nobody
confirmed these; each records the rejected options and the evidence so the user can audit it.

### D1: This mission is step 2 of #299: the description move, with members #272 and #273

**Decision.** Port whatever core still lacks for description (step 1's check, repeated for this engine), move the
description engine onto the core model, and close the two members on the moved path. File no step issue: step 3
(class) is already #311 (cms journal 29).

**Rejected.** *Description and class together:* #299's "How" (user ruling 2026-11-26): "Move the engines onto the
core classes one at a time, state, then description, then class, each step its own mission with a full survey."
*Members as separate missions:* #272/#273 say "closes through umbrella #299, not on its own".

**Evidence.** `grep -ohE "diagram\.[a-zA-Z0-9]+\(" descdiagram/command/*.java | sort | uniq -c` (README starting
state): every call has a core port. The one gap is `AbstractEntityDiagram` (D2).

### D2: Port `AbstractEntityDiagram` into core; `DescriptionDiagram`, `StateDiagram` and `ChenEerDiagram` extend it

**Decision.** T1 ports `classdiagram/AbstractEntityDiagram.java` (108 lines) into
`src/core/classdiagram/AbstractEntityDiagram.ts` as `abstract class AbstractEntityDiagram extends CucaDiagram`:
`getDotStrings` (`:60-71`), `getDescription` (`:72-83`), `packSomePackage` (`:85-107`). It reparents `StateDiagram`
(`StateDiagram.java:56`) and `ChenEerDiagram` (`ChenEerDiagram.java:46`) and deletes their `DOT_STRINGS` copies
(`StateDiagram.ts:37-46,84-92`, `ChenEerDiagram.ts:30-41,85-92`). T2 ports `DescriptionDiagram.java` whole into
`src/diagrams/description/DescriptionDiagram.ts`, `extends AbstractEntityDiagram`, beside the engine as state did.

**Rejected.**
- *`packSomePackage` on `DescriptionDiagram` only:* a third copy of `getDotStrings`, and `ClassDiagram.java:85` calls
  `packSomePackage` too, so step 3 would copy it again. CLAUDE.md: upstream architecture is authoritative.
- *Leave state and cheneer alone:* they would keep the forks the new class retires. Each reparent is a deletion of a
  verbatim copy; the state and cheneer unit suites and DOT-parity gates check it.

**Where in core.** Core mirrors upstream package names (`abel/`, `plasma/`, `cucadiagram/`, `svek/`, `descdiagram/`),
so `classdiagram/` is the upstream package. Check `docs/catalog.md` first that no `classdiagram` module exists.

### D3: The skin param answers the symbol styles the commands read

**Decision.** `createDescriptionDiagram` builds the same `DispatchSkinParam(SkinParamFresh)` as
`createStateDiagram` (`StateDiagram.ts:311-319`), wrapped so it also answers `actorStyle()`, `componentStyle()`
(core `SkinParamSymbolStyles`, `USymbols.ts:119`) and `packageStyle()`, read from the **same source layout reads
today** (`layout-types.ts:48`, `resolveActorStyle` in `usymbol-resolve.ts:43`, and the component/package style
equivalents T2 finds). The entity holds upstream's resolved `USymbol` (`USymbols.fromString(symbol, skinParam)`,
`CommandCreateElementFull.java:282,303`); the projection maps it back to the AST's keyword (`descriptive-keywords.ts`
`USymbol`), which layout keeps resolving as today. `isUsecase` (`DescriptionDiagram.java:69-79`) compares with
`actorStyle().toUSymbol()` as upstream does. T2 journals every `ISkinParam` member the model reaches.

**Do not** add members to core `ISkinParam`: wire, board, chart, `SkinParamFresh` and `SkinParamDelegator` implement it
(`grep -rn "implements ISkinParam"`), and nothing else needs them yet.

**Rejected.** *Keyword strings on the entity:* core `Entity#getUSymbol` returns a `USymbol` object
(`USymbols.FRAME` in state), and core methods (`isAutarkic`, ELK's `muteToType` use) compare objects. *Read each
`skinparam actorStyle` at its line (execution order):* upstream does, but today's layout reads one value per diagram;
changing that is a behaviour move outside this mission. If a probe with a mid-diagram `skinparam actorStyle` shows the
jar differs, file it (`parity`, not blocked) and keep today's value.

### D4: The model moves; `DescriptionDiagramAST` becomes its projection until the svek umbrellas land

**Decision.** After each page's `makeDiagramReady` and `checkFinalError`, `description-ast-from-diagram.ts` builds the
`DescriptionDiagramAST` layout reads: nodes from the page diagram's groups and leaves in quark order, `id` from the
quark name, scoped keys from the quark path, `creationIndex` from the entity uid, `symbol` from D3's mapping, links from
`getLinks()` with endpoints as the ids layout expects, packed groups hoisted as `namespace-pack.ts` does today (upstream
keeps them `packed` and never draws them, `ClusterDotString.java:83-88`), and hidden/removed from `Entity#isHidden`,
`CucaDiagram#isRemoved`, `Link#isHidden` (T8). Each `DescriptiveNode` carries `entity?: Entity`, each
`DescriptiveLink` `link?: Link`. Layout, ELK and render keep reading the AST; #301/#303 retire the projection.

**Rejected.** *Rewrite layout to read entities:* that is the svek driver and entity images (#301, #303), not ported.
*Keep `ParseState` and mirror each change into a core diagram:* two live models is the structural divergence
CLAUDE.md calls the bug.

### D5: An AST snapshot, plus the derived hidden/removed sets, proves each step changes nothing

**Decision.** T3 writes `plans/cuca-model-description/measurements/ast-snapshot.mts`, modelled on
`plans/cuca-model-state/measurements/ast-snapshot.mts` (209 lines; route each first block through `registry.resolve`
with `commandCutsOf` and `isBlockEmpty`, survey include/asset stores, filename `in.puml`). Inputs: every `in.puml` under
**every** `test-results/dot-cache/*/` and every `.puml` under `tests/fixtures/` whose first block resolves to plugin
`description` (`src/diagrams/description/index.ts:102`). Output per input: the stable AST (keys `entity`/`link`
dropped), every page, **and a `derived` section** holding the hidden node ids, removed node ids and removed/hidden
link indexes, computed at T3 by today's `effectiveHiddenIds`/`effectiveRemovedIds` (`layout.ts:228,402`) through one
`derivedVisibility(ast)` function in the script. T8 changes only that function's body to read the projection's flags;
`compare` must still print 0.

**Rejected.** *AST only:* description folds hide/remove at layout time, so the move would be invisible to an AST-only
snapshot and visible only in a 16-minute survey. *A committed vitest snapshot:* hundreds of large JSON files for a
transitional check.

### D6: Transitional state lives on `DescriptionDiagram` or the projection, never on core `Entity`/`Link`

**Decision.** What upstream's entity does not hold but the AST needs (the written stereotype text, raw colour specs,
`kermorNotes`, `entityStyle`/`entitySizing`, `styleGeneration`, `naturalAlignment`, the declared keyword when the
`USymbol` mapping is not injective) stays on the `DescriptiveNode` record, kept in a `Map<Entity, DescriptiveNode>`
the diagram owns (cms `stateOf` precedent, journal 17). Every such field is documented "transitional, removed with
D4's projection". Never add a field to `src/core/abel/Entity.ts` or `Link.ts` for this. Every attribute a core method
reads (stereotype for `HideOrShow`, `stereotags`, `USymbol` for `isUsecase`, display for `packSomePackage`) **must be
set on the entity at creation** with the upstream line that sets it (`.agent-notes/cms-T5.md`).

### D7: One `DescriptionDiagram` per page

**Decision.** `newpage` is `CommandNewpage` (`descdiagram/command/CommandNewpage.java:82-93`): a fresh diagram from the
factory, carrying only dpi, wrapped in `NewpagedDiagram`. The parser builds one `DescriptionDiagram` per page through
the factory and projects each page; uid counters restart per page because each diagram owns its `cpt1`. T4b checks
today's `startNewPage` (`parse-state.ts`) resets `uidCounter` the same way; if it does not, the snapshot shows it and
the jar decides (an oracle of a two-page probe). Never keep a diagram in module scope: a `{{ }}` embed re-enters the
parser (`.agent-notes/cuts-plan.md`).

### D8: The order of moves

**Decision.** T4a leaves, names, `cleanId` and the counter; T4b groups (`gotoGroup` incl. mute-leaf-to-group,
`##` unique names, `endGroup`), `together`, `set separator`, phantom groups, `newpage`, `packSomePackage` at
`checkFinalError`; T5 links (`getDummy`, group-to-group, `getInv`, `LinkArg.withDistanceAngle`, `edge_label_` nodes,
core `addLink` dedup) and `makeDiagramReady`'s `muteToType`; T6 entity attributes and bodies (stereotype, colours,
tags, url, json, map, domain, archimate); T7 notes as `NOTE` entities; T8 hide/show/remove/restore and `hide
stereotype` through core (#273); T9 #272; T10 downstream forks; T11 retire and the fitness test.

**Why.** Everything after T4a needs entities; core `isHidden`/`isRemoved` read note links
(`isNoteWithSingleLinkAttachedTo`, `CucaDiagram.java:793-813`) and `isAloneAndUnlinked` reads all links
(`Entity.java:457-476`), so hide/remove follows links **and notes** (the cms D6 amendment, learned the hard way);
`HideOrShow` reads the entity's stereotype and tags, so T6 precedes T8.

## Operational readiness (auto-confirmed)

- **Observability:** N/A. A browser-safe library with no runtime service; the AST snapshot, the survey, the goldens and
  the authored gates are the instruments.
- **Rollback:** Reversible. Revert the squash commit (or reset to `cuca-model-description/pre-squash~N`). No data,
  schema or published API change; `dist/*.d.ts` is checked unchanged.
- **Scalability:** per parse, one `Quark` and one `Entity` per element (`Plasma` lookups are map reads). The old parser
  already built one `DescriptiveNode` per element and two by-name maps, so the order of cost does not change. No
  module-level cache: one `DescriptionDiagram` per page per `parseDescription` call.
- **On-call / failure modes:** (1) a creation tick shifts and every later `ent`/`lnk` uid moves: the snapshot shows the
  first differing `creationIndex`; (2) a dotted or scoped endpoint resolves to another entity: the snapshot shows the
  link endpoint, the DOT-parity gate the edge; (3) a hidden/removed answer changes: the snapshot's `derived` section;
  (4) a `{{ }}` embed shares a diagram: a unit test renders a note embedding a component diagram and checks both uid
  sequences (T4a).
- **Backwards compatibility:** no public contract moves.

## Pre-flight (planning, 2026-11-28, base `11e168849`)

- [x] Every Modify file in every write-set exists (34 description files, `StateDiagram.ts`, `ChenEerDiagram.ts`, the
      unit tests and gate files named in the task specs); every Create file's parent directory exists
      (`src/core/` for `classdiagram/`, `plans/cuca-model-description/` for `measurements/`).
- [x] `npm test -- --maxWorkers=4` green at `11e168849`: 2406 test files passed, 1 skipped; 51,872 tests passed,
      5 expected-fail, 7 skipped, 6 todo; coverage 97.00 / 92.59 / 97.51 / 98.03.
- [x] `npm run lint` clean (exit 0).
- [x] `--branch feature/parity-queue` is checked out; the brief creates no other branch.
- [x] Working tree clean apart from this brief, `.agent-notes/cmde-plan.md` and `.plan-mission-progress.md` (deleted at
      hand-off).
- [x] Every task spec carries an observability line and a rollback classification.
- [x] No Irreversible change: nothing to acknowledge.
- [x] Both PlantUML diagrams render through `scripts/oracle-render.sh` with no error page.
- `typecheck`, `build` and `format:check` were not run at planning; T0 runs them on the base.

### D8 amendment (2026-11-29, T4)

**T4a and T4b land as one commit, and `packSomePackage` at `checkFinalError` moves from T4b to T5.**

- *One commit:* T4a alone would have kept `containerStack` beside the diagram's group stack so leaves could find
  their quark parent, throwaway glue T4b deletes (cms journal 8 precedent). Leaves, groups, `}`, `together`,
  `set separator`, `!pragma useIntermediatePackages`, `newpage` and the counter moved together; the snapshot is green.
- *Packing after links:* core `Entity#canBePacked` asks `diagram.getLinks()` whether a link touches the group
  (`Entity.java:723-725`), and description links are still AST records until T5. Calling `checkFinalError` in T4
  would pack groups the old record pass refused (any group a link touches), and `applySingleStrategy` would add magma
  links. T4 keeps `namespace-pack.ts` on the projected records; T5 calls `DescriptionDiagram#checkFinalError` once links
  are core `Link`s and deletes `namespace-pack.ts`.
