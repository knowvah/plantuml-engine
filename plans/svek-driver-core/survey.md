# sdc T2: method-by-method survey of the svek driver layer

Upstream root `~/git/knowvah/plantuml/src/main/java/net/`; `svek/` and `dot/` mean `sourceforge/plantuml/svek/` and
`sourceforge/plantuml/dot/`. Measured on `16049e62d` + the T0 brief commit. "AL" = legacy activity
(`src/diagrams/activity-legacy/`), "CE" = Chen EER (`src/diagrams/cheneer/`). "Reached" says whether the engine's
goldens reach the method today (read from the copy's call sites; `n/a` where no copy exists and the branch needs a
feature neither engine has). Every row names the task that ports it.

## Port conventions the seam imposes (read before the tables)

These follow from D2 (the `DotInputGraph` is the port's form of the DOT string and does not change) and from D4 (the
snapshot is byte-identical):

1. **DOT ids.** Upstream writes `sh%04d` (the `SvekNode` colour, `SvekNode.java:108-110`) and `cluster<color>`
   (`Cluster#getClusterId`). The seam is keyed by stable ids: every engine writes the entity uid
   (`Entity#getUid`, `ent%04d`) as the node id and the DOT-text view (`src/core/svek-dot-sequence.ts`) re-derives
   `sh####` and the colours by replaying upstream's `ColorSequence` order. AL and CE write `cluster<n>` (1-based, in
   `openCluster` order) and `edge-<n>` (in `addLine` order). The core classes keep upstream's `uid`/`color` fields
   (they are what `getUid`/`getColor` answer) and emit the seam ids in `appendShape`/`appendLine`.
2. **Edge order.** `createDotString` writes `lines0`, the clusters, then `lines1` (`DotStringFactory.java:209-216`).
   The seam's builder (`src/core/svek-dot-lines0.ts`, `graph-layout-build*.ts`) performs that split itself from the
   `allLines` order, so the `DotInputGraph` lists edges in `allLines` order.
3. **The read.** `solve` reads node corners, polygons, cluster boxes, title tables and splines from the
   `DotLayoutResult` (`graph-layout-svek-read.ts`, D2), never from SVG text: `getClusterIndex`, `SvgResult`,
   `getXY` and `getPathIndex` have no text to search. `isLayoutComplete` asks the same question of the result.
4. **No executor.** `getGraphvizVersion` answers the modern-graphviz `GraphvizVersion` the oracles were rendered
   with (`useShieldForQuantifier` false, `useProtectionWhenThereALinkFromOrToGroup` true, `useXLabelInsteadOfLabel`
   false, `ignoreHorizontalLinks` false: `GraphvizVersionFinder.java:84-110` for any version > 2.30 other than
   2.39/2.40). `illegalDotExe` is false (dot-engine is always present, as `TeaVM.isTeaVM()` answers at
   `DotStringFactory.java:371-373`), so `error`/`getDotExe` are unreachable.

## `svek/CucaDiagramFileMaker.java` (71) — T8

| Member | Upstream | Port today | Reached | Task |
|---|---|---|---|---|
| ctor `(diagram)` | `:52-54` | nowhere (AL `layout.ts` calls the simplifier and builder directly) | AL, CE | T8 |
| ctor `(diagram, root)`: `new Bibliotekon(links)`, root `Cluster`, `ClusterManager` | `:56-62` | nowhere; AL `DotBuilder` holds the equivalent state | AL, CE | T8 |
| `getBibliotekon` | `:64-66` | nowhere | AL, CE | T8 |
| `getTextBlock` (abstract) | `:68-69` | n/a | — | T8 |

## `svek/CucaDiagramFileMakerSvek.java` (116) — T8

| Member | Upstream | Port today | Reached | Task |
|---|---|---|---|---|
| ctor | `:54-57` | nowhere | AL, CE | T8 |
| `getTextBlock`: simplifier dispatch, `DotStringFactory`, `DotData`, `GraphvizImageBuilder`, `buildImage` | `:59-88` | AL `layout.ts#layoutActivityLegacy` + `layout-geometry.ts#solveActivityLegacy`; CE `layout.ts` + `layout-geometry.ts` | AL, CE (STATE branch: no engine) | T8 |
| `getOrderedLinks` | `:90-96` | AL `activity-legacy-links.ts#getOrderedLinks`; CE `cheneer-links.ts#getOrderedLinks` | AL, CE | T8 |
| `addLinkNew` | `:98-114` | same two files | AL, CE | T8 |

## `svek/GraphvizImageBuilder.java` (471) — T7

