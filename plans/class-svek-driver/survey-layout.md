# csd survey: layout files

### `layout.ts` (432 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `preMeasureClassifiers` | `EntityImageClass.java:90-91` | none: class leaf sizing (#303) | stays: T11 calls it per leaf; ELK reads it | class-elk-layout |
| `layoutSinglePage` | `CucaDiagramFileMakerSvek.java:59-88` | `CucaDiagramFileMakerSvek.ts` | T12: becomes the svek pass | class-layout-multipage |
| `layoutClass` | `UgDiagram.java:138` | `CucaDiagramFileMakerSvek.ts` | T12: stays as the entry, calls the maker | index; 31 tests |

### `class-layout-multipage.ts` (162 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `layoutMultiPage` | port-only: upstream has one diagram per page (`NewpagedDiagram.java`) | none | T12: stays, one core pass per page | layout |
| `sliceClassGeometryPage` | port-only: upstream has one diagram per page (`NewpagedDiagram.java`) | none | T12: stays, one core pass per page | layout |
| `classPageCount` | port-only: upstream has one diagram per page (`NewpagedDiagram.java`) | none | T12: stays, one core pass per page | layout |
| `classPageAst` | port-only: upstream has one diagram per page (`NewpagedDiagram.java`) | none | T12: stays, one core pass per page | layout |

