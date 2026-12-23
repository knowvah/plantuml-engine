# csd survey: line files, and files both halves read

### `class-edge-constraint.ts` (122 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `constraintSquare` | `SvekEdge.java:1080-1091` | `LinkConstraint.ts` (T6) | T13 | —; 1 tests |
| `sampleEdgePath` | `LinkConstraint.java:70-110` | `LinkConstraint.ts` (T6) | T13 | class-edge-role-label-anchor; 1 tests |
| `constraintAnchor` | `SvekEdge.java:998-1010` | `LinkConstraint.ts` (T6) | T13 | class-svek-pass0 |

### `class-edge-geo.ts` (444 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `buildEdgeGeos` | `SvekEdge.java:675-824` | `svek-edge-solve.ts` | T13 | class-geo-builders |

Types: `SvekEdgeGeos`. They go with the functions above.

### `class-edge-group-inheritance.ts` (235 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `recordIdsByEntity` | `Neighborhood.java:69-151` | `Neighborhood.ts`, `EntityImageProtected.ts` (T7) | T13 | class-dot-graph, class-edge-geo |
| `linkEndIds` | `Neighborhood.java:69-151` | `Neighborhood.ts`, `EntityImageProtected.ts` (T7) | T13 | class-edge-geo |
| `buildStrokeOverride` | `Neighborhood.java:69-151` | `Neighborhood.ts`, `EntityImageProtected.ts` (T7) | T13 | — |
| `MissingSametailContactError` | `Neighborhood.java:72-80,151` | `Neighborhood.ts`, `EntityImageProtected.ts` (T7) | T13 | — |
| `groupInheritanceOverride` | `Link.java:238-239` | `Neighborhood.ts`, `EntityImageProtected.ts` (T7) | T13 | class-edge-geo |
| `computeLeafContacts` | `Neighborhood.java:69-151` | `Neighborhood.ts`, `EntityImageProtected.ts` (T7) | T13 | class-edge-geo |
| `resolveEdgeDecor` | `Neighborhood.java:69-151` | `Neighborhood.ts`, `EntityImageProtected.ts` (T7) | T13 | class-edge-geo |

Types: `LinkEndIds`, `LineStroke`, `ResolvedEdgeDecor`. They go with the functions above.

### `class-edge-label-anchor.ts` (442 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `multiLineLabelAnchor` | `SvekEdge.java:953` | `svek-edge-solve.ts` | T13 | —; 3 tests |
| `guideLinesAnchor` | `StringWithArrow.java:115-127` | `svek-edge-solve.ts` | T13 | class-edge-label-attach |
| `portLabelAnchor` | `SvekEdge.java:808-815` | `svek-edge-solve.ts` | T13 | class-edge-label-attach, class-edge-role-label-anchor |
| `measureLabelLines` | `SvekEdge.java:808-815` | `svek-edge-solve.ts` | T13 | class-edge-role-label-anchor, class-role-margins |
| `labelLinesFromTopLeft` | `SvekEdge.java:808-815` | `svek-edge-solve.ts` | T13 | class-edge-role-label-anchor |
| `placeQuantifierBox` | `SvekEdge.java:750-767` | `svek-edge-solve.ts` | T13 | class-edge-role-label-anchor; 1 tests |
| `quantifierLineAnchors` | `SvekEdge.java:330-340` | `svek-edge-solve.ts` | T13 | — |

Types: `LabelAnchorContext`, `LabelLineGeo`, `PortLabelContext`. They go with the functions above.

### `class-edge-label-attach.ts` (461 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `attachEdgeLabel` | `SvekEdge.java:950-1035` | `SvekEdge.ts` | T13 | class-edge-geo; 3 tests |

Types: `EdgeGeoTextContext`. They go with the functions above.

### `class-edge-label-embed.ts` (161 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `splitEmbedLabelLines` | `CreoleParser.java:136-170` | core creole | T13 | class-edge-label-attach, class-edge-label-measure |
| `layoutEmbedLabel` | `EmbeddedDiagram.java:148-193` | core creole | T13 | class-edge-label-attach, class-edge-label-measure |
| `placeEmbedLabel` | `SheetBlock1.java:132-146` | core creole | T13 | class-edge-label-attach |

