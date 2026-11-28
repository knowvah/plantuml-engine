# Decisions (cms)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #299 --branch feature/parity-queue` on 2026-11-28. Nobody confirmed these;
each records the rejected options and the evidence so the user can audit it.

### D1: This mission is step 1 of the umbrella plus the state move

**Decision.** Check that core ports every class and method of this layer that state reaches, and port whatever is
missing (step 1). Then move state onto the core model (the first engine move). At exit, file one step issue for
description (members #272, #273), then one for class (#203, #277), in that order (T11).

**Rejected.**
- *The whole umbrella in one mission.* #299's "How" (user ruling 2026-11-26): "Move the engines onto the core classes one
  at a time, state, then description, then class, each step its own mission with a full survey."
- *Step 1 alone.* The issue's port status says every class is already ported. The survey confirms it for state: each
  `diagram.*` call in `statediagram/command/*.java` exists in core, except the seven methods that live on
  `StateDiagram.java` itself (README starting state). A core-only mission would have nothing to do.

**Evidence.** `grep -ohE "diagram\.[a-zA-Z0-9]+\(" statediagram/command/*.java`; `ensureParentState` is
`StateDiagram.java:268-280`, not `CucaDiagram`. `hideOrShowStereotype` (`CommandHideShowByGender.java:174`) reaches
only `SequenceDiagram.java:617`.

**Trap.** The driver relabels #299 `queue:on-branch` when this mission lands, and its members stay `queue:held`. T11
files the description and class step issues so they are not forgotten. Under the driver's filing rules
(`.claude/mission-driver.sh:70`) an issue whose mechanism belongs to an open umbrella is `queue:held` with
`Blocked by #299.`, as the style step issues #306-#308 were.

### D2: `StateDiagram` lives beside the engine, with the smallest skin param the model reaches

**Decision.** Port `StateDiagram.java` into `src/diagrams/state/StateDiagram.ts` as `export class StateDiagram extends
CucaDiagram`, method for method, like `src/diagrams/activity-legacy/ActivityDiagram.ts:42` and
`src/diagrams/cheneer/ChenEerDiagram.ts:41`. A factory function builds it once per `parseState` call. Never keep it in
module scope: a `{{ }}` embed of the same engine re-enters the parser (`.agent-notes/cuts-plan.md`).

`CucaDiagram#createLeaf`/`createGroup` call `getSkinParam().getCurrentStyleBuilder()` and `bodyFactoryCreate*`
(`CucaDiagram.ts:249-272`). T1 lists every `ISkinParam` member the model reaches while parsing the state fixtures. If
none of them depends on a `skinparam` or `<style>` value, pass a `SkinParamFresh` (`src/core/skin/SkinParamFresh.ts`).
If one does, build it from the source's style dispatch the way `ActivityDiagramFactory.ts:244-249` does, holding only
the members reached. Journal the list either way. Nothing downstream reads the entity's style builder in this mission;
#306 (style step 2) will.

**Rejected.** *`StateDiagram` in `src/core/`:* upstream keeps it in `statediagram/`, and every engine diagram in the port
lives in its engine directory. *A full state `SkinParam` copy now:* a fourth 300-line engine copy
(`activity-legacy-skin-param.ts`, `cheneer-skin-param.ts`, `wire-skin-param.ts`) for members nothing reads yet.

### D3: The model moves; `StateDiagramAST` becomes its projection until the svek umbrellas land

**Decision.** After the three passes, `state-ast-from-diagram.ts` builds the `StateDiagramAST` that `layout.ts` reads:
the state tree from the diagram's groups and leaves in quark order, each region from its `CONCURRENT_STATE` group,
kinds from `LeafType`/`GroupType`, transitions from `getLinks()`, and hidden/removed flags from `Entity#isHidden`,
`CucaDiagram#isRemoved`. Each projected `State` carries `entity: Entity` and each `Transition` carries `link: Link`.
Layout and render keep reading the AST. When #301/#303 move layout onto core svek and entity images, the projection
goes.

**Rejected.**
- *Rewrite layout and render to read entities directly.* That is the svek driver and entity images (#301, #303), whose
  core ports do not exist yet (`GraphvizImageBuilder`, `CucaDiagramFileMakerSvek`, `DotStringFactory`, `SvekNode`;
  `.agent-notes/cuca-remirror-root-cause-2026-11.md`). Doing it here would merge three umbrellas into one diff.
- *Keep `ParseState` and mirror each change into a core diagram.* Two live models is the structural divergence
  CLAUDE.md calls the bug.

### D4: An AST snapshot proves each step changes nothing

**Decision.** T2 writes `plans/cuca-model-state/measurements/ast-snapshot.mts`. `capture <dir>` runs `parseState` on
every `in.puml` under `test-results/dot-cache/state/` and every `.puml` under `tests/fixtures/` whose block routes to
the state engine, and writes one stable JSON per input: `Map`/`Set` as sorted arrays, class instances as their own
fields, and the new `entity`/`link` back-pointers dropped. `compare <dir>` re-runs and lists every input whose JSON
differs, with the first differing path. T2 captures once, before any parser change. Every task from T3 on must compare
clean, or journal each difference with upstream `file:line` and a survey showing the row moves toward the jar. The
batch-close survey covers the inputs the snapshot cannot see (a state block embedded in another engine).

**Rejected.** *A committed vitest snapshot:* hundreds of large JSON files for a transitional check; the survey, the
goldens and the unit tests are the permanent guard. *Survey only:* 16 minutes per run and blind to AST fields that
render the same today (creation ticks that a later fix would expose).

### D5: Link scope is a projection-side record, never a field on core `Link`

**Decision.** The old parser files a transition in the scope that was current when its line ran
(`state-link-add.ts:71`, `currentScope(ps).transitions.push(t)`), and `layout.ts` draws inner transitions inside their
composite. Upstream's `Link` has no such field. `StateDiagram` records `getCurrentGroup()` per link at the one
`addLink` chokepoint in a `Map<Link, Entity>` it owns, documented as transitional (removed with D3's projection), and
the projection reads it. The same applies to the region cursor if T3c needs it. Never add a field to
`src/core/abel/Link.ts` for this.

**Rejected.** *Recompute scope from the endpoints' common ancestor:* that is a different rule from the one the 297
conformant rows were built on, so it would move rows; if upstream's svek uses such a rule, that change belongs to #301.

### D6: The order of moves

**Decision.** Identity and hierarchy first (T3a quarks, leaves, groups, the shared creation counter; T3b pseudostates;
T3c concurrent regions), then links (T4), then hide/remove (T5, with member #274 in T6), then entity attributes, json
and notes (T7a, T7b, T8), then the downstream Entity-method helpers (T9) and the deletion of the copies (T10). Each
step keeps the AST snapshot clean, so each commit is green and revertible.

**Why this order.** Everything after T3 needs entities to exist; hide/remove (`CucaDiagram#isHidden`,
`isRemoved`, `Entity.java:429-441`) needs links (`isNoteWithSingleLinkAttachedTo`, `isAloneAndUnlinked`); the
downstream helpers need the `entity` back-pointer the projection adds in T3a.

**Amendment 2026-11-28 (execution, after T4).** T5 runs after T8, not before T7a. Core `CucaDiagram#isHidden`/
`isRemoved` follow `isNoteWithSingleLinkAttachedTo` (`CucaDiagram.java:793-813`) and `Entity#isAloneAndUnlinked`
(`Entity.java:457-476`) over the diagram's links, and the links that matter there are the attached notes' links,
which exist only once notes are `NOTE` entities (T8). Run before T8, T5 would have to keep the old fold for notes
beside the core one for states, and `remove @unlinked` would read a state whose only link is a note as unlinked.
Order now: T4, T7a, T7b, T8, T5, T6, T9, T10. Each step still keeps the AST snapshot clean. The rationale above
("hide/remove needs links") stands; it needs the note links too. Batches 3 and 4 close together after T6.

**The creation counter.** Upstream ticks one counter (`CucaDiagram#cpt1`) for every entity and every link. In T3a,
before the first entity is created through core, make the parser's `nextCreationIndex` read and advance the diagram's
counter, so entities created through core and records still created the old way share one sequence. T4 removes the
last old-way tick (the `getInv` double tick at `state-link-add.ts:47`, which core `Link#getInv` then burns itself).

## Operational readiness (auto-confirmed)

- **Observability:** N/A. A browser-safe library with no runtime service; the AST snapshot, the survey, the goldens and
  the authored gates are the instruments.
- **Rollback:** Reversible. Revert the squash commit (or reset to `cuca-model-state/pre-squash~N`). No data, schema or
  published API change; `dist/*.d.ts` is checked unchanged.
- **Scalability:** per parse, the core model costs one `Quark` and one `Entity` per state (`Plasma` lookups are map
  reads, `Plasma.ts`). The old parser already built one `State` per state, so the order of cost does not change. No
  module-level cache: one `StateDiagram` per `parseState` call.
- **On-call / failure modes:** (1) a creation tick shifts and every later `ent`/`lnk` uid moves: the AST snapshot shows
  the first differing `creationIndex`; (2) a transition lands in another scope: the snapshot and the DOT-parity gate
  catch it; (3) a nested `{{ }}` state render shares a diagram: a unit test renders a state note embedding a state
  diagram and checks both uid sequences (T3a).
- **Backwards compatibility:** no public contract moves.

## Pre-flight (planning, 2026-11-28, base `92e7252b4`)

- [x] Every Modify file in every write-set exists; every Create file's parent directory exists (29 state files, 4 unit
      tests, `tests/fixtures/hidden-note-host/hnh-state-host-in-hidden-composite.puml`, the fork pin and its script).
- [x] `npm test -- --maxWorkers=4` green at `92e7252b4`: 2389 test files passed, 1 skipped; 51,719 tests passed,
      5 expected-fail, 7 skipped, 6 todo; coverage 97.00 / 92.60 / 97.51 / 98.04.
- [x] `npm run lint` clean (exit 0).
- [x] `--branch feature/parity-queue` is checked out; the brief creates no other branch.
- [x] Working tree clean apart from this brief and `.plan-mission-progress.md` (deleted at hand-off).
- [x] Every task spec carries an observability line and a rollback classification.
- [x] No Irreversible change: nothing to acknowledge.
- [x] Both PlantUML diagrams render through `scripts/oracle-render.sh` with no error page.
- `test-results/dot-cache/state` holds 299 cached rows (T2's snapshot input).
- `typecheck`, `build` and `format:check` were not run at planning; T0 runs them on the base.
