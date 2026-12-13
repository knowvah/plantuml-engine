# Decisions (dsd)

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #335 --branch feature/parity-queue` on 2026-12-12 at `fecaeab4c`. Nobody
confirmed these. Each records the rejected options and the evidence, so the user can audit it.

Java lines below are at the **oracle pin** `b066ee08c` (D11).

### D1: One mission, staged: core gaps, model gaps, the move, members, pin

**Decision.** Batch 2 ports what core lacks, batch 3 feeds core the model upstream's commands build, batch 4 moves the
layout and the edges, batch 5 closes the members, batch 6 pins it. Nothing in batches 2 and 3 changes which driver
description uses, so a halt leaves a consistent tree.

**Rejected.** *Two missions (layout, then edges):* the six pinned forks are read by both halves
(`layout-helpers-types.ts` is imported by `renderer-edge.ts`), so the done-when only holds after both.

**Evidence.** `measurements/spike-core-dot.mts` fed description's parsed diagrams to the core driver on 2026-12-12 and
compared the DOT with description's own: of 1,294 inputs, 913 equal, 148 have no graph (degenerate), 41 never reach
description's layout, 192 differ. Every difference has a named gap in [gaps.md](gaps.md).

### D2: Description's leaf images reach core through `leafImageOf` until #303, the degenerate leaf included

**Decision.** `description-leaf-image.ts` answers the existing seam (`svek-driver-seams.ts`) with each leaf's size,
shape, shield and ports from description's own sizers. `GraphvizImageBuilder#degenerated` also asks the seam before
`createEntityImageBlock` (`GraphvizImageBuilder.java:213-221` builds that same image).

**Rejected.**
- *Port the images into core now:* #303's work, blocked by #222.
- *Keep `degenerateSingleLeaf` in description:* 148 inputs would bypass the driver, so the maker would not be the one
  layout path.

### D3: Core lays out; lines draw through core `drawEdges`; nodes, clusters and notes stay in description's renderer

**Decision.** As ssd D3. `layoutDescription` calls `CucaDiagramFileMakerSvek#getTextBlock`, reads the solved
`Bibliotekon` back into `DescriptionGeometry`, and keeps the live pass for `edgeInputsOf`/`drawEdges`
(`svek-result-edges.ts`). The entity-name map is read **before** layout, because the driver mutes empty groups.

**Rejected.** *Keep `renderer-edge.ts`'s own `SvekEdgeInput` builder:* it is a second edge-text path, the R1 root cause
of #252 and #254.

### D4: The pass extent comes from description's ink walk through `minMaxOf` until #302/#303

**Decision.** `minMaxOf` answers with `layout-ink-shift.ts`'s walk over the read-back geometry. The one-time
`moveDelta` stays in core `SvekResult#calculateDimension` (`SvekResult.java:126-135`).

**Rejected.** *Core's own walk:* the leaf and cluster images cannot draw in core yet (D2, D3).

**Note (2026-12-13).** The decision stands. The walk now lives in `description-svek-pass.ts` (`runInkWalk` over
`drawBody`); `layout-ink-shift.ts` is deleted.

### D5: Edge-end ports are written by core `appendLine`

**Decision.** `Bibliotekon.java:130` appends `:h` to a shielded node's uid and `Link.java:227-231` adds `:P` or the
member port. The layout seam takes a bare node id plus `attributes.tailport`/`headport`
(`graph-layout-build-edges.ts:97-113`). `svek-edge-dot-line.ts#appendLine` splits the two, so description's
`applyShieldEdgePorts` and `withTailPort` retire.

**Rejected.** *Teach the seam to parse `id:port`:* a uid is opaque to the seam, and class and json already use the
attributes.

### D6: Cluster ports, `together`, packed groups and the DOMAIN/REQUIREMENT groups are ported in core

**Decision.** Under upstream names in the files that already hold their siblings (T4, T5). Upstream's `printGroup` has
no group-type test beyond `CONCURRENT_STATE` (`GraphvizImageBuilder.java:434-436`), so core's throw goes.

### D7: ELK keeps its own engine path (#305) but stops reading `layout-classify.ts`