| Member | Upstream | Port today | Reached | Task |
|---|---|---|---|---|
| fields, ctor | `:92-114` | AL `DotBuilder` ctor | AL, CE | T7 |
| `getDefaultStyleDefinitionArrow` | `:116-122` | AL `activity-legacy-edge-text.ts#arrowSignature`; CE `cheneer-edge-text.ts#arrowSignature` | AL, CE | T7 |
| `getStyleArrowCardinality` | `:124-130` | AL `#cardinalitySignature`; CE `#cardinalitySignature` | AL, CE | T7 |
| `isOpalisable` | `:132-147` | AL `renderer-opale.ts#isOpalisable` (applied at draw time) | AL (notes) | T7 |
| `EntityImageSimpleEmpty` (all members) | `:150-200` | AL `layout.ts#emptyGeometry` + `renderer.ts#emptyBlock` (10x10) | AL | T7 |
| `getBackcolor` | `:202-205` | AL `renderer-document.ts#calculateBackColor` (document style) | AL, CE (degenerated only) | T7 |
| `buildImage`: empty / degenerated exits | `:209-221` | AL `layout.ts` (empty; one leaf throws `unported: EntityImageDegenerated`); CE `layout.ts` (empty and degenerated) | AL empty; CE empty and degenerated | T7 |
| `buildImage`: `removeIrrelevantSametail` | `:222` | nowhere | AL, CE (no extends decor: no-op) | T7 (via `DotData`) |
| `buildImage`: `printGroups(root)`, `printEntities(getUnpackagedEntities())` | `:224-225` | AL `activity-legacy-dot.ts#buildActivityLegacyDot`; CE `cheneer-dot.ts#buildChenDot` | AL, CE | T7 |
| `buildImage`: `reserveRoomForRoles` loop | `:227-235` | nowhere | n/a (no role on AL/CE links) | T7 |
| `buildImage`: one `SvekEdge` per link, label/cardinality fonts, `addLine` | `:237-251` | AL `activity-legacy-dot.ts#buildEdges`; CE `cheneer-dot.ts#buildEdges` | AL, CE | T7 |
| `buildImage`: opale fold (`setOpaleLine`, `setOpale`) | `:253-268` | AL `renderer-opale.ts#bindOpaleNotes` | AL | T7 |
| `buildImage`: `catch (IllegalStateException)` drops the link | `:269-271` | AL `buildEdges#hasNode`; CE `isDrawable` | AL, CE | T7 |
| `buildImage`: `illegalDotExe`/`error`, `basefile`/svek trace | `:274-282` | nowhere | unreachable (convention 4) | T7 (journal) |
| `buildImage`: `getSvg`, `isLayoutComplete` + newrank retry | `:288-302` | AL `layout-geometry.ts#solveActivityLegacy` (`layoutGraph`; no retry) | AL, CE | T7 |
| `buildImage`: `solve`, `new SvekResult`, `maxX` | `:306-318` | AL `layout-geometry.ts`, `renderer-svek-result.ts`; CE twins | AL, CE | T7 |
| `isSvekTrace` | `:321-324` | nowhere | unreachable (no trace file) | T7 (port, unit test) |
| `extractGraphvizVersion` | `:326-333` | nowhere | unreachable (no SVG text) | T7 (journal) |
| `onlyOneLink` | `:335-348` | AL `renderer-opale.ts#onlyOneLink` | AL | T7 |
| `error` | `:350-366` | nowhere | unreachable (convention 4) | T7 (journal) |
| `printEntities` | `:368-375` | AL `DotBuilder#printEntities`; CE `printEntities` | AL, CE | T7 |
| `printEntity` (`createNode`, `clusterManager.addNode`) | `:377-384` | AL `DotBuilder#printEntity` | AL, CE | T7 |
| `printEntityInternal` (`getSvekImage` override, `sameClassWidth`, `createEntityImageBlock`) | `:386-402` | AL `DotBuilder#printEntityInternal` (`createEntityImageBlockInternal`); CE `printEntities` | AL, CE (`sameClassWidth`: n/a) | T7 |
| `getMaxWidth` | `:404-417` | nowhere | n/a (`sameClassWidth` + class leaves) | T7 (port, unit test) |
| `getUnpackagedEntities` | `:419-426` | AL `activity-legacy-dot.ts#getUnpackagedEntities`; CE twin | AL, CE | T7 |
| `printGroups` (empty package → `EMPTY_PACKAGE`) | `:428-443` | AL `DotBuilder#printGroups` | AL | T7 |
| `printGroup` (`CONCURRENT_STATE` skip, header, open, leaves, sub-groups, close) | `:445-456` | AL `DotBuilder#printGroup` (+ the `UnsupportedOperationException` guard of a nested inner group) | AL | T7 |
| `getWarningOrError` | `:458-470` | nowhere | n/a (no caller in AL/CE) | T7 (port, unit test) |