### `class-dot-graph.ts` (474 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `PROTECTED_BORDER` | `EntityImageProtected.java:56` | `EntityImageProtected.ts` (T7) | T12: import core's | class-geo-builders-fields |
| `protectedInnerBox` | `EntityImageProtected.java:56,77-79` | none: string leaves (#303) | T12 moves it beside the ink; stays until #303 | class-ink-box, renderer-classifier-box, renderer-group |
| `buildDotGraph` | `GraphvizImageBuilder.java:195-290` | `GraphvizImageBuilder.ts` | T12 | layout; 1 tests |

Types: `DotGraphParts`, `ThemeGroupInheritance`. They go with the functions above.

### `class-dot-graph-assembly.ts` (70 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `assembleDotInputGraph` | `DotStringFactory.java:141-200` | `DotStringFactory.ts` | T12 | class-dot-graph |

### `class-dot-edges.ts` (271 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `EDGE_DECORATION_MAP` | `LinkDecor.java` | `LinkDecor.ts` | T12 moves it to the parser side; `class-assoc-entities` and ELK read it | class-assoc-entities, class-edge-group-inheritance, class-elk-adapter, class-hidetext-shield |
| `buildDotEdges` | `SvekEdge.java:417-506` | `svek-edge-dot-line.ts` | T12; ELK T16 | class-dot-graph |

Types: `EdgeDecoration`. They go with the functions above.

### `class-dot-edge-order.ts` (146 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `HIERARCHICAL` | `CucaDiagramFileMakerSvek.java:90-114` | `CucaDiagramFileMakerSvek.ts` | T12 | — |
| `dotEdgeRunsReversed` | `SvekEdge.java:249-250` | `CucaDiagramFileMakerSvek.ts` | T12 | class-dot-edges, class-dot-graph, class-edge-label-attach, class-edge-role-label-anchor, class-kal; 1 tests |
| `getOrderedLinks` | `CucaDiagramFileMakerSvek.java:90-96` | `CucaDiagramFileMakerSvek.ts` | T12 | class-link-order; 1 tests |

Types: `LinkEnds`. They go with the functions above.

### `class-dot-clusters.ts` (202 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `nonEmptyNamespaceIds` | `Entity.java:649-655` | `Entity#isEmpty` | T12; ELK T16 | class-dot-graph, class-elk-layout; 1 tests |
| `buildDotClusters` | `ClusterDotString.java:66-200` | `cluster-dot-string.ts` | T12 | class-dot-graph |

### `class-dot-together.ts` (53 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `applyClassTogethers` | `Cluster.java#printCluster1` togethers | `Cluster.ts`, `Together.ts` | T12 | class-dot-graph |

### `class-dot-width-floors.ts` (100 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `applySameClassWidthFloor` | `GraphvizImageBuilder.java:366-375` | `GraphvizImageBuilder.ts` (T7) | T12 | class-dot-graph |
| `applyKalWidthFloor` | `EntityImageClass.java:113` | `GraphvizImageBuilder.ts` (T7) | T12 | class-dot-graph |

Types: `ThemeSameClassWidth`. They go with the functions above.

### `class-link-order.ts` (141 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `dotEdgeId` | `CucaDiagram.java#getLinks` | `CucaDiagram.ts` | T12 | class-dot-edges, class-edge-geo |
| `relIndexOfDotEdgeId` | `CucaDiagram.java#getLinks` | `CucaDiagram.ts` | T12 | class-creation-order, renderer |
| `orderClassLinks` | `CucaDiagram.java#getLinks` | `CucaDiagram.ts` | T12 | class-creation-order |
| `interleaveNoteLinks` | `CucaDiagram.java#getLinks` | `CucaDiagram.ts` | T12 | class-creation-order, renderer |

Types: `ClassLinkOrder`, `InterleavedLink`. They go with the functions above.

### `class-creation-order.ts` (95 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `applyClassLinkOrder` | `GraphvizImageBuilder.java:226-245` | `GraphvizImageBuilder.ts` | T12 | class-dot-graph |
| `creationOrderedDotParts` | `GraphvizImageBuilder.java:226-245` | `GraphvizImageBuilder.ts` | T12 | class-dot-graph |
| `printGroupsOrderOf` | `GraphvizImageBuilder.java:226-245` | `GraphvizImageBuilder.ts` | T12 | class-dot-graph |

### `class-leaf-order.ts` (274 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `sortByRank` | `GraphvizImageBuilder.java:399-433` | `GraphvizImageBuilder.ts` | T12 | class-magma |
| `buildLeafRankMap` | `GraphvizImageBuilder.java:399-433` | `GraphvizImageBuilder.ts` | T12 | class-creation-order, class-magma |
| `computeLeafDrawOrder` | `GraphvizImageBuilder.java:226-227` | `GraphvizImageBuilder.ts` | T12 | class-creation-order, layout; 1 tests |
| `computePrintGroupsOrder` | `GraphvizImageBuilder.java:408-433` | `GraphvizImageBuilder.ts` | T12 | class-creation-order |

### `class-node-map-order.ts` (32 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `inNodeMapOrder` | `Bibliotekon.java#allNodes` | `Bibliotekon.ts` | T12 | class-dot-graph; 1 tests |

### `class-magma.ts` (129 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `isCollapsedGroup` | `GraphvizImageBuilder.java:417-432` | `Entity#isEmpty` | T12 moves it to `class-empty-package` | class-layout-helpers |
| `buildClassMagmaEdges` | `CucaDiagram.java:679-706` | `CucaDiagram.ts#applySingleStrategy` | T15; ELK T16 | class-dot-graph, class-elk-layout; 2 tests |

### `class-svek-pass0.ts` (180 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `svekPass0` | `SvekResult.java:69-135` | state of `SvekEdgeLine` and `LinkConstraint` (D5) | T13 | class-edge-geo; 1 tests |
| `runSvekPass1` | `SvekResult.java:69-135` | state of `SvekEdgeLine` and `LinkConstraint` (D5) | T13 | layout-ink-extent; 1 tests |

Types: `ConstraintLink`, `SvekDrawState`. They go with the functions above.

### `class-shield-helpers.ts` (298 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `isRowPortKind` | `Link.java:227-231` | `SvekNode.ts` | T11: moves beside `class-port-rows` | class-port-rows; 1 tests |
| `clipClusterEdgeEnds` | `SvekEdge.java:671-672` | `svek-edge-solve.ts` | T13; T14 for the tip note | class-edge-geo, note-layout-tip |
| `clusterMagneticBorder` | `Cluster.java:726-757` | `Cluster.ts` | T13 | —; 2 tests |
| `clusterClipRect` | `ClusterDecoration.java:66-71` | `Cluster.ts` | T13 | layout |
| `applyClusterMagneticBorders` | `SvekEdge.java:927-931,938-941` | `SvekEdge.ts` | T13; T14 for the tip note | class-edge-geo, note-layout-tip; 1 tests |
| `packageEndpointAnchors` | `Bibliotekon.java:124-138` | `Bibliotekon.ts` | T12; ELK T16 | class-dot-graph, class-elk-layout |
| `shieldedClassifierIds` | `SvekNode.java:390-393` | `SvekNode.ts` | T12 | class-dot-graph; 1 tests |

Types: `ClipRect`, `MagneticClusterBox`. They go with the functions above.

### `class-hidetext-shield.ts` (104 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `hideTextShieldMarginsByEntity` | `EntityImageDescription.java:137` | `SvekNode.ts`; the shield itself is the D2 adapter's | T11 moves the shield to the adapter, T12 drops the rest | class-dot-graph |

### `class-entity-port.ts` (136 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `entityPortRank` | `EntityPosition.java` | `EntityPosition.ts` | T12; `renderer-entity-port` reads the entity | class-dot-clusters, class-geo-builders-port, renderer-entity-port |
| `clusterPortRanks` | `ClusterDotString.java:135-139` | `cluster-dot-string.ts` | T12 | class-dot-clusters |
| `applyEntityPortShapes` | `SvekNode.java:204-211` | `cluster-dot-string.ts` | T12 | class-dot-graph |
| `mergePortAnchorNodes` | `ClusterDotString.java:148-149` | `cluster-dot-string.ts` | T12 | class-dot-graph |

### `class-hexagon-leaf.ts` (92 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `isHexagonLeaf` | `EntityImageDescription.java:127` | D2 adapter: `ShapeType.HEXAGON`; `SvekNode.ts` keeps the polygon | T11: moves beside the adapter | class-port-rows; 1 tests |
| `stampHexagonLeaves` | `SvekResult.java:130-135` | D2 adapter: `ShapeType.HEXAGON`; `SvekNode.ts` keeps the polygon | T11, T12 | layout |

### `class-leaf-magnetic-border.ts` (57 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `leafMagneticRects` | `SvekEdge.java:927-941` | `SvekEdge.ts`; the border is the D2 adapter's | T11, T13 | layout |

### `class-role-margins.ts` (112 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `mergeMarginMaps` | `Margins.java:56-62` | `SvekNode.ts`, `svek-edge-line.ts` (T3) | T12 | — |
| `mergeMargins` | `Margins.java:56-62` | `SvekNode.ts`, `svek-edge-line.ts` (T3) | T12 | — |
| `roleMarginsByEntity` | `Margins.java:56-62` | `SvekNode.ts`, `svek-edge-line.ts` (T3) | T12 | —; 1 tests |
| `entityMarginsByEntity` | `Kal.java:106-121` | `SvekNode.ts`, `svek-edge-line.ts` (T3) | T12 | class-dot-graph |

### `class-geo-builders.ts` (463 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `buildClassifierGeos` | `DotStringFactory.java:362-470` | read-back `class-svek-read.ts` | T12 | class-elk-layout, layout |
| `buildNamespaceGeos` | `DotStringFactory.java:425-433` | read-back `class-svek-read.ts` | T12 | layout; 1 tests |
| `degenerateSingleClassifier` | `DotData.java:69-71` | read-back `class-svek-read.ts` | T12 | layout |

Types: `ClassifierGeoOptions`, `NamespaceGeoInputs`. They go with the functions above.

### `class-geo-builders-degenerate-ink.ts` (51 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `degenerateEnsureVisibleInk` | `LimitFinder.java:217-225` | none: leaf ink (D4) | stays until #303 | class-geo-builders |

### `class-geo-builders-degenerate-note.ts` (110 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `DEGENERATE_NEAR_MARGIN` | `GraphvizImageBuilder.java:216-221` | `EntityImageDegenerated.ts` | T12 | class-geo-builders |
| `degenerateNoteGeo` | `GraphvizImageBuilder.java:214-221` | `EntityImageDegenerated.ts` | T12 | class-geo-builders |

### `class-geo-builders-fields.ts` (106 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `inkBodyFields` | port-only (geo payload) | read-back | stays (renderer inputs) until #303 | class-geo-builders |
| `badgeFields` | port-only (geo payload) | read-back | stays (renderer inputs) until #303 | class-geo-builders |
| `protectedBorderField` | port-only (geo payload) | read-back | stays (renderer inputs) until #303 | class-geo-builders |
| `assocCircleBookkeepingFields` | port-only (geo payload) | read-back | stays (renderer inputs) until #303 | class-geo-builders |
| `shadowingField` | `EntityImageObject.java:188` | read-back | stays (renderer inputs) until #303 | class-geo-builders |

### `class-geo-builders-port.ts` (212 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `portFrontierBox` | `Cluster.java:410-430` | `cluster-layout-frontier.ts` | T14 | —; 1 tests |
| `clusterTitleAndAttributeWidth` | `Cluster.java:261-268,427` | `cluster-layout-frontier.ts` | T14 | —; 1 tests |
| `graphvizClusterBoxes` | `Cluster.java:511-512` | `cluster-layout-frontier.ts` | T14 | class-geo-builders |
| `clusterFrontierBox` | `Cluster.java:410-430` | `cluster-layout-frontier.ts` | T14 | class-geo-builders |
| `entityPortUpPosition` | `EntityImagePort.java:75-81` | `cluster-layout-frontier.ts` | T14 | —; 1 tests |
| `entityPortSymbolInk` | `SvekResult.java:130-135` | `cluster-layout-frontier.ts` | T14 | —; 1 tests |
| `stampEntityPortLeaves` | `Cluster.java:410-430` | `cluster-layout-frontier.ts` | T14 | class-geo-builders |

Types: `PortBox`, `PortFrontierInput`, `ClusterFrontierCtx`. They go with the functions above.

### `layout-ink-extent.ts` (485 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `computeClassBorderRectDims` | `TextBlockExporter.java:215-232` | `SvekResult.ts`; the walk is D4's `minMaxOf` | T12: leaves and clusters stay, the edge arms go | —; 1 tests |
| `computeClassRawInkDims` | `SvekResult.java:126-135` | `SvekResult.ts`; the walk is D4's `minMaxOf` | T12: leaves and clusters stay, the edge arms go | —; 4 tests |
| `applyClassDocumentMargin` | `SvekResult.java:126-135` | `SvekResult.ts`; the walk is D4's `minMaxOf` | T12: leaves and clusters stay, the edge arms go | class-elk-layout, class-geo-builders, class-geo-builders-degenerate-note, layout; 1 tests |
| `classDocumentMargin` | `TextBlockExporter.java:510-516` | `SvekResult.ts`; the walk is D4's `minMaxOf` | T12: leaves and clusters stay, the edge arms go | class-elk-layout, class-geo-builders, class-geo-builders-degenerate-note, layout |
| `documentMarginField` | `SvekResult.java:126-135` | `SvekResult.ts`; the walk is D4's `minMaxOf` | T12: leaves and clusters stay, the edge arms go | class-elk-layout |
| `computeClassDocumentDims` | `SvekResult.java:126-135` | `SvekResult.ts`; the walk is D4's `minMaxOf` | T12: leaves and clusters stay, the edge arms go | —; 1 tests |
| `computeClassInkShift` | `SvekResult.java:133` | `SvekResult.ts`; the walk is D4's `minMaxOf` | T12: leaves and clusters stay, the edge arms go | —; 1 tests |
| `assembleShiftedGeometry` | `SvekResult.java:126-135` | `SvekResult.ts`; the walk is D4's `minMaxOf` | T12: leaves and clusters stay, the edge arms go | layout |

Types: `ClassInkOptions`, `ClassDocumentDims`, `InkShift`. They go with the functions above.

### `class-ink-dot-path.ts` (37 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `drawnEdgePoints` | `LimitFinder.java:190-194` | `SvekEdge.ts` through `runInkWalk` | T13 | class-edge-geo, class-edge-label-attach, class-edge-role-label-anchor, class-ink-box, class-svek-pass0; 3 tests |

### `class-ink-note.ts` (57 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `addNoteInk` | `LimitFinder.java:190-194` | none: note ink (D4) | T14: stays without its `SvekEdge` reads | class-ink-box |

### `class-ink-edge-label-margin.ts` (94 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `addEdgeLabelMarginInk` | `TextBlockUtils.java:64-68` | `SvekEdge.ts` through `runInkWalk` | T13 | class-ink-box |
| `addMultiLineLabelMarginInk` | `SvekEdge.java:296-306` | `SvekEdge.ts` through `runInkWalk` | T13 | class-ink-box |