**Decision.** `description-elk-adapter.ts` imports `classifyAst`, `createClassifyCtx`, `buildDotNodes` and
`buildGeoTree`, all of which retire. It answers `ElkDiagramAdapter` from the core `CucaDiagram` instead
(`Entity#leafs()`, `#groups()`, `getParentContainer()`, `CucaDiagram#isEmpty`), as `CucaDiagramFileMakerElk.java` does.
Which engine runs, elkjs options and drawing do not change.

**Rejected.** *Move `layout-classify.ts` under an ELK name:* that hides the fork from the pin instead of removing it.

Smetana (`!pragma layout smetana`) stays on dot-engine with its root-leaves-first draw order (`smetanaDrawOrder`,
`renderer.ts`), as ruled on 2026-08-09.

### D8: Phantom groups and every uid come from the core diagram

**Decision.** `CucaDiagram.java:464` calls `eventuallyBuildPhantomGroups(null)` before choosing a maker. Description
does the same on its core diagram and reads the groups' uids. `assignPhantomUids` (`renderer-uid.ts:107-125`) and the
`Plasma` exemption in `tests/architecture/cuca-model-description.test.ts` go. This also settles the unmeasured tick of
the issue: `checkFinalError` (`DescriptionDiagram.java:91-97`) adds magma links, which tick the uid counter, **before**
the phantoms. The emulation cannot see those ticks.

### D9: Members #252, #254, #236 and #278 close here; #312 does not

- #252: the arrow style's `wrapWidth()` first, then `maxMessageSize()` (`SvekEdge.java:288-294`). Core has the arm; T6
  checks that it reads the **current** style builder, as upstream does.
- #254 (description half): core `svek-edge-texts.ts` builds labels in `SIMPLE_LINE` (`SvekEdge.java:299-300`).
- #278: core `printGroup` writes leaves, then sub-groups (`GraphvizImageBuilder.java:440-442`).
- #236: a model change (`CommandLinkElement.java:345-346, 372-462`) drawn with the existing core
  `EntityImageTransitionLabel`. Ids are `edge_label_` through `getUniqueSequence`, so no clock is involved.
- #312 (a caller theme as `--theme` config) stays out, as in sdc D8 and ssd D7. Where the caller's theme reaches today,
  it must still reach (`description-caller-tier.ts`; pattern: `state-svek-caller-theme.ts`).

### D10: `newrank` stays unported

**Decision.** Upstream retries once with `newrank=true` when graphviz drops an edge. The spike reached that retry on 63
inputs, always because an edge named `uid:h` as a node. D5 removes the cause. The throw stays, and any input that still
reaches it after T3 is stop condition 4.

**Evidence.** `measurements/spike-core-dot.mts`; first input
`oracle/goldens/description/balopu-66-jagu236`.

### D11: The Java is read at the oracle pin

**Decision.** `git -C ~/git/knowvah/plantuml show b066ee08c:src/main/java/<path>`. The checkout's working tree is 111
commits ahead of `oracle/pin.json`, and `Cluster.java`, `ClusterDotString.java`, `SvekEdge.java`, `SvekNode.java` and
`EntityImageDescription.java` all differ. `HorizontalLinkOrder.java` and `PortoutRanking.java` do not exist at the pin:
do not port them. The next re-pin brings them.

### D12: The seam and structure from sdc and ssd stand

`layoutGraph(DotInputGraph)` stays the one dot-engine seam. Upstream file names, overflow in kebab-case siblings.
`src/core/` never imports `src/diagrams/`. No module-scoped state. `dist/*.d.ts` does not move.

## Operational readiness (auto-confirmed)

- **Observability:** N/A. This is a browser-safe library with no runtime service. The instruments are the snapshot, the
  description DOT-parity gate (357 goldens, two backlogs), the SVG goldens, the authored gates and the survey.
- **Rollback:** Reversible. Revert the squash commit, or reset to `description-svek-driver/pre-squash`. No data, schema
  or published API changes.
- **Scalability:** one `layoutGraph` call per render, as today. No module-level cache.
- **Failure modes:**
  1. A node or edge emitted in another order moves ids and the graph: the DOT gate and the snapshot name the first one.
  2. A leaf read back in the wrong frame: T12's tests assert absolute positions against today's geometry.
  3. An embedded `{{ }}` re-enters the maker: T12 renders a component that embeds a class diagram.
- **Backwards compatibility:** no public contract moves.
