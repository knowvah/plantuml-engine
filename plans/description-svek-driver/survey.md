# dsd T2: method survey (2026-12-12, base `fecaeab4c`)

Java lines are at the pin `b066ee08c`. "Tests" lists unit tests that import the function. `T<n>` is the task that
retires or keeps it.

## 1. Function table

### `layout.ts`

| export | upstream | core home | task | other importers |
|---|---|---|---|---|
| `createClassifyCtx` | port-only | none | T12 drops the layout use, T16 the last one | `description-elk-adapter`, `description-cluster-header*.test` |
| `layoutDescription` | `CucaDiagramFileMakerSvek#getTextBlock` (`:59-88`) | `CucaDiagramFileMakerSvek.ts` | T12: stays as the entry, calls the maker | `index.ts`, tests |

### `layout-classify.ts`

| export | upstream | core home | task | other importers |
|---|---|---|---|---|
| `countRawContainers` | `DotData#isDegeneratedWithFewEntities` (`dot/DotData.java:69-71`) | `DotData.ts` | T12 | — |
| `isEffectiveCluster` | `GraphvizImageBuilder#printGroups` (`:417-432`: an empty group is muted into a leaf) | `GraphvizImageBuilder.ts` | T16 | ELK adapter |
| `classifyAst` | `GraphvizImageBuilder#printGroup`/`printEntities` (`:357-445`) | `GraphvizImageBuilder.ts` | T16 | ELK adapter, tests |

### `layout-dot-tree.ts`

| export | upstream | core home | task | other importers |
|---|---|---|---|---|
| `computePortRanksByCluster` (+`PortClusterCtx`) | `ClusterDotString#printRanks` (`:226-285`) | `cluster-dot-string.ts` (T4) | T12 | — |
| `buildDotNodes` | `SvekNode#appendShape` (`:130-215`) | `SvekNode.ts` + D2 seam | T12; ELK T16 | ELK adapter, tests |
| `clusterTitleDimsById` (+`ClusterTitleDims`, `ClusterWrapperInputs`) | `ClusterHeader` (`:56-120`) | `ClusterHeader.ts` | T12 | `layout-cluster-boxes` |
| `buildDotClusters` | `ClusterDotString#printInternal` (`:66-200`), `ClusterDotStringKermor` | `cluster-dot-string.ts` | T12 | — |
| `buildDotEdges` | `SvekEdge#appendLine` (`:417-506`) | `svek-edge-dot-line.ts` | T12 | tests |
| `buildGeoTree` | `DotStringFactory#solve` (`:362-470`) read back | `DotStringFactory.ts`; `description-svek-read.ts` | T12; ELK T16 | ELK adapter |

### `layout-geo-post.ts`

