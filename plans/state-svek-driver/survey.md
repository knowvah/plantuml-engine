# ssd T2: method survey (2026-12-07, base `d2dbfba4c`)

Read for this survey: `dot/CucaDiagramSimplifierState.java` (whole), `svek/GroupMakerState.java` (whole),
`svek/InnerStateAutonom.java` (whole), `svek/ConcurrentStates.java` (whole), `svek/GraphvizImageBuilder.java:380-471`,
`svek/GeneralImageBuilder.java:104-200`, and the core driver (`CucaDiagramFileMakerSvek.ts`, `GraphvizImageBuilder.ts`,
`DotStringFactory.ts`, `SvekResult.ts`, `GroupMakerActivity.ts`, `CucaDiagramSimplifierActivity.ts`,
`svek-driver-seams.ts`, `svek-skin-param.ts`, `GeneralImageBuilder.ts`, `SvekNode.ts#appendShape`). Measurement
scripts: `measurements/leaf-seam.mts` (section 2), `measurements/spike-core-dot.mts` (section 3).

## 1. Pipeline map

One row per state layout module; its exports, the upstream method copied, the core home, and the retiring task. A
"port-only" row has no upstream counterpart.

| state module (exports) | upstream copied | core home | retires in |
|---|---|---|---|
| `layout.ts` (`layoutState`; private `layoutFlat`, `buildFlat*Geos`, `applyStateDocumentMargin`, `applyMainframePlacement`) | `CucaDiagramFileMakerSvek#getTextBlock` (java:59-88), `SvekResult#calculateDimension` (:126-135) | `CucaDiagramFileMakerSvek.ts`, `SvekResult.ts` | stays as the entry; the flat branch T8, the composite branch and `hasAnyComposite` T10c. The document-margin and mainframe halves stay (they read `StateGeometry`, the renderer's input). |
| `state-dot-graph.ts` (`buildDotGraph`, `endpointId`, `INITIAL_ID`, `FINAL_ID`, `transitionLabelText`) | `DotStringFactory#createDotString` (java:141-233), `SvekEdge#appendLine` (:417-506), `GeneralImageBuilder` dispatch | `DotStringFactory.ts`, `svek-edge-dot-line.ts`, `GeneralImageBuilder.ts` + D2 seam | T8 (`endpointId`/`transitionLabelText` keep a renderer reader until T9/T10c: grep then) |
| `state-leaf-node.ts` (`buildLeafNode`) | `SvekNode#appendShape` (java:130-213), `EntityImageStateBorder` | `SvekNode.ts` + D2 adapter (`state-leaf-image.ts`) | T10b |
| `state-composite-classify.ts` (`classifyDiagram`, `zaentId`, `resolveEndpoint`) | `CucaDiagramSimplifierState#getOrdered` (java:74-106), `Entity#isAutarkic` (abel java:690-715), `ClusterLayout#getSpecialPointId` | `CucaDiagramSimplifierState.ts` (T5), `Entity.ts#isAutarkic`, `cluster-layout.ts` | T10b |
| `state-composite-detect.ts` (`hasLocalContent`, `noteScopesOf`, `collectAllTransitions`, `isGroupTouched`, ...) | `Entity#isAutarkic`, `GroupMakerState#getPureInnerLinks` | `Entity.ts`, `EntityUtils.ts#isPureInnerLink12` | T10b (a parse-side reader, if any, keeps its half) |
| `state-composite-pass.ts` (`runPass`, `buildTopLevelPass`, `resolveMember`, `ANCHOR_SIZE`) | `GroupMakerState#createGeneralImageBuilder` (java:140-154), `GraphvizImageBuilder#buildImage` | `GroupMakerState.ts` (T5), `GraphvizImageBuilder.ts` | T10b |
| `state-composite-pass-types.ts` | port-only types of the pass pipeline | none (core types) | T10b |
| `state-composite-pass-edges.ts` (`addLevelEdges`, `addScopeNotes`, `sweepOrphanEdges`, ...) | `GraphvizImageBuilder#buildImage` line loop (java:236-271), `GroupMakerState#getPureInnerLinks` | `GraphvizImageBuilder.ts#addLine`, `GroupMakerState.ts` | T10b/T10c |
| `state-composite-autonom.ts` (`resolveAllAutonomPasses`, `buildPlainAutonomSpec`, `shiftDotLayoutResult`) | `CucaDiagramSimplifierState#simplify`, `GroupMakerState#getImage` (:110-138) | `CucaDiagramSimplifierState.ts`, `GroupMakerState.ts` (T5) | T10b |
| `state-composite-concurrent.ts` (`buildConcurrentRegionPass`, `buildConcurrentAutonomSpec`, `regionInkGeometry`) | `GroupMakerState` concurrent arm (:116-130), `ConcurrentStates` | `GroupMakerState.ts`, `ConcurrentStates.ts` (T4/T5) | T10c (a drawing half stays) |
| `state-composite-sizing.ts` (`measureAutonomWrapper`, `stackConcurrentRegions`) | `InnerStateAutonom#calculateDimensionSlow` (:186-197), `ConcurrentStates#calculateDimensionSlow` (:136-143) | `InnerStateAutonom.ts`, `ConcurrentStates.ts` (T4) | T10b |
| `state-composite-cluster.ts` (`resolveClusterComposite`) | `GraphvizImageBuilder#printGroup` (:447-456), `ClusterDotString` | `GraphvizImageBuilder.ts`, `cluster-dot-string.ts` | layout half T10a; drawing half stays (#302) |
| `state-composite-header.ts` (`measureClusterTitle`, `titleAndAttributeWidth`) | `ClusterHeader` (java:56-215) | `ClusterHeader.ts` (STATE signature unported, #302) | stays until #302 (it feeds the cluster header size the core cluster needs: see section 3, gap G3) |
| `state-composite-description-block.ts` | `Entity#getStateDescription` (abel :610-632), `ClusterHeader.java:78` | none | stays (drawing/sizing input) |
| `state-composite-drawn-rects.ts` (`drawnClusterRects`) | `Cluster#drawU` frame, `SvekResult` ink | `ClusterLayout`, D4 `minMaxOf` | T10a |
| `state-composite-edge-label.ts` (`buildEdgeAttrs`) | `SvekEdge` texts + `appendLine` | `svek-edge-texts.ts`, `svek-edge-dot-line.ts` | T10c |
| `state-composite-geo.ts`, `-geo-shift.ts` (`layoutComposite`, `materializeSpecs`, `shiftGeo`, ...) | port-only read-back of the passes into `StateGeometry` | `state-svek-geometry.ts` (new, T8) reads the `Bibliotekon` | T10b |
| `state-composite-transition-geo.ts` (`buildLevelTransitionGeos`, `undoGraphvizInversion`, `shiftGroupAutoLinks`, `transitionDecorFields`) | `SvekEdge#solveLine` (:675-824), `SvekEdge.java:863-869` (group auto-link) | `svek-edge-solve.ts`, `SvekEdge.ts` | T10b; `transitionDecorFields` feeds the renderer until T9 |
| `state-composite-pseudo.ts` (`sortSpecsByCreationIndex`, `addLocalPseudoNodes`, ...) | the creation order of `Bibliotekon#allNodes` | `Bibliotekon.ts` (order is creation order) | T10b; the sort helpers keep a renderer reader until T9 |
| `state-composite-frontier.ts` | `FrontierCalculator` rect adapters | `FrontierCalculator.ts` | T10a |
| `state-note-attach.ts` (`attachLinkedNotes`) | `GraphvizImageBuilder` opale fold (:132-147, 251-265) | `graphviz-image-builder-opale.ts` | T8 (flat), T10c |
| `state-note-lines.ts` (`noteLinesOf`, `noteLineGeo`, `moveNotesToCreationOrder`) | the note link as an ordinary `SvekEdge` | `GraphvizImageBuilder#addLine` | T10c |
| `state-note-layout.ts` (`measureNote`, `buildNoteGraphPartsByScope`, `sweepOrphanNoteEdges`, ...) | `EntityImageNote` size, note leaves/links | D2 adapter (sizing half stays), `DotData` leaves | graph half T10c; sizing half stays (#304) |
| `state-hidden.ts` (`applyHiddenFlags`) | `SvekResult#drawU` `UHidden` (:85, 98) | `SvekNode#isHidden`, `SvekEdge#isHidden` | T8 |
| `state-link-note-merge.ts` (`mergedOperandOffsets`, `placeMergedOperands`, ...) | `SvekEdge.java:307-325` | `svek-edge-texts.ts` (T6) | T9 |
| `state-svek-draw-order.ts` (`allCluster`, `allNodes`, `allLines`, `orderLinks`) | `Bibliotekon#allCluster/allNodes/allLines` | `Bibliotekon.ts` | T9 (flat), T10c |
| `layout-ink-extent.ts`, `layout-ink-transition.ts` | `SvekResult#calculateDimension` ink walk | stays: it is D4's `minMaxOf` answer | stays until #302/#303 |
| `state-transition-clip.ts` | `SvekEdge#solveLine` cluster clip (`DotStringFactory.java:458-459`, `SvekEdge.java:671-672`) | `svek-edge-solve.ts` | T10a |
| `state-transition-label.ts`, `-label-node.ts`, `-decors.ts`, `-geo-types.ts` | `SvekEdge` texts and `drawU`; `EntityImageTransitionLabel` | `svek-edge-texts.ts`, `SvekEdge.ts`; core `EntityImageTransitionLabel.ts` | T9 (label/decors), `-label-node` sizing stays as the D2 answer for `STATE_TRANSITION_LABEL` |

## 2. Leaf seam table (D2)

`measurements/leaf-seam.mts /tmp/ssd-base`, over the 674 state snapshot inputs, built each core image with the
diagram's parse-time skin param (`DispatchSkinParam` over `SkinParamFresh`, `StateDiagram.ts:292`). Every core image
but `EntityImageBranch` throws on it (`atomOps`/`getRankdir` missing): section 4. So only `STATE_CHOICE` measures
here; T3 re-runs the script over `StateSkinParam` and journals the result per row.

| leaf type | upstream image | state sizer | core image | measured | answer |
|---|---|---|---|---|---|
| STATE normal | `EntityImageState` | `measureState` (`state-sizing.ts`) | yes | 1290 inputs, throws (skin param) | adapter |
| STATE + `hide empty description`, no body | `EntityImageStateEmptyDescription` | `measureState` | no | — | adapter |
| STATE `<<sdlreceive>>` | `EntityImageState2` | `measureState` (`SDL_MARGIN`) | no | 13 | adapter |
| STATE border point (`EntityPosition` ≠ NORMAL) | `EntityImageStateBorder` | `buildLeafNode` (`state-leaf-node.ts`) | no | 78 | adapter (shape `RECTANGLE_PORT` / `RECTANGLE`) |
| CIRCLE_START | `EntityImageCircleStart` | `CIRCLE_START_SIZE` 20 | yes | not reached by the walk (`[*]` is no `State`) | T3 measures; adapter until equal |
| CIRCLE_END | `EntityImageCircleEnd` | `CIRCLE_END_SIZE` 22 | yes | as above | T3 |
| PSEUDO_STATE / DEEP_HISTORY | `EntityImagePseudoState` / `EntityImageDeepHistory` | `HISTORY_SIZE` | yes | throws (skin param) | T3 |
| STATE_CHOICE | `EntityImageBranch` | `BRANCH_SIZE` 24 | yes | 39/39 equal | **core** |
| STATE_FORK_JOIN | `EntityImageSynchroBar` | `SYNCHRO_BAR_*` | yes | 47, throws (`getRankdir`) | T3 |
| SYNCHRO_BAR (`==bar==`) | `EntityImageSynchroBar` | `SYNCHRO_BAR_*` | yes | 2 | T3 |
| NOTE | `EntityImageNote` | `measureNote` (`state-note-layout.ts`) | yes | not walked (notes are not `State`s) | adapter (opale fold reads `EntityImageNote`: T8 checks) |
| JSON | `EntityImageJson` | `state-json-sizing.ts` | yes | — | adapter |
| STATE_TRANSITION_LABEL | `EntityImageTransitionLabel` | `measureTransitionLabelState` | yes | 43 | adapter |

## 3. Seam coverage

From `measurements/spike-core-dot.mts` and reading `state-dot-graph.ts` against `DotStringFactory.ts`/`SvekNode.ts`:

| state `DotInputGraph` field | core writer | gap |
|---|---|---|
| node `id` (state id, `__initial__`) | `SvekNode#getUid` (entity uid) | none: ids differ, structure equal (sdc row 4). Snapshot `dots` diffs are this mechanism. |
| node `width`/`height`/`shape` | `SvekNode#appendShape` over the image | G1: needs the D2 seam (T3). |
| node `isPort`/`portPad` | `appendLabelHtmlSpecialForPort` (`RECTANGLE_PORT`) | via adapter shape type (T3/T10a) |
| node `portRows: []` (JSON) | `appendLabelHtmlSpecialForLink` | via adapter `RECTANGLE_HTML_FOR_PORTS` |
| edge `minLen`, `label*`, `xlabel*`, `inverted` | `SvekEdgeLine#appendLine` | label text needs state's arrow font through the skin param's style builder (G2, T3) |
| edge label with `note on link` | `computeMergedLabelBox` copy in core | D6 (T6) |
| graph `nodeSep`/`rankSep`(+explicit), `rankDir`, `linetype`, `manualArrowheads` | `DotStringFactory#createDotString` | needs `getNodesep`/`getRanksep`/`getRankdir`/`getDotSplines` on state's skin param (G2, T3) |
| clusters (composite path) | `printClusters` | G3: `GraphvizImageBuilder#printGroup` throws for non-PACKAGE groups, and `ClusterHeader`'s STATE signature is unported (#302). T10a: `printGroup` builds the header for a STATE group from state's measured title (`state-composite-header.ts`) through a seam, or ports the STATE signature query. |
| kermor cluster notes | `solveClusters` throws | T7 |

The core maker's `STATE` arm throws (`CucaDiagramFileMakerSvek.ts`): T5.

## 4. Skin param

State's diagram skin param (`DispatchSkinParam(SkinParamFresh)`) is the parse slice; it lacks, of `SvekSkinParam` and
`LeafImageSkinParam`: `atomOps` (the creole capability), `getRankdir`, `useOctagonForActivity`, `maxMessageSize`,
`getBackgroundColor`, `getThickness`, `getNodesep`, `getRanksep`, `getDotSplines`, `getSprites`; and `getValue`
always answers null (`SkinParamFresh.ts:164`). T3 adds `src/diagrams/state/state-skin-param.ts`, the engine's
`SkinParam` slice, as `activity-legacy-skin-param.ts` and `cheneer-skin-param.ts` do, from `SkinParam.java`:
`getValue` over the block's skinparams, `getRankdir` (`left to right direction`), `getNodesep`/`getRanksep`/
`getDotSplines`/`maxMessageSize` (`SkinParam.java:970-976`) and the sprites. The values must equal what `Theme` gives
state today (`theme.nodeSep`, `theme.rankSep`, `theme.linetype`, `theme.maxMessageSize`, `ast.rankdir`).

## 5. Notes

| note kind | today (parse / layout) | on the driver |
|---|---|---|
| note on a state (`note left of X`) | parse: `state-commands-notes.ts` → `state-note-entities.ts` (`GMN<n>` leaf + link, stays); layout: `state-note-layout.ts#buildNoteGraphPartsByScope` + `state-note-attach.ts` (retire) | a `NOTE` leaf + a link through `DotData`; the opale fold (`GraphvizImageBuilder.java:132-147, 251-265`) |
| floating note (`note as N`) | same parse; a node with no link | a `NOTE` leaf |
| note on link | parse: `Transition.linkNote` (stays); layout: `computeMergedLabelBox` + `state-link-note-merge.ts` (retire) | the label merge (D6, T6) |
| kermor note on a group (#329) | not parsed today | `Entity#addNote` + cluster notes (T7, T12) |
| note link comment | `state-notes.ts:128` AST id `__note_N` | the entity code `GMN<n>` (T11) |

## 6. Reach

| core method (D5) | reached by a state input | which |
|---|---|---|
| `CucaDiagramSimplifierState#simplify`/`getOrdered`/`addOneLevel`/`reverse` | every state diagram (the maker's STATE arm) | all |
| `GroupMakerState#getImage` empty-group arm | `state B {}` | `bitaxo-18-tamo974` |
| `GroupMakerState#getImage` CONCURRENT_STATE arm | a `--`/`||` region | concurrent goldens |
| `GroupMakerState#getImage` concurrent-children arm (`ConcurrentStates`) | a composite with regions | concurrent goldens |
| `GroupMakerState#getImage` non-STATE throw | no (a state diagram's group is STATE or CONCURRENT_STATE) | unit test drives it |
| `InnerGroupHierarchy#getChildrenGroups` root/non-root, `filter` | nested composites | nested goldens |
| `InnerStateAutonom#calculateDimensionSlow`, `getSpaceYforURL` | every autonom composite | composite goldens |
| `InnerStateAutonom#drawU` | no (state draws composites itself until #302/#303); unit test | — |
| `ConcurrentStates#calculateDimensionSlow` (both separators) | `--` and `||` regions | concurrent goldens |
| `ConcurrentStates#drawU` | no (unit test) | — |