## `svek/DotStringFactory.java` (690) — T6

| Member | Upstream | Port today | Reached | Task |
|---|---|---|---|---|
| fields, ctor | `:71-82` | nowhere | AL, CE | T6 |
| `getBibliotekon` | `:84-86` | nowhere | AL, CE | T6 |
| `setNewrank` / `newrank` | `:88-99` | nowhere (`DotInputGraph` has no `newrank`) | unreachable (convention 3: the read is complete or throws) | T6 |
| `isLayoutComplete` | `:104-115` | nowhere | AL, CE (always true) | T6 |
| `getHorizontalDzeta` | `:117-126` | AL `activity-legacy-spacing.ts#getSeparators`; CE `cheneer-spacing.ts#getSeparators` | AL, CE | T6 |
| `getVerticalDzeta` (kermor `/100`) | `:128-139` | same | AL, CE | T6 |
| `createDotString`: nodesep/ranksep, `dotStrings` (`ranksep`/`nodesep` rewrite, other lines verbatim) | `:141-176` | AL `separatorAttrs` (`omitSepAttrs` for the nested pass); CE `buildChenDot` + `skekGraphAttrs` (aspect/ratio) | AL, CE | T6 |
| `createDotString`: `newrank`, `remincross`, `searchsize` | `:177-185` | the seam writes `remincross`/`searchsize` itself | AL, CE | T6 |
| `createDotString`: splines/forcelabels, rankdir | `:190-203` | AL/CE `linetype`, `rankDir` | AL, CE | T6 |
| `createDotString`: `manageMinMaxCluster` | `:205`, `:234-267` | the seam: `DotInputCluster.swimlane` → `svek-dot-swimlane.ts` (`graph-layout-build.ts:394`); `Cluster#getMinPoint`/`getMaxPoint` answer only under `useSwimlanes(ACTIVITY)` (`Cluster.java:715-727`), so legacy activity swimlanes reach it | AL | T6 |
| `createDotString`: kermor branch (`printCluster3_forKermor`) | `:207-215` | AL `implicitSpecialPoints` + `kermor: true` | AL | T6 |
| `createDotString`: `printCluster1`, `lines0`, `printCluster2`, `lines1` | `:216-228` | AL `DotBuilder#dotClusterOf`/`finishClusters` + `dotEdgeOf`; CE `dotEdgeOf` (convention 2) | AL, CE | T6 |
| `manageMinMaxCluster` | `:234-267` | the seam (`svek-dot-swimlane.ts`, from `DotInputCluster.swimlane`) | AL (swimlanes) | T6 |
| `getMinRankSep` | `:269-277` | AL `activity-legacy-spacing.ts#getMinRankSep`; CE `MIN_RANKSEP*` | AL, CE | T6 |
| `getMinNodeSep` | `:279-287` | AL `#getMinNodeSep`; CE `MIN_NODESEP` | AL, CE | T6 |
| `getGraphvizVersion`, `getGraphvizVersionInternal` | `:289-311` | nowhere | AL, CE (constant, convention 4) | T6 |
| `getSvg` | `:313-369` | AL/CE `layout-geometry.ts` → `layoutGraph` | AL, CE | T6 |
| `illegalDotExe` | `:371-380` | nowhere | constant false (convention 4) | T6 |
| `getDotExe` | `:382-389` | nowhere | unreachable | T6 (journal) |
| `solve`: node moves by shape, polygons | `:393-436` | AL `layout-geometry.ts#nodesOf`/`storePolygons`; CE `layout-geometry.ts` | AL, CE | T6 |
| `solve`: clusters, titles, kermor notes | `:438-468` | AL `layout-geometry.ts#clustersOf` | AL (kermor notes: n/a) | T6 |
| `solve`: `solveLine` per line | `:470-471` | AL `#edgesOf` + `#simulateCompound`; CE `#edgesOf` | AL, CE | T6 |
| `solve`: `alignEdgesAtLabelNodes` (ORTHO) | `:473-475` | nowhere | n/a (`transition_` leaves are state's) | T6 (port, unit test) |
| `solve`: `manageCollision` per line | `:477-478` | AL `renderer-edge.ts#endText` (applied at draw time) | AL, CE (quantifiers) | T6 |
| `alignEdgesAtLabelNodes` | `:500-517` | nowhere | n/a | T6 (unit test) |
| `alignEdgesThroughLabel` | `:519-559` | nowhere | n/a | T6 (unit test) |
| `insertCornersForAlignment` | `:561-607` | nowhere | n/a | T6 (unit test) |
| `rebuildPathWithCorner` | `:609-662` | nowhere | n/a | T6 (unit test) |
| `getClusterIndex` | `:664-676` | nowhere | unreachable (convention 3) | T6 (journal) |
| `moveDelta` | `:678-689` | AL/CE `renderer-svek-result.ts` (one translate) | AL, CE | T6 |

## `svek/SvekNode.java` (513) — T4

| Member | Upstream | Port today | Reached | Task |
|---|---|---|---|---|
| fields, `getEntityPosition`, `getCluster`/`setCluster`, `toString`, `getTogether` | `:62-104` | nowhere | AL, CE (fields); `getTogether` n/a | T4 |
| ctor (`ColorSequence`, `sh%04d`) | `:106-112` | AL `DotBuilder#printEntity` (record); CE `printEntities` | AL, CE | T4 |
| `getDimImage`, `getType`, `getWidth`, `getHeight` | `:114-130` | AL/CE node records (`width`/`height`) | AL, CE | T4 |
| `appendShape` (plain node) | `:132-172` | AL `buildActivityLegacyDot` node map + `dotShapeOf`; CE twin | AL, CE | T4 |
| `appendShape` → `appendLabelHtmlSpecialForLink` (ports) | `:134-137`, `:263-292` | description/class (`portRows`) | n/a | T4 (unit test) |
| `appendShape` → `appendLabelHtmlSpecialForPort` | `:139-142`, `:193-214` | state (`EntityImagePort`) | n/a | T4 (unit test) |
| `appendShape` → `appendHtml` (circle inside, shielded) | `:144-152`, `:227-261` | class (`shield`) | n/a | T4 (unit test) |
| `getLayoutWidth`, `getMaxWidthFromLabelForEntryExit` | `:174-191` | nowhere (Smetana) | n/a | T4 (port; throws for non-port images) |
| `shield` | `:216-225` | class/description | n/a | T4 |
| `appendTr`, `appendTd` (both) | `:294-319` | `graph-layout-build-portcluster.ts` | n/a | T4 |
| `appendShapeInternal` | `:321-344` | AL/CE `dotShapeOf` | AL, CE | T4 |
| `getUid` | `:346-351` | nowhere (seam id = entity uid) | AL, CE | T4 |
| `getMinX`/`getMinY`/`getImage`/`getPosition`/`getSize`/`getRectangleArea` | `:353-375` | AL `ActivityLegacyNodeGeo` (`x`/`y`) | AL, CE | T4 |
| `isShielded` | `:377-390` | `graph-layout.types.ts#qualifierShielded` (class) | AL, CE (always false: no Kal, zero shield) | T4 |
| `resetMove`, `moveDelta` | `:392-400` | AL/CE `renderer-svek-result.ts` (one translate) | AL, CE | T4 |
| `isHidden` | `:402-404` | AL `renderer-svek-result.ts#drawU` (`image.isHidden()`) | AL, CE | T4 |
| `setPolygon`/`getPolygon` | `:406-414` | AL `NodePolygonStore` | AL (octagon) | T4 |
| `getPoint2D`, `getOverscanX` | `:416-422` | nowhere | n/a | T4 |
| `addImpact` | `:424-426` | nowhere | n/a (lollipop) | T4 |
| `drawKals`, `fixOverlap`, `fixHoverlap`, `drawList` | `:428-462` | `class` engine's Kal path | n/a (AL/CE have no Kal) | T4 |
| `getMagneticBorder` | `:480-505` | AL `renderer-edge.ts` (cluster magnets only) | AL, CE (`MagneticBorderNone` images) | T4 |
| `getBestMatch` | `:507-510` | nowhere | n/a | T4 |

## `svek/SvekEdge.java` construction half — T5

| Member | Upstream | Port today | Reached | Task |
|---|---|---|---|---|
| `getArrowDirection*`, `getArrowDirectionInRadian*` | `:181-217` | drawing half (`SvekEdge.ts`) / `StringWithArrow` unported | n/a (no link arrow) | T5 (port) |
| `getCluster2` | `:219-225` | AL `activity-legacy-dot-ends.ts#getCluster2`; CE `cheneer-dot.ts#getCluster2` | AL; CE (throws) | T5 |
| ctor: `useShieldForQuantifier` margins | `:231-239` | nowhere | unreachable (convention 4: false) | T5 |
| ctor: `Kal` | `:241-245` | class engine | n/a | T5 (unported throw kept: `Kal` lives in class's step) |
| ctor: `useRankSame`, `startUid`/`endUid`, `ltail`/`lhead` | `:247-258` | AL `edgeEndsOf`; CE `isDrawable` | AL, CE | T5 |
| ctor: `getColors().mute`, background, thickness, lollipop colour | `:260-270` | AL/CE `renderer-edge.ts` (`colorsOf`, `defaultThicknessOf`, `lightPaintOf`) | AL, CE | T5 |
| ctor: four `ColorSequence` values | `:275-278` | `svek-dot-sequence.ts` (text view) | AL, CE | T5 |
| ctor: `labelOnly` (`create0`, `SIMPLE_LINE`, `MaximumWidth`/`maxMessageSize`), magic arrows | `:280-307` | AL `activity-legacy-edge-text.ts#buildLabelOnly`; CE `cheneer-edge-text.ts#buildLabelOnly`/`createLabelBlock` | AL, CE (magic arrows: unported throw) | T5 |
| ctor: `note on link` merge, `divideLabelWidthByTwo` | `:309-326` | AL `mergedNoteDim` (string-measured box) | AL | T5 |
| ctor: quantifier blocks | `:328-338` | AL/CE `quantifierBlock` | AL (`if` conditions), CE | T5 |
| ctor: role blocks (`RoleLabels.create`) | `:340-348` | AL/CE `quantifierBlock` (plain display) | n/a (no role) | T5 |
| ctor: `labelShield` | `:350-353` | AL `LABEL_SHIELD` 0; CE `labelShield` | AL, CE | T5 |
| `reserveRoomForRoles`, `marginsForRole` | `:367-385` | nowhere | n/a | T5 |
| `addVisibilityModifier` | `:389-401` | AL/CE `addVisibilityModifier` (margin only) | AL, CE (modifier: n/a) | T5 |
| `getMessageTextAlignment` | `:403-408` | AL/CE `getDefaultTextAlignment(CENTER)` | AL, CE | T5 |
| `hasNoteLabelText`, `getLinkArrow` | `:410-416` | AL/CE `labelDim !== undefined` | AL, CE | T5 |
| `appendLine` | `:418-507` | AL `activity-legacy-dot.ts#dotEdgeOf`; CE `cheneer-dot.ts#dotEdgeOf`/`addLabel` | AL, CE | T5 |
| `eventuallyDivideByTwo` | `:509-514` | AL `dotEdgeOf` (`divideLabelWidthByTwo`) | AL | T5 |
| `rankSame` | `:516-525` | `svek-dot-emit` (rank=same) | n/a (`useRankSame` false) | T5 |
| `appendTable` (both) | `:527-547` | AL/CE `Math.trunc` of the dims | AL, CE | T5 |
| `getStartUidPrefix`, `getEndUidPrefix` | `:549-555` | nowhere | n/a | T5 |
| `getExtremitySpecial`/`getExtremitySimplier`/`getExtremity` | `:557-646` | drawing half (`svek-edge-extremity.ts`) | AL, CE (SIMPLEST) | drawing half (exists) |
| `getPathIndex`, `isMissingFrom` | `:648-675` | nowhere | AL, CE (convention 3: spline present) | T5 |
| `solveLine`: path, reversal, `dotPathInit`, `simulateCompound` | `:677-720` | AL `layout-geometry.ts#edgesOf`/`simulateCompound` (reversal: the read's `reversed`) | AL, CE | T5 |
| `solveLine`: extremities (`SIMPLEST`) | `:722-750` | drawing half | AL, CE | drawing half |
| `solveLine`: lollipop impact | `:752-756` | nowhere | n/a | T5 |
| `solveLine`: label / tail / head XY | `:779-806` | AL `ActivityLegacyEdgeGeo#labelX…headLabelY`, `renderer-edge.ts#endText` | AL, CE | T5 |
| `solveLine`: `isOpalisable` → `setOpale(false)` | `:808-809` | AL `renderer-opale.ts#bind` | AL | T5 |
| `getSvekNode1/2`, `getSvekCluster1/2` | `:839-853` | AL `renderer-edge.ts#magnetFields` | AL, CE | T5 |
| `isOpalisable`, `getXY` | `:855-866` | AL `renderer-opale.ts` (`SINGLE_BEZIER_POINTS`) | AL | T5 |
| `getDecorDzeta`, `getHorizontalDzeta`, `isHorizontal`, `getVerticalDzeta` | `:1190-1235` | AL `activity-legacy-spacing.ts`; CE `cheneer-spacing.ts` | AL, CE | T5 |
| `manageCollision` | `:1236-1249` | `core/svek/quantifier-collision.ts#manageCollision` (called by AL `renderer-edge.ts`) | AL, CE | T5 |
| `moveDelta`, `getDotPath`, `getLength`, `setOpale`, `isOpale`, `isLinkFromOrTo`, `isHidden`, `sameConnections`, `isAutolink`, `getMyPoint`, `isLink`, `getStart/EndContactPoint`, `moveStart/EndPoint`, `replaceDotPath` | `:1270-1392` | AL `isThereALinkFromOrToGroup`, `renderer-svek-result.ts` | AL, CE | T5 |

## `svek/SvekResult.java` (152) — T8

| Member | Upstream | Port today | Reached | Task |
|---|---|---|---|---|
| ctor | `:64-67` | AL `renderer-svek-result.ts#ActivityLegacySvekResult`; CE `renderer-svek-result.ts#ChenSvekResult` | AL, CE | T8 |
| `drawU` (clusters, nodes with `Untranslated`, `computeKal`, edges with shared ids) | `:69-101` | AL/CE `renderer-svek-result.ts#drawU` | AL, CE | T8 |
| `computeKal` | `:103-108` | nowhere | AL, CE (no Kal: no-op) | T8 |
| `getDefaultStyleDefinition` | `:110-115` | `SvekEdge.ts#getDefaultStyleDefinition` | AL, CE | T8 |
| `getBackcolor` | `:117-122` | AL `renderer-document.ts#calculateBackColor` | AL, CE | T8 |
| `calculateDimension` (one-time `moveDelta`) | `:124-134` | `SvekResult.ts#svekDimension`/`svekInkShift` + engine translate | AL, CE | T8 |
| `getShapeType`, `getShield`, `isHidden`, `getOverscanX` | `:136-150` | AL `InnerActivity` wrapper | AL (nested) | T8 |

## `svek/Bibliotekon.java` (221) — T3

| Member | Upstream | Port today | Reached | Task |
|---|---|---|---|---|
| fields, ctor | `:51-66` | `core/abel/Bibliotekon.ts` (stub, `getNodeUid` only) | AL, CE | T3 |
| `getColorSequence` | `:68-70` | nowhere | AL, CE | T3 |
| `createNode` | `:72-77` | AL `DotBuilder#printEntity` | AL, CE | T3 |
| `getCluster` | `:79-85` | AL `edgeEndsOf#getCluster2` (same search) | AL | T3 |
| `addLine`, `first` (`lines0`/`lines1`, note-label ordering) | `:87-114` | `svek-dot-lines0.ts` (text view, from `allLines`) | AL, CE | T3 |
| `addCluster` | `:116-118` | AL `DotBuilder#printGroup` (`clusters.push`) | AL | T3 |
| `getNode` | `:120-122` | AL `NodePolygonStore#getNode` (polygons only) | AL, CE | T3 |
| `getNodeUid` (`:h` when shielded, special point for a group) | `:124-138` | AL `activity-legacy-dot-ends.ts#getNodeUid`; `Link#getEntityPort*` via the stub | AL, CE | T3 |
| `getWarningOrError` | `:140-153` | nowhere | n/a | T3 |
| `getMaxX` | `:155-164` | nowhere | AL, CE (`buildImage` stores it) | T3 |
| `allLines`, `lines0`, `lines1`, `allCluster`, `allNodes` | `:166-184` | AL `DotBuilder` arrays | AL, CE | T3 |
| `getAllLineConnectedTo` | `:186-193` | nowhere | n/a (`alignEdgesThroughLabel`) | T3 |
| `getLine` | `:195-201` | nowhere | n/a | T3 |
| `getOnlyOther` | `:203-212` | nowhere | n/a (state images) | T3 |
| `getLeaf` | `:214-220` | nowhere | n/a (`alignEdgesAtLabelNodes`) | T3 |

## `svek/ClusterManager.java` (74) — T3

| Member | Upstream | Port today | Reached | Task |
|---|---|---|---|---|
| ctor | `:45-48` | nowhere | AL, CE | T3 |
| `addNode` | `:50-52` | AL `DotBuilder#printEntity` (`members`) | AL, CE | T3 |
| `openCluster` (`createChild`, `addCluster`) | `:54-57` | AL `DotBuilder#printGroup` | AL | T3 |
| `closeCluster` | `:59-64` | AL (recursion returns) | AL | T3 |
| `getBibliotekon`, `getCurrent` | `:66-72` | nowhere | AL, CE | T3 |

## `svek/ColorSequence.java` (48) — T3

| Member | Upstream | Port today | Reached | Task |
|---|---|---|---|---|
| `cpt`, `getValue` (first value 2) | `:42-46` | `svek-dot-sequence.ts#Seq` (text view) | AL, CE | T3 |

## `dot/DotData.java` (182) — T3

| Member | Upstream | Port today | Reached | Task |
|---|---|---|---|---|
| fields, ctor | `:54-96` | AL `ActivityLegacyDotScope` (+ `rootScope`, `GroupMakerActivity#dotScope`) | AL, CE | T3 |
| `getRootGroup` | `:65-67` | AL `rootScope` | AL, CE | T3 |
| `isDegeneratedWithFewEntities` | `:69-71` | AL `layout.ts#isDegeneratedWithFewEntities` | AL, CE | T3 |
| `isHideEmptyDescriptionForState` | `:73-75` | core `CucaDiagram#isHideEmptyDescriptionForState` | AL, CE (passed to images) | T3 |
| `geDiagramType`, `getSkinParam` | `:77-83` | AL/CE diagram getters | AL, CE | T3 |
| `getGroupHierarchy`, `getLinks`, `getLeafs`, `getTopParent`, `isEmpty`, `getPortionShower` | `:98-120` | AL `ActivityLegacyDotScope` members | AL, CE | T3 |
| `removeIrrelevantSametail`, `getLinksOfThisLeaf`, `getLeaf` | `:122-180` | nowhere | AL, CE (no extends decor; a sametail only under `groupInheritance`) | T3 |

## `svek/GroupMakerActivity.java` (156) — T8

| Member | Upstream | Port today | Reached | Task |
|---|---|---|---|---|
| `InnerGroupHierarchy` (`getRootGroup` throws, `getChildrenGroups`, `isEmpty`) | `:69-87` | AL `GroupMakerActivity#innerGroupHierarchy` | AL | T8 |
| ctor | `:89-94` | AL ctor (+ the measurer, port-only) | AL | T8 |
| `getPureInnerLinks` | `:96-107` | AL `#getPureInnerLinks` | AL | T8 |
| `getDefaultStyleDefinitionGroup` | `:109-111` | AL same | AL | T8 |
| `getImage` (empty → `EntityImageState`; nested builder; `INNER_ACTIVITY` → `InnerActivity`; else throws) | `:113-150` | AL `#getImage` | AL | T8 |
| `getColor` (`Rose#getHtmlColor`) | `:152-155` | AL `getHtmlColor` | AL | T8 |

## `dot/CucaDiagramSimplifierActivity.java` (70) — T8

| Member | Upstream | Port today | Reached | Task |
|---|---|---|---|---|
| `simplify` | `:52-68` | AL `CucaDiagramSimplifierActivity#simplify` | AL | T8 |

## `ISkinParam` / `Pragma` / `CucaDiagram` members the layer reads

Core `ISkinParam` (`src/core/abel/ISkinParam.ts`) is a consumed slice; the core classes type the skin param against a
structural slice of their own (the existing `GeneralImageBuilder.ts#EmptyPackageSkinParam` convention), which both
engine skin params satisfy (`activity-legacy-skin-param.ts`, `cheneer-skin-param.ts`).

| Member | Read by | AL | CE | Core |
|---|---|---|---|---|
| `getNodesep`, `getRanksep` | `createDotString` `:144-157` | yes | yes | slice (both engines) |
| `getDotSplines` | `createDotString` `:190`, `solve` `:474` | yes | yes | slice |
| `getRankdir` | `createDotString` `:199` | yes | yes | slice |
| `strictUmlStyle` | `isOpalisable` `:133` | yes | yes | `ISkinParam` |
| `sameClassWidth` | `printEntityInternal` `:389` | no | no | slice, optional (absent ⇒ false) |
| `getCurrentStyleBuilder`, `getIHtmlColorSet` | `getBackcolor`, `SvekResult` | yes | yes | `ISkinParamWithSimple` |
| `getBackgroundColor` | `EntityImageSimpleEmpty`, `SvekEdge` ctor `:264` | yes | yes | slice |
| `getThickness(arrow)` | `SvekEdge` ctor `:265` | yes | yes | slice |
| `maxMessageSize` | `SvekEdge` ctor `:291` | yes | yes | slice |
| `getDefaultTextAlignment` | `SvekEdge#getMessageTextAlignment` | yes | yes | `ISkinParam` |
| `useRankSame` | `SvekEdge` ctor `:247` | no (false) | no (false) | constant false (`SkinParam.java:1195-1197`) |
| `groupInheritance` | `DotData#removeIrrelevantSametail` `:140` | no | no | slice: `skinparam groupInheritance`, `Integer.MAX_VALUE` when absent or ≤ 1 (`SkinParam.java:1084-1087`) |
| `swimlanes` | `ClusterDotString` (AL), `Cluster#drawU` | yes | no | slice, optional |
| `getPragma().isTrue(KERMOR)` | `getVerticalDzeta`, `getMinRankSep`, `createDotString`, `solve` | yes | yes | `Pragma` (core) |
| `CucaDiagram#groups`, `leafs`, `getLinks`, `getRootGroup`, `getChildrenGroups`, `isEmpty`, `getSkinParam`, `getPragma`, `getDiagramType`, `getDotStringSkek`, `isHideEmptyDescriptionForState`, `getSource` | maker, `DotData`, simplifier, group maker | yes | yes | core `CucaDiagram` (`src/core/cucadiagram/CucaDiagram*.ts`, `TitledDiagram.ts`) |

## D6: leaf types handed to `printEntityInternal`

AL reaches (`createEntityImageBlockInternal` over the AL leaves, `ActivityDiagramFactory` commands): `ACTIVITY`,
`CIRCLE_START`, `CIRCLE_END`, `BRANCH`, `SYNCHRO_BAR`, `NOTE`,
`EMPTY_PACKAGE` (a muted empty partition), and the overridden autarkic group (`InnerActivity`/`EntityImageState`
through `getSvekImage`). CE reaches `CHEN_ENTITY`, `CHEN_RELATIONSHIP`, `CHEN_ATTRIBUTE`, `CHEN_CIRCLE`. Core
`GeneralImageBuilder.ts#createEntityImageBlockInternal` builds every one of them (it is what both copies call today,
`activity-legacy-dot.ts:193`, `cheneer-dot.ts:82`). **D6 holds.**

## D5: what the simplifier and the group maker read

`CucaDiagramSimplifierActivity#simplify` reads `diagram.groups()`, `Entity#isAutarkic`, `Entity#overrideImage`.
`GroupMakerActivity` reads `diagram.getLinks()`, `diagram.getChildrenGroups`, `diagram.isEmpty`,
`diagram.getSkinParam()` (`getValue` for `Rose#getHtmlColor`, `getCurrentStyleBuilder`), `diagram.getDiagramType()`,
`diagram.getSource()`, `diagram.getPragma()`, and `Entity` members (`countChildren`, `leafs`, `getGroupType`,
`getStereotype`, `getColors`, `getLocation`, `getParentContainer`, `isGroup`). Every one is a core `CucaDiagram`
(`src/core/cucadiagram/`, `src/core/TitledDiagram.ts`) or core `Entity` member; the engine copy's only
`ActivityDiagram`-typed reads are the skin param (`getValue`, `getCurrentStyleBuilder`: both on core `ISkinParam`) and
the measurer it takes as a port-only argument. **D5 holds.**

## Upstream branches neither engine reaches (ported with direct unit tests, README not-a-stop list)

`DotStringFactory#alignEdgesAtLabelNodes` and its three helpers (`transition_` leaves are state's), `SvekNode#appendLabelHtmlSpecialForLink`/`ForPort`/`appendHtml` (ports, shields),
`SvekNode#getLayoutWidth` (Smetana), `Bibliotekon#getAllLineConnectedTo`/`getLine`/`getOnlyOther`/`getLeaf`/
`getWarningOrError`, `GraphvizImageBuilder#getMaxWidth`/`getWarningOrError`/`isSvekTrace`,
`SvekEdge#reserveRoomForRoles`/`rankSame`, `DotData#removeIrrelevantSametail` with a sametail.

## Unreachable here (read, journaled, not ported as executors)

`GraphvizImageBuilder#error`, `#extractGraphvizVersion`, the `basefile` trace, `DotStringFactory#getDotExe`,
`#getClusterIndex`, `SvekEdge#getPathIndex`'s text search, `getXY`, the `GraphvizJsRuntimeException` retry of
`getSvg`: each searches graphviz SVG text or a dot executable, which the seam does not produce (conventions 3 and 4).
`newrank` retry: `layoutGraph` either lays out every node and edge or throws, so `isLayoutComplete` is true whenever
`solve` runs.
