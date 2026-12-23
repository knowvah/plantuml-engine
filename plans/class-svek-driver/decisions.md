# Decisions (csd)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #336 --branch feature/parity-queue` on 2026-12-22 at `ebdeed9bb`. Nobody
confirmed these. Each records the rejected options and the evidence, so the user can audit it.

Java lines below are at the **oracle pin** `1b659af4e` (D9).

### D1: One mission, staged: core gaps, model gaps, the move, members, pin

**Decision.** Batch 2 ports what core lacks, batch 3 feeds core the model upstream's commands build, batch 4 moves the
layout and the lines, batch 5 closes the members, batch 6 pins it. Nothing in batches 2 and 3 changes which driver class
uses, so a halt leaves a consistent tree.

**Rejected.** *Two missions (layout, then lines):* the pinned forks are read by both halves (`class-kal-overlap.ts`
moves line ends that the renderer draws, `class-svek-pass0.ts` carries draw state into the layout), so the done-when
only holds after both. *Class and object apart:* one plugin and one parser serve both.

**Evidence.** `measurements/spike-core-dot.mts` fed class's parsed diagrams to the core driver and compared the DOT and
the solved layout with class's own: of 2,526 inputs, 1,570 equal, 684 have no graph (degenerate), 102 never reach
class's svek layout, 170 differ. Every difference has a named row in [gaps.md](gaps.md).

### D2: Class's leaf images reach core through `leafImageOf` until #303, the degenerate leaf included

**Decision.** A new `class-leaf-image.ts` answers the existing seam (`svek-driver-seams.ts`) with each leaf's size,
shape, shield, ports and magnetic border from class's own sizers, as `description-leaf-image.ts` does. The size must be
computed when core asks: core sets `paramSameClassWidth` just before it builds an image
(`GraphvizImageBuilder.java:424-427`), and `EntityImageClass` reads it and `getKalWidth`.

**Rejected.** *Port `EntityImageClass` and its siblings into core now:* #303's work, blocked by #222.

### D3: Core lays out and draws the lines; class's renderer keeps nodes, clusters and notes as strings

**Decision.** As ssd D3 and dsd D3, with one addition: class's document is joined strings, not a `UGraphic`. The lines
draw through core `drawEdges` into a klimt fragment (`renderDrawableToFragment`,
`src/core/klimt/document-shell-fragment.ts:218`), whose body goes where `renderClass` pushes its lines today and whose
defs join `mergeFragmentDefs`. Class already splices `renderer-usymbol-entity.ts` this way.

- **Scale.** Class scales its geometry (`scaleClassGeometry`). A solved core pass is not geometry, so the fragment takes
  the same factor as its `scale` option, which is how the jar scales (`TextBlockExporter.java:316-318`).
- **`newpage`.** Each page is its own core diagram and pass. The renderer draws each page's lines at that page's `y`.

**Rejected.** *Scale the solved points and rebuild `SvekEdgeInput`:* a second scaling of texts, strokes and extremities,
which is the fork this step removes. *Move class's renderer to `UGraphic` now:* that is #302/#303/#304.

### D4: The pass extent is class's ink for leaves and clusters, plus core's walk of the lines

**Decision.** `minMaxOf` returns the union of class's own ink functions (`layout-ink-extent.ts`, `class-ink-*.ts`) over
the read-back leaves, clusters and notes, and `runInkWalk` over `drawEdges(…, respectHidden = false)`. The one-time
`moveDelta` stays in core `SvekResult#calculateDimension` (`SvekResult.java:128-133`). Class passes `svekFrame: true`.

**Rejected.** *Keep `class-ink-dot-path.ts` and `class-ink-note.ts` for the lines:* both are pinned `SvekEdge` forks.
*Core's own walk for everything:* the leaf and cluster images cannot draw in core yet.

### D5: Kal, roles, link constraints and group inheritance become core classes; the two passes become object state

**Decision.** They are ported under upstream names: `Kal`, `LineOfSegments`, `RoleLabels#create`,
`LinkConstraint#drawMe`, `EntityImageProtected#drawUntranslated`, `ClusterHeader`'s icon and legend.
`class-svek-pass0.ts` emulates state that upstream keeps on `SvekEdge.dotPathInit` and `LinkConstraint.x1..y2` between
the ink walk and the draw. On core objects that state is simply kept, so the file retires.

