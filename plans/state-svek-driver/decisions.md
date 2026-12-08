# Decisions (ssd)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #334 --branch feature/parity-queue` on 2026-12-07 at `d2dbfba4c`. Nobody
confirmed these. Each records the rejected options and the evidence, so the user can audit it.

### D1: One mission for the whole of step 2, staged flat, then composite

**Decision.** Port what core lacks for state (batch 2), move flat state diagrams onto the core driver (batch 3), then
composites (batch 4), then the members that are not already closed by the move (batch 5), then the fitness pin
(batch 6). Each batch closes green, so a halt leaves a consistent tree.

**Rejected.**
- *Two missions: flat now, composite later.* #334 defines one step. Its done-when, "the pinned row for this engine
  reaches 0", only holds once the composite pipeline is gone: `state-composite-autonom.ts`, `-pass-edges.ts`,
  `-drawn-rects.ts` and `-edge-label.ts` are 4 of the 13 pinned forks. CLAUDE.md lets only work that is "genuinely
  large AND separable, proven by measurement" be deferred, and nothing here has been measured yet.
- *Composite first.* Flat diagrams exercise the leaf seam (D2), the edges (D3) and the read-back on one pass, with no
  nested frames. The worked example went leaves-up too (`plans/svek-driver-core/decisions.md` "The order of moves").

**Evidence.** `layout.ts:443-444` already splits flat from composite with `hasAnyComposite`, so the flat move can land
while composites still take the old path. The pin is in `tests/architecture/svek-driver.test.ts` `STEP_COUNTS.state`.

### D2: State's leaf images reach the core driver through a port-only seam until #303