Types: `EmbedLabelSegment`, `EmbedLabelItem`, `EmbedLabelLayout`, `EmbedLabelOptions`, `PlacedEmbedLabel`. They go with the functions above.

### `class-edge-label-lines.ts` (293 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `wrapPlainTextLine` | `EntityImageClassHeader.java:108` | `svek-edge-texts.ts` | T13 | class-layout-edge-labels |
| `splitPlainTextAtoms` | `Fission.java:63-101` | `svek-edge-texts.ts` | T13 | — |
| `stripCreoleShorthand` | `SvekEdge.java:288-306` | `svek-edge-texts.ts` | T13 | class-edge-label-measure |
| `UNDERLINE_TAG` | `SvekEdge.java:288-306` | `svek-edge-texts.ts` | T13 | class-edge-label-attach |
| `stripLabelLines` | `SvekEdge.java:288-306` | `svek-edge-texts.ts` | T13 | class-edge-label-anchor |
| `wrappedLabelRows` | `SvekEdge.java:288-299` | `svek-edge-texts.ts` | T13 | class-edge-label-embed, class-edge-label-measure |
| `multiLineLabelAnchorWrapped` | `SvekEdge.java:288-306` | `svek-edge-texts.ts` | T13 | class-edge-label-attach; 1 tests |
| `rowOffset` | `SvekEdge.java:288-306` | `svek-edge-texts.ts` | T13 | class-edge-label-embed |
| `rowFlags` | `SvekEdge.java:288-306` | `svek-edge-texts.ts` | T13 | class-edge-label-anchor, class-edge-label-embed |
| `drawnLabelLines` | `SvekEdge.java:288-306` | `svek-edge-texts.ts` | T13 | class-edge-label-attach |

Types: `WrappedRow`, `RowFlags`. They go with the functions above.

### `class-edge-label-measure.ts` (276 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `resolveLoneSpriteLabel` | `SvekEdge.java:298-299` | `svek-edge-texts.ts` | T13 | class-edge-label-attach; 1 tests |
| `resolveMagicArrowText` | `SvekEdge.java:288-306` | `svek-edge-texts.ts` | T13 | class-edge-label-attach |
| `computeMeasuredLabelAttrs` | `SvekEdge.java:288-306` | `svek-edge-texts.ts` | T13 | class-layout-edge-labels; 3 tests |
| `spriteLabelAnchor` | `SvekEdge.java:745-747,808-814` | `svek-edge-texts.ts` | T13 | class-edge-label-anchor |

Types: `MeasuredLabelOptions`. They go with the functions above.

### `class-edge-label-sprite-runs.ts` (185 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `resolveSpriteLabelRuns` | `CommandCreoleSprite.java:82` | core creole | T13 | class-edge-label-attach, class-edge-label-measure |
| `spriteRunsLabelAnchor` | `SvekEdge.java:750-767` | core creole | T13 | class-edge-label-attach |

Types: `EdgeLabelRun`, `EdgeLabelRuns`. They go with the functions above.

### `class-edge-note-box.ts` (225 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `labelOperandCenter` | `SvekEdge.java:318-325` | `svek-edge-texts.ts`, `EntityImageNoteLink.ts` | T13 | class-edge-label-attach |
| `computeEdgeNoteBox` | `SvekEdge.java:950-951` | `svek-edge-texts.ts`, `EntityImageNoteLink.ts` | T13 | class-edge-geo |

### `class-edge-role-label-anchor.ts` (409 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `placeRoleLabel` | `TextBlockHorizontal.java:79-91` | `RoleLabels.ts` (T3) | T13 | —; 1 tests |
| `roleLabelAnchors` | `RoleLabels.java` | `RoleLabels.ts` (T3) | T13 | class-edge-label-anchor |
| `attachPortLabels` | `RoleLabels.java` | `RoleLabels.ts` (T3) | T13 | class-edge-label-anchor |