**Consequence.** The walk and the draw must each run **exactly once** per pass, in that order. T13 tests it.

### D6: ELK keeps its own engine path (#305) but stops reading files that retire

**Decision.** As dsd D7. `class-elk-adapter.ts` and `class-elk-layout.ts` read `class-dot-clusters`, `class-dot-edges`,
`class-magma` and `class-shield-helpers`. They answer `ElkDiagramAdapter` from the core `CucaDiagram` instead. Which
engine runs, its options and its drawing do not change. Smetana (`!pragma layout smetana`) stays on dot-engine with its
own leaf order and its links without markup, as ruled on 2026-08-09.

**Rejected.** *Move those files under an ELK name:* that hides the forks from the pin instead of removing them.

### D7: Every uid and phantom group comes from the core diagram

**Decision.** As dsd D8. `CucaDiagram.java:464` builds the phantom groups before it chooses a maker, and
`checkFinalError` adds magma links first; both tick the uid counter. `renderer-uid.ts`'s emulation, `class-magma.ts` and
`class-creation-order.ts` go.

### D8: Members: #199, #332, #254 and #329 (class halves) close here; #270 does not

- #199: core's label and quantifier blocks (`svek-edge-texts.ts`) draw the artwork class measures as text.
- #254: core builds labels in `SIMPLE_LINE` (`SvekEdge.java`, `svek-edge-texts.ts`).
- #332: the cluster title is read from the group entity's display (`CucaDiagram.java#gotoGroup`).
- #329: `!pragma kermor` reaches the core `Pragma`, and class takes the KERMOR branch
  (`CommandFactoryNoteOnEntity.java:337-340`). Core `drawKermorNotes` draws the note. The class *cluster* under KERMOR is
  #302's: if a probe's remaining diffs are all in the cluster, pin the row at that count and say so on #329.
- #270 closes through #304. Its copy goes here (D10), so its probes should reach 0: record that on the issue.

### D9: The Java is read at the oracle pin

**Decision.** `git -C ~/git/knowvah/plantuml show 1b659af4e:src/main/java/<path>`. `oracle/pin.json` moved from
`b066ee08c` to this sha on 2026-12-14, after dsd was planned. Line numbers in core's comments and in the dsd brief may be
the old pin's: re-read before you quote one. `HorizontalLinkOrder`, `PortoutRanking` and the `newrank` retry exist at the
pin and are already in core.

### D10: The opale choice comes from core

**Decision.** Core `graphviz-image-builder-opale.ts` (`onlyOneLink`, `isOpalisable`, `GraphvizImageBuilder.java:132, 367`)
decides which notes are opale. `note-freestanding.ts`, `note-hidden.ts` and `renderer-note-connector.ts` go. Class keeps
drawing the note's body and its opale outline until #304.

### D11: The seam and structure from sdc, ssd and dsd stand

`layoutGraph(DotInputGraph)` stays the one dot-engine seam. Upstream file names, overflow in kebab-case siblings.
`src/core/` never imports `src/diagrams/`. No module-scoped state. `dist/*.d.ts` does not move. The driver mutates the
diagram (an empty package is muted to a leaf), so read the name map before the layout and lay each parse out once.

## Operational readiness (auto-confirmed)

- **Observability:** N/A. This is a browser-safe library with no runtime service. The instruments are the snapshot, the
  DOT-parity gates (799 goldens), the SVG goldens, the authored gates and the survey.
- **Rollback:** Reversible. Revert the squash commit, or reset to `class-svek-driver/pre-squash`. No data, schema or
  published API changes.
- **Scalability:** one `layoutGraph` call per page, as today. No module-level cache.
- **Failure modes:**
  1. A node or line emitted in another order moves ids and the graph: the DOT gate and the snapshot name the first one.
  2. A pass drawn twice moves its Kal boxes twice (D5): T13 renders one geometry twice.
  3. An embedded `{{ }}` re-enters the maker: T12 renders a class that embeds a class.
- **Backwards compatibility:** no public contract moves.