| export | upstream | core home | task | other importers |
|---|---|---|---|---|
| `buildEdgeGeos` (+`EdgeMapping`, `ResultEdge`) | `SvekEdge#solveLine` (`:675-824`), `GraphvizImageBuilder#isOpalisable` (`:132-147`) | `svek-edge-solve.ts`, `graphviz-image-builder-opale.ts` | T13 | `layout-ink-shift` (comment), tests |
| `computeTotalDimensions` | port-only (`DescriptionGeometry.totalWidth`) | none | T12: the renderer reads the totals only for a degenerate leaf (T1's margin probe moved 135 inputs), which takes them from the maker's image | tests |

### `layout-cluster-boxes.ts`

| export | upstream | core home | task | other importers |
|---|---|---|---|---|
| `buildPortClusterInfoByAstId` | `Cluster#manageEntryExitPoint` inputs (`Cluster.java:344-345, 427-430`) | `cluster-layout-frontier.ts` | T14 | tests |
| `clusterRectsByAstId` | `Cluster#setPosition` (`:511-512`) | `ClusterLayout#getRectangleArea` | T14 | — |
| `clusterBoxesByAstId` | same | same | T14 | tests |
| `kermorNotesByAstId`, `withKermorNotes` | `DotStringFactory#solve` KERMOR arm (`:438-461`) | `cluster-kermor-notes.ts` | T14 | — |

### `layout-ink-shift.ts`

| export | upstream | core home | task | other importers |
|---|---|---|---|---|
| `placeBody` (+`InkShift`, `BodyPlacement`, `BodyFraming`) | `SvekResult#calculateDimension` (`:126-135`) | `SvekResult.ts`; the walk is D4's `minMaxOf` answer | T12: the walk stays until #302/#303, the shift goes to core | tests |

### `layout-helpers.ts`

| export | upstream | core home | task | other importers |
|---|---|---|---|---|
| `isContainer`, `isClusterNode` | `Entity#isGroup`, `printGroups` | `Entity.ts` | T16 (`isContainer` has no importer: delete) | `layout-classify` |
| `shiftGeo` | `Cluster#moveDelta`, `SvekNode#moveDelta` | `SvekResult.ts` | T12: stays only if the read-back runs before the move | tests (state has its own function of this name) |
| `insideBbox` | port-only | none | T13: check `spline-clip.ts`, then delete | — |
| `buildNodeGeoIndex` | port-only | none | T12; ELK T16 | ELK adapter |
| `resolveNodeUrl` | `Entity#getUrl99` | `Entity.ts` | stays (renderer input) | `layout-dot-tree` |
| `degenerateSingleLeaf` | `GraphvizImageBuilder#degenerated` (`:211-222`) | `GraphvizImageBuilder.ts` (T7) | T12 | tests (class has its own) |

### `layout-helpers-types.ts`

Types only. `DescriptionNodeGeo`, `DescriptionEdgeGeo`, `DescriptionGeometry`: section 4. `Bbox` stays.
`EdgeContainerEndpoints`, `ResolvedEndpoint`: T12. `EdgeEndText`: T13. `KermorNoteGeo`, `KermorNotesGeo`: T14.
`DescriptionElkDrawing` stays. `LAYOUT_MARGIN`, `LAYOUT_MARGIN_LEADING`: stay with `computeTotalDimensions`.
`EMPTY_CONTAINER_WIDTH/HEIGHT`, `GROUP_ANCHOR_SIZE` (`ClusterDotString.java:149,183`, core has its own): T12/T16.
The two pinned rows of this file (`GraphvizImageBuilder`, `EntityImageNote`) are doc-comment `@see`s on the opale
fields; they go with the fields (T14).

### `layout-helpers-shape-endpoint.ts`

| export | upstream | core home | task | other importers |
|---|---|---|---|---|
| `groupAnchorNodeId` | `Cluster.getSpecialPointId` | `Cluster.ts#getSpecialPointId` | T12 | — |
| `resolveEndpoint`, `containerEndpointsInfo` | `Bibliotekon#getNodeUid` (`:124-138`), `SvekEdge` lhead/ltail | `Bibliotekon.ts`, `svek-edge-line.ts` | T12; ELK T16 | ELK adapter |
| `symbolBaseShape`, `shapeForNode` | `EntityImageDescription#getShapeType` (`:110-135`) | D2 adapter | T11 moves them beside the adapter | — |
| `isInterfaceShielded` | `EntityImageDescription#getShield` (`:246-305`) | `EntityImageDescriptionShield.ts` | T11 | — |
| `isPortLabelWide`, `portTablePad` | `SvekNode#appendLabelHtmlSpecialForPort` (`:168-215`) | `SvekNode.ts` (T4) | T12 | — |
| `applyShieldEdgePorts` | `Bibliotekon#getNodeUid` (`:124-138`) | `svek-edge-dot-line.ts` (T3) | T12 | — |

### `layout-leaf-type.ts`, `frontier-cluster-bbox.ts`

| export | upstream | core home | task | other importers |
|---|---|---|---|---|
| `leafTypeDims`, `leafTypeDotNode` | `EntityImageMap`/`EntityImageJson` size and ports (`EntityImageMap.java:116-119, 245-247`) | D2 adapter over the core images | T11 | `layout-helpers` |
| `copyLeafType`, `copyGroupFields` | port-only (geo payload) | `description-svek-read.ts` | T12 moves them | — |
| `withTailPort` | `Link#getEntityPort1` (`Link.java:219-224`) | `svek-edge-dot-line.ts` (T3) | T12 | — |
| `PortClusterInfo`, `ClusterSpacing`, `computePortClusterBbox`, `computePortClusterFinalBbox`, `registerPortCluster`, `DescriptionSolveRects` | `Cluster#manageEntryExitPoint` (`:400-432`), `FrontierCalculator` | `cluster-layout-frontier.ts`, `ClusterLayout#fitToEntryExitPoints` | T14 | tests |

### `link-edge-attrs.ts`, `link-order.ts`, `link-note-box.ts`, `link-note-block.ts`

| export | upstream | core home | task | other importers |
|---|---|---|---|---|
| `EdgeFontSpecs`, `buildLinkEdgeAttributes` | `SvekEdge#appendLine`/`appendTable` (`:417-560`), texts (`:254-345`) | `svek-edge-dot-line.ts`, `svek-edge-texts.ts` | T13 | tests, `scripts/measurer-calibration-report.ts` |
| `computeGraphSpacing` | `DotStringFactory#getHorizontalDzeta`/`getVerticalDzeta`, `createDotString` (`:141-200`) | `DotStringFactory.ts`, `svek-edge-dzeta.ts` | T13 | tests |
| `orderLinks` | `CucaDiagramFileMakerSvek#getOrderedLinks` (`:90-114`) | `CucaDiagramFileMakerSvek.ts` | T12 | one test |
| `measureLinkNoteDim` | `EntityImageNoteLink` (`SvekEdge.java:307-326`) | `svek-edge-texts.ts` | T13 | — (class and core have their own of this name) |
| `buildLinkNoteBlock` | `EntityImageNoteLink.java:61-76` | `EntityImageNoteLink.ts` | T13; the KERMOR use T14 | `renderer-cluster-note` |

## 2. Leaf table (D2)

| leaf type | upstream image | description sizer | shape | shield | ports | core image |
|---|---|---|---|---|---|---|
| DESCRIPTION | `EntityImageDescription` | `measureLeafNode` | folder/package/rect `rect`; hexagon `HEXAGON`; interface `rect` with a shield | interface only, `EntityImageDescriptionShield` | — | class exists (drawing), `GeneralImageBuilder` has no branch: adapter |
| USECASE, USECASE_BUSINESS | `EntityImageUseCase` | `measureLeafNode` | `OVAL` | — | — | no: adapter |
| CIRCLE | `EntityImageDescription` (INTERFACE symbol, `Entity.java:415-416`) | `measureLeafNode` | as interface | as interface | — | no: adapter |
| NOTE | `EntityImageNote` | `measureNote` | `RECTANGLE` | — | — | yes, but T11 keeps an `EntityImageNote` subclass with description's size (the opale fold needs one) |
| PORTIN, PORTOUT | `EntityImagePort` | `measureLeafNode` + `portTablePad` | `RECTANGLE_PORT` | — | `P`, label width | no: adapter |
| MAP | `EntityImageMap` | `leafTypeDims` (core image) | `RECTANGLE_HTML_FOR_PORTS` | — | one band per key | class exists: adapter answers it |
| JSON | `EntityImageJson` | `leafTypeDims` (core image) | `RECTANGLE_HTML_FOR_PORTS` | — | empty | class exists: adapter answers it |
| DOMAIN | `EntityImageDomain` | `leafTypeDims` | `RECTANGLE` | — | — | adapter |
| REQUIREMENT | `EntityImageRequirement` | `leafTypeDims` | `OVAL` | — | — | adapter |
| EMPTY_PACKAGE | `EntityImageDescription` when it has a symbol, else `EntityImageEmptyPackage` (`GeneralImageBuilder.java:201-207`) | `measureLeafNode` | as DESCRIPTION | — | — | symbol branch unported: adapter |
| STATE_TRANSITION_LABEL | `EntityImageTransitionLabel` | none until T19 | `RECTANGLE` | — | — | yes |

## 3. Skin param table

| member | today's read in description | `StateSkinParam` |
|---|---|---|
| `getCurrentStyleBuilder` | the dispatch's (`DispatchSkinParam`) | same body |
| `getValue`, `values`, `copyAllFrom` | none (`SkinParamFresh` answers null) | same body |
| `maxMessageSize` | `theme.maxMessageSize` | same body |
| `classAttributeIconSize` | constant in `edge-label-box.ts` | same body |
| `getBackgroundColor` | `theme.colors.background` | same body |
| `getThickness('arrow')` | `theme.colors.graph.arrowThickness` | same body |
| `getNodesep`, `getRanksep` | `theme.nodesep`/`ranksep` through `computeGraphSpacing` | same body |
| `getDotSplines` | `theme.linetype` in `layout.ts#runLayout` | same body |
| `getSprites`, `getSprite` | `ast.sprites` | same body |
| `getRankdir`, `setRankdir` | `ast.direction` | same body, set by the direction command |
| `strictUmlStyle` | `theme` strict flag; description's opale test has none (`layout-geo-post.ts` comment) | same body |
| `getDefaultTextAlignment`, `getPadding`, `getTabSize`, `getMonospacedFamily`, `getDpi`, `guillemet` | theme reads in the leaf sizers | same body |
| `useOctagonForActivity` | never reached | same body |
| `atomOps` | `makeAtomImageResolverFor(sprites)` | same body |
| `getPragma` | `Pragma` on the diagram (T10) | state keeps an empty one: check which one core reads |
| `actorStyle`, `componentStyle`, `packageStyle` | `DescriptionSkinParam` | description only |

All but the last row is one class body. T8 moves `StateSkinParam`'s body to core and both engines extend it.

## 4. Read-back table

`DescriptionNodeGeo`

| field | source after the move |
|---|---|
| `id`, `symbol`, `display`, `entityStyle`, `leafType`, `jsonValue`, `groupType`, `mapBodier`, `naturalAlignment`, `entitySizing`, `stereotype`, `styleStereotype`, `stereotypeSprite`, `url`, `color`, `declaredAsGroup` | the AST node (renderer inputs, until #302/#303/#304) |
| `x`, `y`, `width`, `height` (leaf) | `SvekNode#getMinX/getMinY/getWidth/getHeight` after `moveDelta` |
| `x`, `y`, `width`, `height` (group) | `ClusterLayout#getRectangleArea` at the ink walk |
| `movedSize` | `ClusterLayout#getRectangleArea` after `moveDelta` (both corners moved) |
| `portFinalBbox` | `ClusterLayout#getRectangleArea` after the draw walk's `fitToEntryExitPoints` |
| `children` | the AST order until T16; draw order from `Bibliotekon#allCluster/allNodes` |
| `creationIndex` | replaced by the entity uid (T15) |
| `portLabelAbove` | `SvekNode#getMinY` against the parent `ClusterLayout` centre (`EntityImagePort.java:76-80`) |
| `hidden` | `SvekNode#isHidden`, `Entity#isHidden` |
| `opale` | core `EntityImageNote`'s opale line and the solved `SvekEdgeLine` (T14) |
| `kermorNotes` | unused after T14 (core `drawKermorNotes`): delete |

`DescriptionEdgeGeo`: every field is unused after T13 except `points` (and only if `computeTotalDimensions` stays):
`SvekEdgeLine` and `edgeInputsOf` hold the rest. Delete the type with the renderer it feeds.

`DescriptionGeometry`

| field | source after the move |
|---|---|
| `totalWidth`, `totalHeight` | read for a degenerate leaf only (`renderer.ts:162, 246-249`): the maker's `EntityImageDegenerated` dimension |
| `degenerate` | the maker's result is an `EntityImageDegenerated` |
| `nodes` | the read-back; `edges`: T13 replaces it with `pass` |
| `elk` | the ELK maker (T16) |
| `preChromeWidth`, `preChromeHeight` | `SvekResult#calculateDimension` |
| `frameInk` | the ink walk before `moveDelta`, plus `originShift` |
| `seed`, `sprites`, `scale`, `measurer`, `chromed`, `smetanaDrawOrder`, `svgInteractive`, `warnings` | the AST and the plugin, unchanged |
| `pass` (new) | the solved `Bibliotekon`, the name map, the edge inputs, the move |

## 5. Probe list: slugs named in the copies' comments

T12 (graph and read-back): `babafi-51-dixi026`, `favega-89-rado990`, `gogosu-37-mipe918`, `lufiba-62-dubi670`,
`mavuxi-16-jafi782`, `murava-69-tago286`, `kizobu-64-rozo458`, `sokevu-87-toce485`, `tacixe-99-gesi489`,
`zanibo-14-sami874`, `ciboso-93-romi495`.

T13 (edges): `balopu-66-jagu236`, `fogiku-22-gone205`, `purevo-74-pamo264`, `zosuje-43-zebi775`, `berufi-69-dara369`,
`lirebi-26-voka556`, `ciboso-93-romi495`.

T14 (clusters, notes): `tefeco-12-rato895`, `balomu-94-kegi822`, `bijoko-90-riro507`, `bisedo-29-kone620`,
`catari-10-xiza828`, `detona-13-ziko113`, `dujodu-23-viba393`, `fetefi-28-figu176`, `sacuso-94-gugi476`,
`saxosu-09-nodi002`, `temufu-00-rira888`, `texacu-57-daci050`, `vovuru-39-sula650`, the `component__kgn-*` fixtures.

T15 (uids): `tests/unit/description/phantom-group-uid.test.ts`.