Types: `RoleLine`, `RolePlacement`, `RoleLabelInput`. They go with the functions above.

### `class-edge-visibility.ts` (133 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `stripEdgeLabelVisibility` | `Display.java:410-424` | `svek-edge-texts.ts` | T13 | class-edge-label-lines |
| `visibilityBlockAnchor` | `SvekEdge.java:374` | `svek-edge-texts.ts` | T13 | class-edge-label-attach |

Types: `VisibilityIconGeo`, `EdgeLabelVisibility`, `VisibilityBlockAnchor`. They go with the functions above.

### `class-kal.ts` (301 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `KAL_STROKE_THICKNESS` | `Kal.java:142` | `Kal.ts` (T4) | T13 | renderer-edge-extras; 1 tests |
| `KAL_TEXT_DX` | `Kal.java:143` | `Kal.ts` (T4) | T13 | —; 1 tests |
| `KAL_TEXT_DY` | `Kal.java:60-240` | `Kal.ts` (T4) | T13 | —; 1 tests |
| `KAL_WIDTH_FACTOR` | `EntityImageClass.java:113` | `Kal.ts` (T4) | T13 | class-dot-width-floors |
| `kalMargins` | `Kal.java:106-121` | `Kal.ts` (T4) | T13 | — |
| `kalTranslateForDecoration` | `Kal.java:72-85` | `Kal.ts` (T4) | T13 | renderer-arrowhead-move; 1 tests |
| `kalTextDelta` | `Kal.java:159-173` | `Kal.ts` (T4) | T13 | —; 1 tests |
| `computeKals` | `SvekEdge.java:242-246` | `Kal.ts` (T4) | T13 | class-dot-graph; 1 tests |
| `kalMarginsByEntity` | `Margins.java:56-62` | `Kal.ts` (T4) | T13 | class-role-margins; 1 tests |
| `kalWidthByEntity` | `EntityImageClass.java:117-127` | `Kal.ts` (T4) | T13 | class-dot-width-floors; 1 tests |
| `kalBoxAt` | `Kal.java:134-144` | `Kal.ts` (T4) | T13 | class-edge-geo, class-kal-overlap |

Types: `KalPosition`, `Kal`, `KalMargins`, `KalBox`. They go with the functions above.

### `class-kal-overlap.ts` (226 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `LineOfSegments` | `LineOfSegments.java` | `LineOfSegments.ts`, `SvekNode.ts` (T4) | T13 | —; 1 tests |
| `kalX1` | `Kal.java:151-153` | `LineOfSegments.ts`, `SvekNode.ts` (T4) | T13 | —; 1 tests |
| `kalX2` | `Kal.java:155-157` | `LineOfSegments.ts`, `SvekNode.ts` (T4) | T13 | —; 1 tests |
| `kalOverlapX` | `Kal.java:188-201` | `LineOfSegments.ts`, `SvekNode.ts` (T4) | T13 | —; 1 tests |
| `computeKal` | `SvekResult.java:104-109` | `LineOfSegments.ts`, `SvekNode.ts` (T4) | T13 | class-edge-geo, class-svek-pass0; 1 tests |

Types: `KalDotPathInit`, `PlacedKal`. They go with the functions above.

