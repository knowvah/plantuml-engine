# Decisions (sdc)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #301 --branch feature/parity-queue` on 2026-12-04. Nobody confirmed these;
each records the rejected options and the evidence so the user can audit it.

### D1: This mission is step 1 of the umbrella, proven on legacy activity and Chen EER

**Decision.** Port the classes of this layer that core lacks into `src/core/` (step 1 of #301's "How"). Their first
consumers are the two engines already built on core `Entity`/`Link`, core entity images and core `Cluster`/
`ClusterHeader`: legacy activity, then Chen EER. Both move onto the core driver here and lose their copies. At exit,
file one step issue each for state, description and class, in that order (T12), which is the ruling's order for the
engine moves.

**Rejected.**
- *Step 1 plus the state move* (the #299 precedent, `plans/cuca-model-state/decisions.md` D1). There, core already
  held the whole layer, so step 1 was a check. Here four classes are missing (`GraphvizImageBuilder` 471 Java lines,
  `DotStringFactory` 690, `SvekNode` 513, `CucaDiagramFileMakerSvek` 116, plus `DotData` 182 and the real
  `Bibliotekon` 221). When core lacked a whole engine, the #222 precedent made step 1 its own mission
  (`plans/style-index-engine/decisions.md` D1). State also reaches this layer through images and clusters that are
  not on core yet (#302, #303): its leaves are sized by `state-sizing*.ts`, its composites by `state-composite-*.ts`.
  Built against state first, the core driver could only be fed through adapters, and its fidelity at the image
  boundary could not be checked.
- *Step 1 with no consumer.* Code no engine reaches proves nothing about its callers
  (`.claude/memory/no-op-seam-gate-cannot-see-consumers.md`), and it would leave the five copies standing.

**Evidence.**
- `src/diagrams/activity-legacy/activity-legacy-dot.ts:1-14` and `src/diagrams/cheneer/cheneer-dot.ts:9-10` already
  port `GraphvizImageBuilder#buildImage` (`:157-256`, `:345-405`, `:424-451`) over core `Entity`, `GeneralImageBuilder`,
  `ClusterHeader` and `Cluster#getSpecialPointId`.
- The two engines duplicate each other: `activity-legacy-links.ts` = `cheneer-links.ts` (`CucaDiagramFileMakerSvek.java:90-114`),
  `activity-legacy-spacing.ts` ≈ `cheneer-spacing.ts` (`DotStringFactory.java:92-133`, `SvekEdge.java:1152-1203`),
  `activity-legacy-edge-text.ts` ≈ `cheneer-edge-text.ts` (`SvekEdge.java:223-361`).
- Their gates are strong: 225 + 66 DOT goldens (`tests/oracle/{activity-legacy,cheneer}-dot-parity.test.ts`) and the
  `svg-activity-legacy`/`svg-cheneer` SVG goldens.
- #301 itself asks for these two to move "so one remains". It calls that "a later step", but the ruling it quotes
  (2026-11-26, "How" item 2) orders only state, description and class, and that order is kept.

**Trap.** The driver relabels #301 `queue:on-branch` when this mission lands, and its members stay `queue:held`.
T12 files the three step issues (`queue:held`, `Blocked by #301.`) so they are not forgotten, as #310/#311 were filed
for #299.

### D2: `layoutGraph(DotInputGraph)` stays the one dot-engine seam; `DotStringFactory` builds and reads it

**Decision.** `DotStringFactory#createDotString` produces the `DotInputGraph` (the port's form of the DOT string),
`getSvg` hands it to `layoutGraph`, and `solve` reads the `DotLayoutResult` back into `SvekNode#moveSvek`,
`SvekEdge#solveLine` and the clusters, using the existing jar-faithful read (`graph-layout-svek-read.ts`). The
DOT-text emitter (`svek-dot-emit.ts`) stays the parity gates' view of the same graph. Neither the seam nor its types
change.

**Rejected.**
- *Emit DOT text, run `renderSvg`, and parse the SVG the way `solve` does* (`DotStringFactory.java:393-493`). That
  rewrites the seam for every graph engine (json, dot, wire, sequence-free families), unhooks every DOT-parity gate
  (they observe `DotInputGraph` through `setLayoutInputObserver`, `graph-layout.ts`), and changes no output: the read is
  already the jar's (DIVERGENCES.md, "Edge geometry … RETIRED (lgm-T0b, 2026-10-08)").
- *Rename the existing seam modules after the upstream classes.* That is a refactor, not a port (CLAUDE.md: "Do not
  refactor while porting").

**Evidence.** Upstream's own browser build keeps `DotStringFactory`/`GraphvizImageBuilder` as they are and swaps only
the executor inside `getSvg` (`DotStringFactory.java:317-331`, `GraphVizEngineJs.renderDotToSvg`; maker chosen at
`net/atmp/CucaDiagram.java:475`). `layoutGraph` is the port's equivalent of that one swap point
(`src/core/graph-layout.ts:1-9`, "the single graph-layout chokepoint"; its types were frozen by `plans/burn-graphviz-engines/decisions.md` D4).

### D3: Upstream names and files; split only where the complexity hook forces it

**Decision.** One file per upstream class under its upstream name: `src/core/svek/{GraphvizImageBuilder,
CucaDiagramFileMakerSvek,DotStringFactory,SvekNode,Bibliotekon,GroupMakerActivity}.ts`,
`src/core/dot/{DotData,CucaDiagramSimplifierActivity}.ts`. When the 500-line or 30-NLOC limit forces a split, the
overflow goes in a kebab-case sibling named after what it holds (`svek-node-shape.ts`, `dot-string-factory-solve.ts`).
`SvekEdge.ts` is already 585 lines, so the construction half goes in siblings (`svek-edge-texts.ts`,
`svek-edge-dot-line.ts`, `svek-edge-solve.ts`), and the existing class gains only the constructor wiring that the hook
allows. `SvekResult.ts` gains the class beside its constants. `src/core/abel/Bibliotekon.ts` (the stub, which its own
header says moves "with the svek assembly port") is deleted, and `Link`/`LinkBase` import the real class.

**Rejected.** *Grow `SvekEdge.ts`:* the hook blocks it. *One `svek-driver.ts` holding everything:* upstream names are
the contract (CLAUDE.md, "Preserve upstream names").

### D4: A snapshot of SVG and DOT input proves each step changes nothing

**Decision.** T1 writes `plans/svek-driver-core/measurements/svek-snapshot.mts`. `capture <dir>` renders every input
routed to legacy activity, Chen EER, state, description (component/usecase) and class, the way the survey renders a
row (deterministic measurer, jar-compatible style input, the survey asset store), and stores per input the SVG and
every `DotInputGraph` handed to `layoutGraph` (`setLayoutInputObserver`), as stable JSON. `compare <dir> [--engines
a,b]` re-renders and prints one `DIFF` line per input with the first differing path, a total per engine, and exits 1
on any difference. Inputs: the DOT goldens' `input.puml` under `oracle/goldens/<engine>/`, the cached corpus
`test-results/dot-cache/<type>/*/in.puml`, and every `.puml` under `tests/fixtures/` whose first block routes to one
of the five engines. Each task from T3 on compares the two moving engines; each batch close compares all five.

**Rejected.** *The survey alone:* 16 minutes and blind to DOT inputs that a later gate would read. *A committed vitest
snapshot:* thousands of large files for a transitional check; the goldens and survey are the permanent guard.

### D5: The simplifier and the group maker move into core, as upstream's `dot/` and `svek/` keep them

**Decision.** `CucaDiagramFileMakerSvek#getTextBlock` dispatches on the diagram type to
`CucaDiagramSimplifierActivity` or `CucaDiagramSimplifierState` (`CucaDiagramFileMakerSvek.java:66-69`). Core cannot
import `src/diagrams/`, so `CucaDiagramSimplifierActivity` moves to `src/core/dot/` and `GroupMakerActivity` to
`src/core/svek/`, typed on core `CucaDiagram` as upstream types them (`GroupMakerActivity.java:89`,
`CucaDiagramSimplifierActivity.java:52`). The `STATE` branch throws `unported: CucaDiagramSimplifierState (state step
of #301)` until the state step ports it. No engine reaches it this mission: state does not call the maker yet.

**Rejected.** *A simplifier callback the engine passes in:* a seam upstream does not have (a structural divergence).
*Keep the maker engine-local:* then there is no core maker.

**Halt if** either class reads an `ActivityDiagram`-only member that core `CucaDiagram` lacks and cannot gain from
upstream `CucaDiagram.java` (stop condition 4).

### D6: Leaf images come from core `GeneralImageBuilder`; no adapter this mission

**Decision.** `GraphvizImageBuilder#printEntityInternal` (`:386-402`) asks core `GeneralImageBuilder` for each leaf's
image, as upstream does. A leaf type core cannot yet build (class, description and state images, #303) throws
`unported: <LeafType> image (#303)`. Legacy activity and Chen EER reach only types core builds today; T2 lists them
and checks this. The adapter that will let state, description and class feed their own leaf sizes into the core
driver belongs to their step missions, which decide its shape against #303.

**Rejected.** *Design the adapter now:* no consumer this mission, and #303 may remove the need.

### D7: Shared drawing stays shared; class, description and state keep their pipelines

**Decision.** Only legacy activity and Chen EER switch drivers. Core files the other three already import
(`SvekEdge.ts` drawing half, `SvekResult.ts` constants, `Cluster.ts`, `abel/Link.ts`) may change only by addition or a
faithful fix, and the five-engine snapshot must stay clean. When a core class becomes available, class, description
and state files that cite it without importing it become pinned forks (the fork pin grows, journaled); their step
missions retire them.

### D8: Member issues close in the engine steps; #312 is not in this mission

**Decision.** No member closes here: #199, #254 (class), #201, #254 (state), #236, #252, #254, #278 (description) are
about engines that move later. The core `SvekEdge` text construction this mission ports (from
`activity-legacy-edge-text.ts`, which already uses `CreoleMode.SIMPLE_LINE` and the arrow style's `MaximumWidth`
before `maxMessageSize`, `SvekEdge.java:286-300`) is the path those members need. #312 (caller theme as `--theme`
config, `ReadFilterAddConfig`) is a preprocessing mechanism with no svek code, and its step 1 holds a question for the
maintainer ("if a `Theme` field has no style or skinparam equivalent, list it and ask"). It stays on #301 for its own
mission; T12 names it on the state and description step issues.

**Rejected.** *Fold #312 in:* it would merge two layers into one diff, and its open question could halt the svek work.

### The order of moves (D-order)

T1 snapshot, T2 survey, then the core classes from the leaves up (T3 `DotData`/`Bibliotekon`, T4 `SvekNode`, T5
`SvekEdge` construction, T6 `DotStringFactory`, T7 `GraphvizImageBuilder`, T8 `SvekResult`/maker/simplifier), then
legacy activity (T9a build, T9b solve and draw), then Chen EER (T10), then the fitness test (T11). Each core task is
unit-tested against values captured from the engine copy it will replace, so batch 3 swaps in a class already shown
equal.

## Operational readiness (auto-confirmed)

- **Observability:** N/A. A browser-safe library with no runtime service; the snapshot, the DOT-parity gates, the SVG
  goldens and the survey are the instruments.
- **Rollback:** Reversible. Revert the squash commit (or reset to `svek-driver-core/pre-squash~N`). No data, schema or
  published API change; `dist/*.d.ts` is checked unchanged.
- **Scalability:** the core driver does per diagram what the engine copies did (one node record per leaf, one edge per
  link, one `layoutGraph` call per pass); no module-level cache. One `DotStringFactory`/`Bibliotekon` per maker
  invocation, nested ones per autarkic group (`GroupMakerActivity`), as upstream.
- **On-call / failure modes:** (1) a node or edge emitted in another order moves every later `sh####` id and the
  graph: the snapshot's DOT section and the DOT-parity gates show the first moved element; (2) a nested group pass
  shares a `Bibliotekon` or `ColorSequence` with its parent: the snapshot shows inner-cluster ids moving, and a unit
  test renders a nested partition (T8); (3) a `{{ }}` embed re-enters the maker: no module-scoped state, checked by a
  unit test that renders a legacy activity note embedding another (T9b).
- **Backwards compatibility:** no public contract moves.

## Pre-flight (planning, 2026-12-04, base `16049e62d`)

- [x] Every Modify file in every write-set exists (40 checked: `src/core/abel/{Bibliotekon,Link,LinkBase}.ts`, the core
      svek files, 16 activity-legacy and 10 cheneer files, the fork pin, its script and helper, both DOT-parity tests, the two
      model harnesses); every Create file's parent directory exists (`src/core/dot/` is created under `src/core/`).
- [x] `npm test -- --maxWorkers=4` green at `16049e62d`: 2441 test files passed, 1 skipped; 52,230 tests passed,
      5 expected-fail, 7 skipped, 6 todo; coverage 97.01 / 92.52 / 97.57 / 98.06.
- [x] `npm run lint` clean (exit 0).
- [x] `--branch feature/parity-queue` is checked out; the brief creates no other branch.
- [x] Working tree clean apart from this brief, `.agent-notes/sdc-plan.md` and `.plan-mission-progress.md` (deleted at
      hand-off).
- [x] Every task spec carries an observability line and a rollback classification (via the task contract's
      "Every task" block and each batch file).
- [x] No Irreversible change: nothing to acknowledge.
- [x] Both PlantUML diagrams render through `scripts/oracle-render.sh` with no error page.
- [x] `prettier --check` passes on the brief.
- `typecheck`, `build` and `format:check` (whole tree) were not run at planning; T0 runs them on the base.
