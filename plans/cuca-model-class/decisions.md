# Decisions (cmc)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #311 --branch feature/parity-queue` on 2026-12-03 at `f58a10e41`. Nobody
confirmed these; each records the rejected options and the evidence so the user can audit it.

### D1: This mission is step 3 of #299: the class move, with members #203 and #277, in one mission

**Decision.** Port what core still lacks for class (step 1's check, repeated for this engine), move the class engine
onto the core model, and close the two members on the moved path. File no step issue: this is the last step.

**Rejected.**
- *Split into two missions (identity/links, then notes/hide/retire):* the engine is about four times description
  (266 files / 57,981 lines against 71 / 15,075; 29 forks against 9), but a split leaves a half-moved engine on the
  shared branch between missions: two live models (ParseState indexes beside a `ClassDiagram`), which cmde D4 rejects
  as the structural divergence CLAUDE.md calls the bug. Inside one mission every intermediate commit is
  snapshot-clean and the squash hides it. A halted run leaves green per-task commits a rerun resumes (driver
  behaviour, `.claude/issue-queue-custom/README.md`). CLAUDE.md: only "genuinely large AND separable" earns a
  deferral; the halves are not separable, because hide/remove (core `isHidden`) reads links and notes.
- *Members as separate missions:* #203/#277 say "closes through umbrella #299, not on its own".

**Evidence.** `grep -ohE "diagram\.[a-zA-Z0-9]+\(" classdiagram/command/*.java objectdiagram/command/*.java
command/note/*.java command/CommandNamespace*.java command/CommandPackage*.java ...` (README starting state): every
live call has a core port except the `AbstractClassOrObjectDiagram` and `ClassDiagram` methods (D2). cmde ran 14
tasks with 0 conformant losses (`plans/cuca-model-description/README.md` mission summary).

### D2: Port `AbstractClassOrObjectDiagram` into core; `ClassDiagram` extends it

**Decision.** T1 ports `objectdiagram/AbstractClassOrObjectDiagram.java` (365 lines) whole into
`src/core/objectdiagram/AbstractClassOrObjectDiagram.ts` as `abstract class AbstractClassOrObjectDiagram extends
AbstractEntityDiagram`: the constructor's `setNamespaceSeparator(".")` (`:65`), `insertBetween` (`:68-85`),
`foundLink` (`:87-96`), `getNbOfHozizontalLollipop` (`:98-110`, upstream spelling kept), both `associationClass`
overloads (`:114-141`, `:178-197`), `insertPointBetween` (`:143-176`), `getExistingAssociatedPoints` (`:199-206`), the inner
`Association` class (`:208-350`) and the `setLegend` override (`:352-363`). Split across files only for the line cap,
the cms/cmde way (`CucaDiagramBase`/`Base2`). T2 ports `classdiagram/ClassDiagram.java` whole into
`src/diagrams/class/ClassDiagram.ts`, `extends AbstractClassOrObjectDiagram`: `allowMixing`, `layoutNewLine`
(`useLayoutExplicit` + `incRawLayout`), `checkFinalError` (`:74-89`: the same-connection length-1 pass,
`packSomePackage` unless `USE_INTERMEDIATE_PACKAGES` is false, `applySingleStrategy`, `super.checkFinalError()`),
`checkIfPackageHierarchyIsOk` (`:91-99`).

**Rejected.**
- *Association logic in `ClassDiagram.ts`:* upstream puts it in the `objectdiagram` package's abstract class; core
  mirrors upstream packages (`abel/`, `plasma/`, `cucadiagram/`, `classdiagram/`). CLAUDE.md: upstream architecture is
  authoritative, preserve names.
- *Keep `class-assoc-*.ts` rewriting the AST and only mirror it into links:* two live models (D4 rejection).

**Where in core.** `src/core/objectdiagram/` does not exist yet; check `docs/catalog.md` first that no module ports
these methods under another name (`grep -rn "associationClass\|insertBetween" src/core` was empty at planning).

### D3: The skin param answers what the class commands read; description's symbol-style answers are reused

**Decision.** T2 writes `src/diagrams/class/class-skin-param.ts`: `ClassSkinParam extends DescriptionSkinParam`
(`description/description-skin-param.ts`, cmde T2), adding `classAttributeIconSize()` read from the same source layout
reads today (the theme accumulator key `classAttributeIconSize`, `skinparam-key-handlers-table-a.ts:346-352`, default
10 per `SkinParam.java:583-584`). `createClassDiagram` builds it from the same `DispatchSkinParam(SkinParamFresh)`
inputs as `createDescriptionDiagram`. `layering.test.ts` gains one allow entry (class -> description skin param) with
the upstream reason: both diagrams read one `SkinParam` (`SkinParam.java` `actorStyle`/`componentStyle`/
`packageStyle`). T2 journals every `ISkinParam` member the class commands reach (Java read).

**Do not** add members to core `ISkinParam` (wire, board, chart, `SkinParamFresh`, `SkinParamDelegator` implement it;
cmde D3).

**Rejected.**
- *A class-local copy of the three symbol-style answers:* a second copy of the same 20 lines.
- *Hoist `DescriptionSkinParam` into core under a new name:* a rename and move in another engine's code with no
  upstream class to name it after (upstream has one `SkinParam`); the allow entry is reversible and has three
  precedents in `layering.test.ts:142-172`.

### D4: The model moves; `ClassDiagramAST` becomes its projection until the svek umbrellas land

**Decision.** After each page's `checkFinalError`, `class-ast-from-diagram.ts` builds the `ClassDiagramAST` layout
reads: classifiers from leaves and namespaces from groups in quark/uid order, ids and `quarkName` from the quark path
and name (as `quarkNameOf` produces today), `namespace`/`parentId` from the quark parent, `creationIndex` from the
entity uid, `classifierIndex`-equivalent order from creation, relationships from `getLinks()` in their order (the
order `class-link-order.ts` reproduces today), notes from NOTE/TIPS leaves, togethers from the diagram's together
records, packed groups as today. Each `Classifier`/`Namespace`/`ClassNote` carries `entity?: Entity`, each
`Relationship` `link?: Link`. Layout, ELK and render keep reading the AST; #301/#303 retire the projection.

**Rejected.** *Rewrite layout to read entities:* that is the svek driver and entity images (#301, #303), not ported.
*Keep `ParseState` and mirror each change into a core diagram:* two live models.

### D5: An AST snapshot, plus a derived visibility section, proves each step changes nothing

**Decision.** T3 writes `plans/cuca-model-class/measurements/ast-snapshot.mts`, copied from
`plans/cuca-model-description/measurements/ast-snapshot.mts` (259 lines): inputs are every `in.puml` under every
`test-results/dot-cache/*/` and every `.puml` under `tests/fixtures/` whose first block resolves to plugin `class`
(`src/diagrams/class/index.ts`, `type: 'class'`), routed through `registry.resolve` with `commandCutsOf` and
`isBlockEmpty`, the survey's include and asset stores, filename `in.puml`. Output per input: the stable AST (keys
`entity`/`link` dropped, a bodier's `leaf` nulled, cmde journal 21), every page, and a `derived` section per page
computed by one `derivedVisibility(ast)` function: `computeRemovedIds`, `computeRemovedRanks`, `computeHiddenIds` of
`filterRemovedEntities(page)`, the note ids `markHiddenNotes` would mark, and per classifier the two
`memberPortionSuppressed` answers (`layout.ts:157-158`). T8 changes only that function's body; `compare` must still
print 0 apart from the journaled member moves.

**Amendment (2026-12-04, T8).** T8's step 4 deletes the parse-end folds (`applyDirectives`,
`applyHideShowKindDirectives`, `applyHideShowEntityDirectives`, `applyVisibilityHideShow`), and those folds write AST
fields: `hideCircle`, `hideStereotype`, `suppressFields`/`suppressMethods` and their `*Seq` order numbers on each
classifier, `hidden` on each member. The `*Seq` numbers and the per-list flags record which directive list set them,
which no core answer reproduces, so "`compare` prints 0" cannot hold for them once the folds go. The harness drops
those keys from the AST and adds a per-classifier `drawn` entry to the derived section (circle and stereotype flags,
each compartment's drawn member indexes or `null` when suppressed), which compares the folds by their effect. The
comparison base from T8 on is `/tmp/cmc-ast-t8base`, captured with the amended harness at the batch-3 close
`8f57ba9a5` (self-compare 0; that tree compared 28 against `/tmp/cmc-ast-base`, journal 26-27). `rawBodyLines` stays
in the AST: T8 keeps filtering it, from core's visibility set.

*Part 2 (2026-12-04, T8).* The page-level directive record lists the deleted folds read (`directives`,
`removeDirectives`, `hidePatternDirectives`, `hideEntityDirectives`, `hideKindDirectives`, `hideVisibilityDirectives`)
and `namespaceSeparator` (its only reader was the removal fold) leave the type, and no core answer reproduces a list
of parsed records. `compare` strips those keys from the BASELINE side, recursively through `pages`
(`ast-snapshot.mts#RETIRED_RECORD_KEYS`); every other key still compares as before. `rawBodyLines` is no longer
filtered in place; it is filtered when read (`class-visibility.ts#shownRawBodyLines`), and the harness records it that
way, so the comparison is unchanged in kind.

**Rejected.** *AST only:* class folds removal and hiding at layout time, so the move would be invisible to an AST-only
snapshot (cmde D5). *A committed vitest snapshot:* hundreds of large JSON files for a transitional check.

### D6: Transitional state lives on `ClassDiagram` or the projection, never on core `Entity`/`Link`

**Decision.** What upstream's entity does not hold but the AST needs (parsed `Member[]` rows and their raw lines, the
written stereotype text and parsed labels, raw colour specs, `UrlInfo`, generic clause, map rows, json value,
`styleGeneration`, `sourceLine`, `tipGroupPhantomIndex`, `DeclarationColors`, layout-time style annotations) stays on
the `Classifier`/`Namespace`/`Relationship`/`ClassNote` record, kept in maps the diagram owns (`Map<Entity,
Classifier>`, `Map<Link, Relationship>`; cmde `nodeOf`/`linkRecordOf` precedent). Every such field is documented
"transitional, removed with D4's projection". Never add a field to `src/core/abel/Entity.ts` or `Link.ts` for this.
Every attribute a core method reads (stereotype and stereotags for `HideOrShow`, `LeafType`/`USymbol`, display for
`packSomePackage`, visibility modifier, the bodier for `showPortion`'s empty-members test) **must be set on the entity
at creation** with the upstream line that sets it (`.agent-notes/cms-T5.md`; cmde journal 27: build the stereotype
from the written text, not from parsed labels).

### D7: One `ClassDiagram` per page

**Decision.** `newpage` is `CommandNewpage` (`descdiagram/command/CommandNewpage.java:82-93`, in the class factory at
`ClassDiagramFactory.java:105`): a fresh diagram from the factory per page, carrying only dpi. The parser builds one
`ClassDiagram` per page and projects each; uid counters restart per page because each diagram owns its `cpt1`. Never
keep a diagram in module scope: a `{{ }}` embed re-enters the parser (`.agent-notes/cuts-plan.md`).

### D8: #203 and #277 are acceptance tests of the move, not separate fixes

**Decision.** #203 must fall out of T4: core `Plasma` keys `stats` by the name a quark was created with
(`plasma/Plasma.java:63-71`), so a later `set separator` change cannot re-split an earlier name. If either #203 row is
not 0 after T4, trace it (diagnosis rules) before T5 starts. #277 must fall out of T8 (core `isHidden` folds a TIPS
leaf's own rules: `CucaDiagram.java:778-794,836-837`) plus T9's draw path (`SvekResult.java:82-90` draws it through
`UHidden`): the ruling on #277 (2026-11-24) overrides `plans/hidden-note-host/decisions.md` D2.

**Rejected.** *Port #203's suggested local fix (`quarkName` in `leafName`'s callers):* a patch to the copy this
mission deletes.

### D9: The order of moves

**Decision.** T4a leaves, names, `cleanId`, the counter, `lastEntity`, phantom groups and the two-phase endpoint
registration; T4b groups (`gotoGroup` incl. mute-leaf-to-group, `checkIfPackageHierarchyIsOk`, empty descriptive
containers, `}` = `endGroup`), `together`, `set separator`, `!pragma useIntermediatePackages`, `newpage`; T5 links
(`CommandLinkClass`, `CommandLinkLollipop`, `CommandDiamondAssociation`, association classes through
`associationClass`, `insertBetween`, `layoutNewLine`, core `addLink` dedup, `getInv`); T6 entity attributes and
bodies (stereotype, generic, colours, url, tags, members through the bodier, `CommandAddMethod`, `CommandStereotype`,
`CommandUrl`, object/map/json bodies, visibility modifier); T7 notes as NOTE entities, tips as TIPS entities, notes on
links, `constraint on links`, then `ClassDiagram#checkFinalError` (packing and single strategy, which need links and
notes); T8 hide/show/remove/restore and every portion form through core; T9 #277's draw; T10 downstream forks; T11
retire and the fitness test.

**Why.** Everything after T4a needs entities. `Entity#canBePacked` reads `getLinks()` (`Entity.java:723-725`) and note
links, so packing waits for T7 (cmde D8 amendment and journal 18). Core `isHidden`/`isRemoved` read note links
(`isNoteWithSingleLinkAttachedTo`, `CucaDiagram.java:793-813`) and `isAloneAndUnlinked` reads all links
(`Entity.java:457-476`), so hide/remove follows links **and notes**. `HideOrShow` reads stereotype and tags, so T6
precedes T8. If T4a alone would need glue T4b deletes (cmde journal 9), land T4a+T4b as one commit and journal it.

## Operational readiness (auto-confirmed)

- **Observability:** N/A. A browser-safe library with no runtime service; the AST snapshot, the survey, the goldens,
  the DOT-parity gates and the authored gates are the instruments.
- **Rollback:** Reversible. Revert the squash commit (or reset to a per-task commit under `cuca-model-class/pre-squash`).
  No data, schema or published API change; `dist/*.d.ts` is checked unchanged.
- **Scalability:** per parse, one `Quark` and one `Entity` per element (`Plasma` lookups are map reads, cheaper than
  today's linear `countByName` scans over `classifiers`). No module-level cache: one `ClassDiagram` per page per
  `parseClass` call.
- **On-call / failure modes:** (1) a creation tick shifts and every later `ent`/`lnk`/`cluster` uid moves: the snapshot
  shows the first differing `creationIndex`; (2) a dotted, scoped or reused endpoint resolves to another entity: the
  snapshot shows the relationship endpoint, the DOT-parity gate the edge; (3) a hidden/removed answer or a member
  portion changes: the snapshot's `derived` section; (4) a `{{ }}` embed shares a diagram: a unit test renders a note
  embedding a class diagram and checks both uid sequences (T4a).
- **Backwards compatibility:** no public contract moves.

## Pre-flight (planning, 2026-12-03, base `f58a10e41`)

- [x] Every Modify file in every write-set exists (62 class files, `description-skin-param.ts`, `layering.test.ts`,
      the two authored gates, the pin, the catalog, the measurement scripts); every Create file's parent directory
      exists (`src/core/` for `objectdiagram/`, `tests/unit/core/`, `tests/unit/class/`, `tests/helpers/`,
      `plans/cuca-model-class/` for `measurements/`). `DescriptionSkinParam` is already exported.
- [x] `npm test -- --maxWorkers=4` green at `f58a10e41`: 2424 test files passed, 1 skipped; 52,060 tests passed,
      5 expected-fail, 7 skipped, 6 todo; coverage 97.01 / 92.53 / 97.53 / 98.05.
- [x] `npm run lint` clean (exit 0).
- [x] `--branch feature/parity-queue` is checked out; the brief creates no other branch.
- [x] Working tree clean apart from this brief, `.agent-notes/cmc-plan.md` and `.plan-mission-progress.md` (deleted at
      hand-off).
- [x] Every task spec carries an observability line and a rollback classification.
- [x] No Irreversible change: nothing to acknowledge.
- [x] The PlantUML diagram renders through `scripts/oracle-render.sh` with no error page.
- `typecheck`, `build` and `format:check` were not run at planning; T0 runs them on the base.