### `class-magic-arrow.ts` (314 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `hasSeveralGuideLines` | `Display.java:715-740` | `StringWithArrow.ts`, `LinkArg` | T13 | class-edge-label-attach, class-edge-label-measure; 1 tests |
| `splitGuideLines` | `StringWithArrow.java:56-91` | `StringWithArrow.ts`, `LinkArg` | T13 | class-edge-label-attach; 1 tests |
| `computeGuideLinesBox` | `StringWithArrow.java:115-127` | `StringWithArrow.ts`, `LinkArg` | T13 | class-edge-label-measure; 2 tests |
| `ARROW_GLYPH_SIZE` | `TextBlockArrow2.java:64-65` | `StringWithArrow.ts`, `LinkArg` | T13 | —; 1 tests |
| `magicArrowTriSize` | `TextBlockArrow2.java:64-65` | `StringWithArrow.ts`, `LinkArg` | T13 | —; 2 tests |
| `isBareMagicArrowLabel` | `SvekEdge.java:281-285` | `StringWithArrow.ts`, `LinkArg` | T13 | class-layout-edge-labels |
| `magicArrowAngle` | `SvekEdge.java:208-217` | `StringWithArrow.ts`, `LinkArg` | T13 | class-edge-label-attach; 1 tests |
| `splineStartAngle` | `DotPath.java:302-317` | `DotPath.ts` | T14: the lollipop reads `addImpact` | renderer-assoc-lollipop |
| `magicArrowGlyphPoints` | `TextBlockArrow2.java:63-77` | `StringWithArrow.ts`, `LinkArg` | T13 | class-edge-label-anchor, class-edge-label-attach; 1 tests |

Types: `GuideLine`. They go with the functions above.

### `class-layout-edge-labels.ts` (467 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `SELF_LINK_LABEL_MARGIN` | `SvekEdge.java:372-373` | `svek-edge-texts.ts` | T12 | — |
| `LINK_LABEL_MARGIN` | `SvekEdge.java:417-560` | `svek-edge-texts.ts` | T12 | — |
| `labelMarginOf` | `SvekEdge.java:417-560` | `svek-edge-texts.ts` | T12 | class-edge-label-attach, class-ink-edge-label-margin |
| `edgeLabelAttrs` | `SvekEdge.java:417-560` | `svek-edge-texts.ts` | T12 | class-edge-geo, class-layout-helpers; 2 tests |

Types: `LabelAttrs`, `NoteBoxContext`. They go with the functions above.

### `class-note-link-box.ts` (67 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `measureLinkNoteDim` | `SvekEdge.java:307-326` | `EntityImageNoteLink.ts` | T13 | class-edge-note-box, class-layout-edge-labels; 1 tests |

Types: `LinkNoteDim`. They go with the functions above.

### `class-geo-edge-extras.ts` (166 lines)

Types only: `EdgeKalBoxes`, `EdgeNoteLine`, `EdgeNoteBoxGeo`, `EdgeConstraintGeo`, `QuantifierLineGeo`, `QuantifierLinesGeo`, `RoleLinesGeo`, `SametailGeo`. T13: deleted with `EdgeGeo`'s fields.

### `class-geo-edge-types.ts` (271 lines)

Types only: `EdgeGeo`. T13: section 4 lists the fields.

### `class-scale-geo-edge.ts` (220 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `scaleEdgeGeo` | `TextBlockExporter.java:316-318` | the fragment's `scale` (D3) | T13 | class-scale-geo; 1 tests |

### `renderer-edge.ts` (389 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `hiddenLinkMarkup` | `SvekResult.java:97-101` | `SvekEdge.ts` | T13 | renderer |
| `linkIdForSvg` | `SvekEdge.java:944` | `SvekEdge.ts` | T13 | — |
| `uniqLinkId` | `SvekEdge.java:1093` | `SvekEdge.ts` | T13 | renderer-note-connector |
| `renderEdge` | `SvekEdge.java:833-1130` | `SvekEdge.ts` | T13 | renderer; 2 tests |

Types: `RenderEdgeContext`. They go with the functions above.

### `renderer-edge-extras.ts` (390 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `renderEdgeVisibilityIcon` | `SvekEdge.java:302` | `SvekEdge.ts` | T13 | renderer-edge; 1 tests |
| `renderEdgeNoteBox` | `Rose.java:65-66` | `SvekEdge.ts` | T13 | renderer-edge; 1 tests |
| `renderEdgeConstraint` | `LinkConstraint.java:82-103` | `SvekEdge.ts` | T13 | renderer-edge; 1 tests |
| `renderEdgeCardinalityLabels` | `SvekEdge.java:330-340` | `SvekEdge.ts` | T13 | renderer-edge; 1 tests |
| `renderEdgeKalBoxes` | `Kal.java:134-144` | `SvekEdge.ts` | T13 | renderer-edge |
| `renderEdgeDotPath` | `SvekEdge.java:895,906,944,1110` | `SvekEdge.ts` | T13 | renderer-edge; 1 tests |