**Decision.** `SvekDriverSeams` gains an optional `leafImageOf(ent: Entity): IEntityImage | undefined`. The core
`GraphvizImageBuilder#printEntityInternal` consults it after `ent.getSvekImage()` (upstream's override) and before
core `GeneralImageBuilder`. State answers with a `StateLeafImage` adapter (`src/diagrams/state/state-leaf-image.ts`):
dimension, shape type, shield and overscan come from state's existing sizers (`measureState`, the note sizer,
`state-leaf-node.ts`'s shapes). Its `drawU` throws `unported: … (#303)`, because state's renderer draws leaves (D3).
The seam's doc names #303 as the issue that removes it. T2 lists, for each state leaf type, which answer it takes.

**Rejected.**
- *`Entity#overrideImage` on leaves.* Upstream allows it only on groups: `overrideImage` calls `checkGroup()`
  (`abel/Entity.java:400-401`), and `setSvekImage` on a leaf throws (`abel/Entity.java:313-317`).
- *Port state's images into core now.* That is #303's work, and #303 is blocked by #222: the images query styles
  through the style engine (#303 body, "Engine copies to retire"). Core does hold `EntityImageState`,
  `EntityImagePseudoState`, `EntityImageDeepHistory`, `EntityImageCircleStart`/`End`, `EntityImageBranch`,
  `EntityImageSynchroBar` and `EntityImageNote`. Their dimensions agreeing with state's sizers is a claim T2 measures.
  When a core image matches on every snapshot input, T2 may route that leaf type to core (prefer the core seam).
  This applies to `NOTE` in particular: core's opale fold (`graphviz-image-builder-opale.ts`) reads `EntityImageNote`.
- *A per-engine `GraphvizImageBuilder` subclass.* That is a structural fork of the very class this step unifies.

### D3: The core driver lays out; edges draw through core `SvekEdge`; nodes, clusters and notes stay in state's renderer

**Decision.** State's layout goes through `CucaDiagramFileMakerSvek` → `GraphvizImageBuilder` → `DotStringFactory`.
State builds its `StateGeometry` (nodes, clusters and notes) by reading the solved `Bibliotekon`: `SvekNode`
positions, `ClusterLayout` boxes, and nested `InnerStateAutonom`/`ConcurrentStates` images. Transitions draw through
core `edgeInputsOf`/`drawEdges` (`svek-result-edges.ts`), which use the `SvekEdge` drawing half, inside state's
per-link `<g>` wrapper (`renderer-group.ts`). Description already draws its edges through core `SvekEdge`
(`src/diagrams/description/renderer-edge.ts`). State's draw order reads `Bibliotekon#allCluster`/`allNodes`/`allLines`,
which retires `state-svek-draw-order.ts`.

**Rejected.**
- *Layout only, with state drawing its own transitions.* #201's done-when needs the drawn label to carry the emoji
  atom (`SvekEdge.java:286-299`). Its issue body says "the sizer and the drawer both need the atom". It would also
  keep a second edge-text path beside core's, which is the R1 root cause.
- *Draw everything through `SvekResult#drawU`.* That needs state leaf, cluster and note images with a real `drawU`:
  #303, #302 and #304, two of them blocked by #222.

### D4: A state pass's dimension comes from state's analytic extent until state images can draw

**Decision.** `SvekResult#calculateDimension` ink-walks `drawU` (`SvekResult.java:126-135`). State's leaf and cluster
images cannot draw yet (D3). So the driver seams gain an optional `minMaxOf(result)`, port-only and retired by
#302/#303. When present, `calculateDimension` uses it in place of the ink walk, and still performs the one-time
`moveDelta` (`SvekResult.java:133`). State answers it with its existing extent (`layout-ink-extent.ts`,
`layout-ink-transition.ts`) over the geometry read back from that result. That one answer then reaches the document
size and every `InnerStateAutonom`/`ConcurrentStates` child image (`InnerStateAutonom.java:186-197`). The executor may
use an equivalent single seam instead, such as a state-supplied `inkWalk`, if it is shown to give the same numbers;
journal the choice.

**Rejected.**
- *Ink-rectangle `drawU`s on the adapters.* The cluster half would need core `Cluster#drawU` for state groups, whose
  `ClusterHeader` `STATE` signature is unported (`src/core/svek/ClusterHeader.ts:7`; #302).
- *Keep state's `SvekResult` copies.* They are pinned forks (`state-hidden.ts`, `state-composite-drawn-rects.ts`), so
  the done-when would fail.

### D5: `CucaDiagramSimplifierState`, `GroupMakerState`, `InnerStateAutonom` and `ConcurrentStates` move into core under their upstream names

**Decision.** `src/core/dot/CucaDiagramSimplifierState.ts`, `src/core/svek/GroupMakerState.ts`,
`src/core/svek/InnerStateAutonom.ts` and `src/core/svek/ConcurrentStates.ts`, ported whole, `drawU` included. The core
`EntityImageStateCommon` already exposes the style queries they read (`EntityImageStateCommon.java` →
`src/core/svek/image/EntityImageStateCommon.ts`). `CucaDiagramFileMakerSvek#getTextBlock`'s `STATE` arm calls the
simplifier (`CucaDiagramFileMakerSvek.java:66-69`). `GroupMakerState` passes the seams (D2, D4) to its nested
builders. `printEntityInternal` accepts the two new images as overrides. State's `state-composite-sizing.ts`
(`InnerStateAutonom`/`ConcurrentStates` copies) retires once the core classes answer the same dimensions.

**Rejected.** *A state-local group maker:* upstream keeps it in `svek/` beside `GroupMakerActivity`, which sdc D5
already moved into core.

**Halt if** either class reads a member that core `CucaDiagram`/`Entity` lacks and cannot gain from upstream
(stop condition 4).

### D6: The `note on link` merge is re-mirrored in core, and state's fork retires

**Decision.** Core `svek-edge-texts.ts` builds `labelText` as upstream does: `TextBlockUtils.mergeLR`/`mergeTB` of
the `EntityImageNoteLink` block and the label (`SvekEdge.java:308-326`), with `divideLabelWidthByTwo` for the
`HALF_*` strategies. This replaces the copied `computeMergedLabelBox`. The move must keep legacy activity and Chen EER
snapshots at 0, or move them toward the jar (journaled). `state-link-note-merge.ts` retires.

**Rejected.** *Keep `computeMergedLabelBox`:* sdc journal row 8 deferred it to this step by name.

### D7: Members. #201, #254 (state half), #275 and #329 (state half plus the core arms) close here. #312 does not

**Decision.**
- #201 and #254 follow from D3: the label is built once, in `SIMPLE_LINE`, by core `svek-edge-texts.ts`.
- #275: the note-on-entity code comes from `diagram.getUniqueSequence("GMN")`
  (`CommandFactoryNoteOnEntity.java:342`, `net/atmp/CucaDiagram.java:759-761`), replacing `__note_N`
  (`state-notes.ts:128`).
- #329: port core `Entity#addNote`/`getNotes(Position)` (`abel/Entity.java:139-151`), the KERMOR parse branch
  (`CommandFactoryNoteOnEntity.java:337-340`) in state's note command, the cluster note colours and DOT
  (`ClusterDotStringKermor.java:168-170`), and the `solve` arm (`DotStringFactory.java:468-478`). State draws the
  notes at TOP/BOTTOM of its cluster (`Cluster.java:316-319`, `getCucaNote` `:415`).
- The description and class halves of #254 and #329 are #335's and #336's.
- #312 stays out (sdc D8).

### D8: The ELK and Smetana pragmas are untouched (#305)

State has no ELK branch today (`grep -i elk src/diagrams/state` finds only a parser comment at
`state-commands.ts:171`). The maker gains none. Upstream's choice at `net/atmp/CucaDiagram.java:475-479` is #305's.

### D9: The seam and structure from sdc stand

`layoutGraph(DotInputGraph)` stays the one dot-engine seam (sdc D2). Upstream file names are used, with overflow in
kebab-case siblings (sdc D3). `src/core/` never imports `src/diagrams/` (sdc D5). There is no module-scoped state.
`dist/*.d.ts` does not move.

## Operational readiness (auto-confirmed)

- **Observability:** N/A. This is a browser-safe library with no runtime service. The instruments are the snapshot
  (`plans/svek-driver-core/measurements/svek-snapshot.mts`), the state DOT-parity gate (269 goldens plus three
  backlogs), the SVG goldens, the authored gates and the survey.
- **Rollback:** Reversible. Revert the squash commit, or reset to `state-svek-driver/pre-squash~N`. There is no data,
  schema or published API change.
- **Scalability:** one `layoutGraph` call per pass, as today: autonom composites nest one pass each
  (`GroupMakerState`). No module-level cache.
- **Failure modes:**
  1. A node or edge emitted in a different order moves every later id and the graph. The state DOT-parity gate and the
     snapshot's DOT section name the first moved element.
  2. A nested pass read in the wrong frame draws a composite's children offset by the parent's `moveDelta`. Unit
     tests on a nested autonom and a concurrent state check the absolute positions (T10b, T10c).
  3. An embedded `{{ }}` re-enters the maker. There is no module-scoped state, and a unit test renders a state note
     embedding a state diagram (T8).
- **Backwards compatibility:** no public contract moves.

## Pre-flight

Recorded in [README.md](README.md#pre-flight-planning-2026-12-07-base-d2dbfba4c).
