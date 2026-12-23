# csd T2: method survey (2026-12-22, base `ebdeed9bb`)

Java lines are at the pin `1b659af4e` (D9). A line taken from a file's own doc comment may be an older pin's: re-read it
before you quote it.

## 1. Function table

One row per exported function, in [survey-layout.md](survey-layout.md) (layout and ink) and
[survey-lines.md](survey-lines.md) (lines, ELK, and files both halves read). `T<n>` is the task that retires or keeps it.
The importers are in `src/diagrams/class/` or its tests.

What ELK reads (D6, T16): `preMeasureClassifiers`, `buildClassifierGeos`, `shiftClassifierGeo`, the three
`*DocumentMargin` functions, `nonEmptyNamespaceIds`, `packageEndpointAnchors`, `buildClassMagmaEdges`,
`EDGE_DECORATION_MAP`, `decorName`, `classUidPlanInputFromAst`, `buildClassUidPlan`.

What the parser reads: all of `class-arrow-grammar`, `class-relationship-ast`, and `EDGE_DECORATION_MAP`.

### The 21 pinned forks of the layer

| file | class | task |
|---|---|---|
| `class-dot-clusters` | `GraphvizImageBuilder` | T12 |
| `class-dot-together` | `SvekNode` | T12 |
| `class-entity-port` | `SvekNode` | T12 |
| `class-hexagon-leaf` | `DotStringFactory` | T12 (what stays reads core's polygon) |
| `class-leaf-order` | `GraphvizImageBuilder` | T12 |
| `class-node-map-order` | `Bibliotekon` | T12 |
| `class-role-margins` | `GraphvizImageBuilder`, `SvekEdge` | T12 |
| `class-leaf-magnetic-border` | `SvekEdge`, `SvekNode` | T13 |
| `class-edge-label-attach`, `class-edge-label-sprite-runs`, `class-ink-dot-path` | `SvekEdge` | T13 |
| `class-kal-overlap` | `SvekResult` | T13 |
| `class-ink-note` | `SvekEdge` | T14 |
| `note-freestanding` | `GraphvizImageBuilder` | T14 |
| `note-hidden` | `SvekResult` | T14 |
| `renderer-group`, `renderer-note-dispatch` | `SvekResult` | T14: the code draws strings until #302/#304; it reads the hidden state from core |
| `class-arrow-grammar`, `class-relationship-ast` | `SvekEdge` | T13: parser code; the comment cites the line half it feeds, which moves to core |

## 2. Leaf table

Sizes come from `measureClassifier` (`class-layout-helpers.ts`) through `preMeasureClassifiers`, notes from
`measureNote`. "Core" is what `GeneralImageBuilder.ts` builds today; a class exists for some leaves it does not build.
`AbstractEntityImage#isHidden` (`:63-66`) is the entity's own for every leaf.

| leaf type | upstream image | size | shape | shield | ports | core |
|---|---|---|---|---|---|---|
| `isLikeClass` | `EntityImageClass`, in `EntityImageProtected(…, 20)` with a neighborhood (`GeneralImageBuilder.java:110-117`) | `measureClassifier`, then `max(w, paramSameClassWidth)` and `max(w, kalWidth * 1.3)` (`EntityImageClass.java:108-113`) | `RECTANGLE`, or `RECTANGLE_HTML_FOR_PORTS` with port short names (`:253-258`) | `Entity#getMargins` (`:270-272`) | `classPortRows` | no: adapter |
| `OBJECT` | `EntityImageObject` | `measureClassifier` | as class (`:255-260`) | none | `classPortRows` | no: adapter |
| `MAP`, `JSON` | `EntityImageMap`, `EntityImageJson` | `measureClassifier` | `RECTANGLE_HTML_FOR_PORTS` | none | `mapPortRows` | class exists: adapter |
| `NOTE` | `EntityImageNote` | `measureNote` | `RECTANGLE` | none | — | `EntityImageNoteSized` (the opale fold needs an `EntityImageNote`) |
| `TIPS` | `EntityImageTips` | the note group's box | `RECTANGLE` | none | — | no: adapter |
| `LOLLIPOP_FULL`, `LOLLIPOP_HALF` | `EntityImageLollipopInterface` | `SIZE` 10 | `CIRCLE` (`:134-136`) | none | — | no: adapter, with `addImpact` |
| `POINT_FOR_ASSOCIATION` | `EntityImageAssociationPoint` | `SIZE` 4 | `CIRCLE` (`:83-85`) | none | — | no: adapter |
| `ASSOCIATION` | `EntityImageAssociation` | `measureClassifier` | `DIAMOND` (`:94-96`) | none | — | no: adapter |
| `PORTIN`, `PORTOUT` | `EntityImagePort` | port size, label width | `RECTANGLE_PORT` (`:145-147`) | none | — | no: adapter |
| `CIRCLE`, `DESCRIPTION`, `USECASE*` | `EntityImageDescription` | `measureClassifier` | folder, hexagon, oval, else `RECTANGLE` (`:372-374`, constructor) | `:251-275`, only with `hideText` | — | class exists: adapter |
| `STATE` | `EntityImageState` | `class-state-leaf` | `ROUND_RECTANGLE` | none | — | class exists: adapter |
| `EMPTY_PACKAGE` | `EntityImageDescription` with a symbol, else `EntityImageEmptyPackage` | `class-empty-package` | `RECTANGLE`; `FOLDER` for a folder symbol | none | — | symbol branch unported: adapter |
| `DOMAIN`, `REQUIREMENT` | `EntityImageDomain`, `EntityImageRequirement` | `class-shape-leaf` | `RECTANGLE`, `OVAL` | none | — | class exists: adapter |

The magnetic border is `MagneticBorderNone` for every leaf but a folder-shaped `EntityImageDescription` (`:408-420`);
class answers it in `class-leaf-magnetic-border.ts`, which T11 moves to the adapter.

## 3. Skin param table

`ClassSkinParam` extends `DescriptionSkinParam` extends core `CucaSkinParam`, so every member below exists. What is wrong
today is the source: class hands the constructor an empty sprite registry (`ClassDiagram.ts#createClassDiagram`), and
its direction command never calls `setRankdir` (gaps 2, 4, 5; T8).

| member | today's read in class | answered by |
|---|---|---|
| `getCurrentStyleBuilder` | the dispatch's | `CucaSkinParam` |
| `maxMessageSize` | `theme.maxMessageSize` | `CucaSkinParam` |
| `classAttributeIconSize` | `theme.classAttributeIconSize` | `ClassSkinParam` |
| `getBackgroundColor` | `theme.colors.background` | `CucaSkinParam` |
| `getThickness('arrow')` | `theme` through `class-link-looks.ts` | `CucaSkinParam` |
| `getNodesep`, `getRanksep` | `theme.nodesep`/`ranksep` (`class-dot-graph-assembly.ts`) | `CucaSkinParam` |
| `getDotSplines` | `theme.linetype` | `CucaSkinParam` |
| `getSprites`, `getSprite`, `atomOps` | `ast.sprites` | `CucaSkinParam`, once T8 hands it the block's registry |
| `getRankdir`, `setRankdir` | `ast.direction` | `CucaSkinParam`, once T8 calls `setRankdir` |
| `strictUmlStyle` | `theme.strictUml` | `ClassSkinParam` |
| `groupInheritance` | `theme.groupInheritance` (`class-dot-graph.ts#computeGroupInheritance`) | T7 adds it (`SkinParam.java#groupInheritance`) |
| `sameClassWidth`, `setParamSameClassWidth`, `getParamSameClassWidth` | `theme.sameClassWidth` (`class-dot-width-floors.ts`) | T7 adds them |
| `fixCircleLabelOverlapping` | `theme.fixCircleLabelOverlapping` | the adapter reads the theme |
| `getPragma` | the diagram's `Pragma`; class defines `useintermediatepackages` only | T10 defines every key |
| `useOctagonForActivity`, `swimlanes` | never reached | `CucaSkinParam` |

## 4. Read-back table

`ClassifierGeo` and `NoteGeo`: `x`, `y`, `width`, `height` come from `SvekNode#getMinX/getMinY/getWidth/getHeight`;
`hidden` from `SvekNode#isHidden`; `hexagonPolygon` from the solved `SvekNode` polygon; `protectedBorder` from
`Entity#getNeighborhood`. `lollipopKind` and every text, colour and style field stay renderer inputs read off the
record. The uid bookkeeping is unused after T15 and goes: `creationIndex`, `phantomSlot`, `noUidSlot`,
`subsumedLinkCreationIndex`, `subsumedLinkPhantomSlot`, `apointNameCreationIndex`, `invertedClassEdgeOldCreationIndex`,
`repeatCoupleInvisLinkCreationIndex`, `quarkName`. Until ELK (T16) reads core uids the ELK renderer keeps them.
`NoteGeo`'s opale outline comes from core's opale line (D10); `linkSlot` and `creationIndex` go.

`NamespaceGeo`: `x`, `y`, `width`, `height` come from `ClusterLayout#getRectangleArea`; `hidden` from the group entity;
`creationIndex` and `quarkName` go (T15). `label`, `wtitle`, `htitle`, `baselineOffset`, the looks, `clusterHeaderStereo`,
`visibilityBlock`, `titleInk` and `symbolInk` stay renderer inputs until #302.

`EdgeGeo`: every field is unused after T13. `SvekEdgeLine` and `SvekEdgeInput` hold them. Its readers outside the line
renderer, each with its new source:

| reader | reads | after the move |
|---|---|---|
| `renderer.ts` | the draw order, `hiddenLinkMarkup` | core `drawEdges` |
| `renderer-group.ts#renderGroupInheritanceNeighborhood` | `sametail`, `leafContacts` | core `Neighborhood#drawU` (T7) |
| `renderer-assoc-lollipop.ts` | the touching line's end angle | `SvekNode#addImpact` (T6) |
| `renderer-uid.ts` | `creationIndex`, `phantomSlot`, `from`, `to` | the core uids (T15) |
| `note-layout-tip.ts`, `note-freestanding.ts`, `class-ink-note.ts` | the connector's points | core's opale line and the solved `SvekEdgeLine` (T14) |
| `class-layout-multipage.ts`, `class-layout-shift.ts`, `class-scale-geo.ts` | every point | the page's own pass; the fragment's `scale` (D3) |
| `layout-ink-extent.ts`, `class-ink-box.ts` | every line's ink | `runInkWalk` over `drawEdges` (D4) |

`ClassGeometry`: `edges` is replaced by the pages' line passes; `rawWidth`, `rawHeight`, `totalWidth`, `totalHeight` come
from `SvekResult#calculateDimension`; `namespaces` and `leaves` from the read-back; `pageBoundaries`, `scaleK`,
`measurer`, `sprites`, `warnings`, `documentMargin` and `elk` are unchanged; `removedRanks` and `packedGroupRanks` go with
the uid plan (T15).

## 5. Probe list: slugs named in the copies' comments

T12 (graph, read-back, leaves): `baleco-37-lili752`, `catigu-77-keje426`, `baneru-00-kuro607`, `mefike-75-vova900`,
`bosiki-11-xaza958`, `farina-07-foti023`, `bicabi-42-coto932`, `majuva-44-luta965`, `famizo-04-joxe063`,
`bonaco-71-xefu608`, `mujopi-30-zadi566`, `camuna-58-veca254`, `dorafa-63-soba922`, `daxeno-00-kasu166`,
`vegubu-29-bomu147`, `gatula-10-bifu561`, `nuxoni-26-xala894`, `xagomi-49-caki729`, `bovuze-89-noja934`,
`dimile-20-saki799`, `dipune-93-sare489`, `farinu-74-fuco238`, `takeze-87-zuge906`, `josebu-55-seje426`,
`bipudo-23-xavu432`, `ducoka-05-cuce457`, `jalexi-21-xoje231`, `takove-63-tizi841`, `vinujo-78-kapo329`,
`vofatu-71-garo486`, `tobuka-93-jale775`, `sejube-03-bote542`, `nagega-30-poso418`.

T13 (lines): `nenepe-70-keri784`, `camupi-97-gezi072`, `bivize-12-xiko303`, `delano-03-xino845`, `gobuco-16-ruke239`,
`lapoma-04-vaga142`, `sacacu-34-dobo091`, `sicile-99-pefa679`, `bitove-03-sanu160`, `jakapi-64-tine258`,
`kexaba-26-kobu577`, `lojepe-37-liri985`, `rimeca-17-gice904`, `xamule-03-jeda376`, `vuresa-33-kumu160`,
`xuloxo-85-vibu502`, `bugeli-63-mixa543`, `mugobo-34-fede498`, `nenexe-35-zere033`, `canuti-20-jotu614`,
`mucoti-34-seve858`, `rilali-81-gifu188`, `dorelu-66-lixu637`, `lozego-15-coci435`, `ririlu-13-zipi740`,
`befasi-62-vimu310`, `bisefo-56-dumu120`, `lipazi-06-care921`, `nafiki-56-jixu680`, `kipure-14-suli112`,
`siteza-47-lixe343`, `jojime-80-savu279`, `lojiga-09-meka859`, `rezoba-58-xaze387`, `saveje-35-vumu271`,
`zerofa-77-caro506`, `janeba-15-duja043`, `nuvake-96-gofe203`, `bagoze-78-lada681`, `guxode-39-dobi371`,
`buvake-41-vulu531`.

T14 (clusters, notes): `fezugi-39-fujo327`, `fupope-12-zoku847`, `zepeki-75-pifo352`, `fogexa-30-zupo141`,
`pecabi-95-demu756`, `danozo-79-nunu375`, `cikifu-97-pasu472`, `doseko-41-mavu661`, `sevaxa-72-pudi231`,
`temise-16-neco018`, `jovigo-38-tuni063`, `sodizo-26-salo123`.

T15 (uids): `bajotu-30-soku184`, `fibamu-81-zimo884`, `ririlu-13-zipi740`, `bedogi-86-kala547`.