Types: `EdgeDotPathStroke`. They go with the functions above.

### `renderer-edge-label.ts` (294 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `arrowLabelTextAttrs` | `SvekEdge.java:950-1035` | `SvekEdge.ts` | T13 | renderer-edge, renderer-edge-extras; 1 tests |
| `magicArrowPolygon` | `TextBlockArrow2.java:63-77` | `SvekEdge.ts` | T13 | renderer-edge |
| `renderEdgeMainLabel` | `GraphvizImageBuilder.java:235-238` | `SvekEdge.ts` | T13 | renderer-edge; 1 tests |
| `renderEdgeSingleLabel` | `SvekEdge.java:950-1035` | `SvekEdge.ts` | T13 | — |

### `renderer-arrowhead.ts` (427 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `decorName` | port-only | none | T13; ELK T16 | class-elk-adapter, renderer, renderer-arrowhead-ink; 1 tests |
| `buildEdgeArrowheads` | `SvekEdge.java:544-600` | `svek-edge-extremity.ts` | T13 | class-ink-dot-path, renderer-edge; 2 tests |
| `applyDecorTrim` | `SvekEdge.java:558-561` | `svek-edge-extremity.ts` | T13 | class-ink-dot-path, renderer-edge; 2 tests |

Types: `EdgeArrowheads`, `EdgeArrowheadOptions`. They go with the functions above.

### `renderer-arrowhead-ink.ts` (109 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `edgeExtremityInk` | `Extremity*.java` | `svek-edge-extremity.ts` | T13 | class-ink-box, renderer-arrowhead |

Types: `EdgeExtremityInk`. They go with the functions above.

### `renderer-arrowhead-middle.ts` (118 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `buildMiddleDecorMarkup` | `SvekEdge.java:984-987` | `SvekEdge.ts` | T13 | renderer-arrowhead |

Types: `MiddleDecorColors`. They go with the functions above.

### `renderer-arrowhead-move.ts` (93 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `movePointsStart` | `DotPath.java:206-216` | `DotPath.ts` | T13 | class-kal-overlap, class-shield-helpers, renderer-arrowhead; 1 tests |
| `movePointsEnd` | `DotPath.java:229-234` | `DotPath.ts` | T13 | class-shield-helpers, renderer-arrowhead; 1 tests |
| `kalEndTranslate` | `Kal.java:72-85` | `DotPath.ts` | T13 | renderer-arrowhead, renderer-arrowhead-ink |
| `plus` | `DotPath.java:206-234` | `DotPath.ts` | T13 | renderer-arrowhead |

### `renderer-arrowhead-contact.ts` (44 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `resolveContactSide` | `SvekEdge.java:544-546` | `svek-edge-extremity.ts` | T13 | renderer-arrowhead |

### `renderer-note-connector.ts` (206 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `renderNoteConnectorPath` | `EntityImageNote.java:275-289` | `graphviz-image-builder-opale.ts` (D10), `SvekEdge.ts` | T14 | —; 1 tests |
| `noteIsConnectorSource` | `EntityImageNote.java:275-289` | `graphviz-image-builder-opale.ts` (D10), `SvekEdge.ts` | T14 | —; 1 tests |
| `noteGmnName` | `EntityImageNote.java:275-289` | `graphviz-image-builder-opale.ts` (D10), `SvekEdge.ts` | T14 | —; 1 tests |
| `resolveNoteConnectorEndpoints` | `CommandFactoryNoteOnEntity.java:342-357` | `graphviz-image-builder-opale.ts` (D10), `SvekEdge.ts` | T14 | —; 1 tests |
| `renderNoteConnectorLink` | `EntityImageNote.java:275-289` | `graphviz-image-builder-opale.ts` (D10), `SvekEdge.ts` | T14 | renderer; 1 tests |

Types: `NoteConnectorEndpoints`. They go with the functions above.

### `renderer-note-link-box.ts` (130 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `renderLinkNoteBox` | `Rose.java:65-66` | `EntityImageNoteLink.ts` | T13 | renderer-edge-extras; 1 tests |

Types: `LinkNoteColors`. They go with the functions above.

### `renderer-assoc-lollipop.ts` (172 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `renderAssocPoint` | `EntityImageAssociationPoint.java:76-81` | none: a leaf image (#303) | stays; the half lollipop's angle comes from `SvekNode#addImpact` (T6), read at T14 | renderer-leaf; 1 tests |
| `renderAssociationDiamond` | `EntityImageAssociation.java:75-88` | none: a leaf image (#303) | stays; the half lollipop's angle comes from `SvekNode#addImpact` (T6), read at T14 | —; 1 tests |
| `renderAssociationLeaf` | `EntityImageBranch.java:87-94` | none: a leaf image (#303) | stays; the half lollipop's angle comes from `SvekNode#addImpact` (T6), read at T14 | renderer-leaf |
| `renderLollipopCircle` | `EntityImageLollipopInterface.java:94-122` | none: a leaf image (#303) | stays; the half lollipop's angle comes from `SvekNode#addImpact` (T6), read at T14 | renderer-leaf; 1 tests |
| `renderLollipopLabel` | `EntityImageLollipopInterface.java:123-133` | none: a leaf image (#303) | stays; the half lollipop's angle comes from `SvekNode#addImpact` (T6), read at T14 | renderer-leaf; 1 tests |

### `renderer-uid.ts` (484 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `classUidPlanInputFromAst` | `CucaDiagram.java:464` | `CucaDiagram.ts`, `Entity#getUid` | T15 | class-dot-graph, class-elk-layout; 1 tests |
| `buildClassUidPlan` | `CucaDiagram.java:464` | `CucaDiagram.ts`, `Entity#getUid` | T15 | class-dot-graph, renderer, renderer-elk; 2 tests |

Types: `ClassUidPlan`, `ClassUidPlanInput`. They go with the functions above.

### `renderer-group.ts` (444 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `leafPortion` | `Cluster.java:300-420` | none: string clusters (#302) | stays until #302 | renderer-assoc-lollipop, renderer-entity-port, renderer-note-connector |
| `entityImageCommentKind` | `EntityImageClass.java:142` | none: string clusters (#302) | stays until #302 | renderer-leaf; 1 tests |
| `entityCommentName` | `EntityImageClass.java:142` | none: string clusters (#302) | stays until #302 | renderer-leaf, renderer-usymbol-entity |
| `hiddenEntityMarkup` | `SvekResult.java:82-90` | none: string clusters (#302) | stays until #302 | renderer-leaf |
| `wrapEntity` | `Cluster.java:300-420` | none: string clusters (#302) | stays until #302 | renderer-assoc-lollipop, renderer-leaf, renderer-note-dispatch |
| `wrapCluster` | `Cluster.java:337-341` | none: string clusters (#302) | stays until #302 | renderer; 1 tests |
| `wrapLink` | `SvekEdge.java:833-860` | `SvekEdge.ts` | T13 | renderer, renderer-note-connector |
| `renderGroupInheritanceNeighborhood` | `Neighborhood.java:69-121` | `Neighborhood.ts` (T7) | T13 | renderer-leaf; 1 tests |

Types: `WrapLinkInfo`. They go with the functions above.

### `renderer-note-dispatch.ts` (125 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `renderOneNote` | `SvekResult.java:82-90` | none: note strings (#304) | stays until #304 | renderer-leaf |

Types: `NoteRenderContext`, `NoteConnector`, `NoteDrawResult`. They go with the functions above.

### `note-freestanding.ts` (163 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `findFreestandingNoteRelationshipIndices` | `GraphvizImageBuilder.java:132-147` | `graphviz-image-builder-opale.ts` (D10) | T14 | class-dot-edges; 1 tests |
| `findFreestandingNoteConnectors` | `GraphvizImageBuilder.java:132-147` | `graphviz-image-builder-opale.ts` (D10) | T14 | layout; 1 tests |

### `note-hidden.ts` (39 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `markHiddenNotes` | `CucaDiagram.java:778-794` | `Entity#isHidden` | T14 | layout; 1 tests |

### `note-opale.ts` (170 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `buildOpaleNoteGeo` | `Opale.java` | `Opale.ts` | stays: draws the outline until #304, from core's opale line (T14) | note-layout-tip |
| `matchScore` | `Opale.java` | none: note rows (#304) | stays until #304 | —; 1 tests |
| `getBestMatchRow` | `Opale.java` | none: note rows (#304) | stays until #304 | note-tips-resolve; 1 tests |

### `class-arrow-grammar.ts` (454 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `ARROW_DIR` | `CommandLinkClass.java:88-146` | parser | stays (parser) | class-relationship-parser |
| `ARROW_STYLE` | `CommandLinkElement.java:88-89` | parser | stays (parser) | class-relationship-parser |
| `canonicalizeArrow` | `CommandLinkClass.java:88-146` | parser | stays (parser) | class-arrow-decor-map, class-arrow-middle-decor |
| `arrowLength` | `CommandLinkClass.java:88-146` | parser | stays (parser) | class-relationship-parser |
| `splitCanonicalHeads` | `CommandLinkClass.java:88-146` | parser | stays (parser) | class-arrow-decor-map, class-arrow-middle-decor |
| `resolveArrow` | `CommandLinkClass.java:88-146` | parser | stays (parser) | class-assoc-entities, class-relationship-parser; 1 tests |
| `extractArrowStyleRaw` | `CommandLinkClass.java:88-146` | parser | stays (parser) | — |
| `parseArrowStyleOverrides` | `WithLinkType.java:126-166` | parser | stays (parser) | class-relationship-parser; 2 tests |

Types: `ArrowInfo`, `ArrowStyleOverrides`. They go with the functions above.

### `class-relationship-ast.ts` (436 lines)

Types only: `Relationship`. stays (parser record).

### `class-elk-adapter.ts` (391 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `CLASS_ELK_ROOT_GROUP` | `CucaDiagramFileMakerElk.java:137-501` | core `CucaDiagramFileMakerElk` | T16: reads the core `CucaDiagram` | — |
| `createClassElkAdapter` | `CucaDiagramFileMakerElk.java:137-501` | core `CucaDiagramFileMakerElk` | T16: reads the core `CucaDiagram` | class-elk-layout |
| `withClassElkLeafDrawer` | `CucaDiagramFileMakerElk.java:137-501` | core `CucaDiagramFileMakerElk` | T16: reads the core `CucaDiagram` | renderer-elk |

Types: `ClassElkModel`, `ClassElkLeafDrawer`. They go with the functions above.

### `class-elk-layout.ts` (165 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `layoutClassElk` | `CucaDiagramFileMakerElk.java:477-499` | core `CucaDiagramFileMakerElk` | T16 | index |

### `class-elk-text.ts` (222 lines)

| export | upstream | core home | task | importers |
|---|---|---|---|---|
| `classElkLinkLabel` | `CucaDiagramFileMakerElk.java:189-248` | core `CucaDiagramFileMakerElk` | T16: stays for the block looks | class-elk-adapter |
| `classElkEndLabel` | `CucaDiagramFileMakerElk.java:250-278` | core `CucaDiagramFileMakerElk` | T16: stays for the block looks | class-elk-adapter |
| `classElkRoleLabel` | `CucaDiagramFileMakerElk.java:269-278` | `RoleLabels.ts` (T3) | T16: stays for the block looks | class-elk-adapter |
| `classElkClusterTitle` | `ClusterHeader.java:115-142` | core `CucaDiagramFileMakerElk` | T16: stays for the block looks | class-elk-adapter |
