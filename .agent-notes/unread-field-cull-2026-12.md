# Unread-field cull, checked against the Java (2026-12-29)

After #301 to #304 moved class, description and state drawing onto the core `Entity`, `Link`, `Cluster` and
`EntityImage*` classes, a set of AST, geometry and theme fields was still written and never read under `src`. Each was
checked against the Java before removal. The rule applied:

- The Java reads the datum and we read it by another route: the field was a second copy. Removed.
- The Java reads the datum and we have no route: a gap. Port the read.
- Neither side reads it: removed.

91 members went: 78 AST and geometry fields in `8f9d96d34`, and 11 theme fields (13 type members, two of them the
`ThemeOverride` twins) in the commit after it. Upstream paths below are under `src/main/java/net/`.

## Observation: one gap, a free note's `$tag`
- **Context**: `ClassNote.tags` was written by the note command and read by nothing.
- **Finding**: the Java reads it. `CommandFactoryNote.java:107,225` put each `$tag` on the note entity, and
  `Entity.java:448-459` tests it for `remove $tag` and `hide $tag`. Our free notes dropped it. Attached notes already
  carried theirs.
- **Impact**: fixed in `8f9d96d34` (`class-note-entities.ts`: `note.addStereotag(new Stereotag(tag))`), pinned by
  `tests/fixtures/note-entity-images/class-tags-{remove,remove-block,hide,restore}`.
- **Confidence**: High

## Observation: class fields
| Field | Upstream datum and reader | Our route | Verdict |
|---|---|---|---|
| `ClassNote.text`, `position`, `target`, `targetPort`, `color`, `stereotype`, `url`, `namespace` | The note is an `Entity` with a `Link` to its host: `sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java:353,357-372`; free notes `CommandFactoryNote.java:89,107,225` | `class-note-entities.ts` builds the same entity and link | copy, removed |
| `ClassNote.tags` | `CommandFactoryNote.java:107,225`, `sourceforge/plantuml/abel/Entity.java:448-459` | none for free notes | gap, fixed |
| `Classifier.stereotype`, `stereotypeSprite`, `color` | `sourceforge/plantuml/classdiagram/command/CommandCreateClass.java:220,244` set them on the entity | `class-entity-attributes.ts` | copy, removed |
| `Classifier.typeParams`, `typeParamsRawText` | `CommandCreateClass.java:224` (`setGeneric`), read at `Entity.java:318-323` | `class-entity-attributes.ts` | copy, removed |
| `Classifier.namespace` | the entity's parent quark (`atmp/CucaDiagram.java:251`) | the entity's quark | copy, removed |
| `Classifier.collapsedGroup` | none; upstream mutes the group in place (`Entity.java:196,215`) | `class-group-entities.ts` | ours only, removed |
| `Member.visibility`, `visibilityExplicit`, `isStatic`, `isAbstract`, `ownUrl`, `typeSeparator` | `sourceforge/plantuml/cucadiagram/Member.java:133-139`, `sourceforge/plantuml/skin/VisibilityModifier.java:211-214` | core `Member`, through `BodierLikeClassOrObject` | copy, removed |
| `MapRow.value`, `linkedCode` | `sourceforge/plantuml/cucadiagram/BodierMap.java:63,77-79` | core `BodierMap`, from `class-map-commands.ts` | copy, removed |
| `Namespace.usymbol`, `visibilityModifier` | `sourceforge/plantuml/classdiagram/command/CommandPackage.java:207-228` set them on the group entity | `class-group-entities.ts` | copy, removed |
| `ClassTogether.id`, `parentId`, `ClassDiagramAST.togethers` | `sourceforge/plantuml/abel/Together.java:39,47` has a parent and no id | core `Together`, from `class-together.ts` | copy, removed |
| `Relationship.type` | `sourceforge/plantuml/decoration/LinkType.java:270-300` is on the `Link` | the `Link` from `class-link-entities.ts` | copy, removed |
| `ClassifierGeo.id`, `quarkName`, `usymbol`, `NoteGeo.id`, `ClassElkGeometry.leafGeos` | none; geometry records are ours | not needed, the drawing walks the entities | ours only, removed |

Kept: `ClassDiagramAST.pageStart` is read through a cast in `src/core/later-pages.ts:23`, and `Relationship.link` is
the seam the tests read the core `Link` through.

## Observation: description fields
| Field | Upstream datum and reader | Our route | Verdict |
|---|---|---|---|
| `DescriptiveLink.arrowHead`, `headDecor`, `tailDecor`, `style`, `rawStyle`, `single`, `inverted`, `hidden`, `norank`, `colorOverride`, `textColor`, `thicknessOverride`, `linkNote`, `linkNotePosition` | all on the core `Link` and its `LinkType`: `LinkType.java:270-300`, `sourceforge/plantuml/decoration/LinkDecor.java:164-166`, `sourceforge/plantuml/decoration/WithLinkType.java:139-172`, `sourceforge/plantuml/command/note/CommandFactoryNoteOnLink.java:233` | the `Link` from `link-entities.ts` | copy, removed |
| `DescriptiveLink.creationIndex`, `DescriptiveNode.creationIndex`, `styleGeneration` | none | the entity's own order in the diagram | ours only, removed |
| `DescriptionDiagramAST.linetype` | `sourceforge/plantuml/skin/SkinParam.java:679` (`getDotSplines`) | the diagram's `SkinParam` | copy, removed |
| `DescriptionDiagramAST.namespaceSeparator` | `sourceforge/plantuml/TitledDiagram.java:124`, read at `CucaDiagram.java:251,659` | the diagram object | copy, removed |
| `DescriptionDiagramAST.pages` | `sourceforge/plantuml/command/CommandNewpage.java:83-95`, `sourceforge/plantuml/NewpagedDiagram.java:60-73`: each page is its own diagram | `src/core/later-pages.ts` | unread on both sides, removed |
| `DescriptionDiagramAST.what` | none | none | ours only, removed |

## Observation: state fields
| Field | Upstream datum and reader | Our route | Verdict |
|---|---|---|---|
| `Transition.label`, `length`, `stereotype`, `circleEnd`, `crossStart`, `decorsNone` | on the `Link`: `sourceforge/plantuml/statediagram/command/CommandLinkStateCommon.java:182-208,344` | the `Link` from `command/CommandLinkStateCommon.ts` | copy, removed |
| `Transition.arrowStyle` | `WithLinkType.java:139-172` applies it to the link type | same | copy, removed |
| `Transition.guard`, `action`, `creationIndex` | none; upstream keeps one label | none | ours only, removed |
| `HistoryPseudostate.kind`, `id`, `depth` | `sourceforge/plantuml/statediagram/StateDiagram.java:128,145` (`getHistorical`) returns an entity | `StateDiagram.ts` | copy, removed |
| `State.jsonValue` | `sourceforge/plantuml/objectdiagram/command/CommandCreateJson.java:150-154` sets it on the entity's `BodierJSon` (`sourceforge/plantuml/cucadiagram/BodierJSon.java:52,98`) | core `CommandCreateJson` | copy, removed |
| `State.stereogroup` | `sourceforge/plantuml/statediagram/command/CommandCreateState.java:189,209,230` build the entity's stereotype and inner colours from it | `command/CommandCreateState.ts`, then `entity.getStereotype()` | copy, removed |
| `State.explicitComposite` | whether the entity is a group: `sourceforge/plantuml/svek/GroupMakerState.java:113-114` | `entity.isGroup()` | copy, removed |
| `State.autoPhantom` | a `GroupType.PACKAGE` group from `atmp/CucaDiagram.java:325`, refused at `Entity.java:695-697` | the entity's group type | copy, removed |
| `StateDiagramAST.styleBuilder` | `CommandLinkStateCommon.java:201` reads the diagram's `SkinParam` | the diagram's `SkinParam` | copy, removed |
| `StateNote.text`, `color`, `implicitTarget` | `CommandFactoryNoteOnEntity.java:353,357-372` | the note entity core `CommandFactoryNoteOnEntity` makes | copy, removed |

## Observation: eleven theme fields had no reader, no table line and no upstream datum
- **Context**: the first pass listed about 206 unread theme properties. Most are caller input that
  `src/core/theme-config-*.ts` turns into skinparam and `<style>` lines by key, so they are read.
- **Finding**: eleven were not: `colors.note`, `colors.divider`, `colors.graph.edgeLabel`,
  `colors.graph.classTagCascadeGenerations`, `colors.graph.classBackgroundExplicit`,
  `colors.graph.classFontColorRelative`, and `keyText`, `stringValue`, `numberValue`, `booleanValue`, `nullValue` of
  `colors.graph.json`. A JSON node has one `FontColor` for all its text
  (`sourceforge/plantuml/jsondiagram/TextBlockJson.java:339`). On the tree before the cull, a caller who set the five
  JSON colours got the default drawing, byte for byte. Jar probes for `skinparam classBackgroundColor` on a generic
  class and for `classFontColor automatic` (three forms) were at zero differences before and after: the class reads
  both from its own style, so the two flags carried nothing.
- **Impact**: removed, with `scripts/compile-themes.py` no longer writing the five JSON colours into the built-in
  themes. A caller who still sets one is warned once (`tests/unit/core/removed-unread-theme-fields.test.ts`). This is a
  change to the exported `Theme` type.
- **Confidence**: High

## Observation: the second ring, and what the scan cannot see
- **Context**: rerunning the scan after the first cull listed 194 property signatures in class, description and state
  files with no read under `src` (the "195" an earlier version of this note gave).
- **Finding**: 90 of the 194 are read through another, structurally compatible declaration (a `Pick`, an inline
  parameter type, a core interface the record is passed as). Of the other 104, 21 are read in ways a per-declaration
  scan misses: a union discriminant (`kind`), an indexed access (`colors[key]`), a generic constraint
  (`T extends { page?: number }`), the `shadowing` chain. That left 80 candidates. Ten of those were read after all and
  were put back:
  - `DocumentShadow.used` (`state-shadow.ts`): `renderer.ts` reads it off an object literal whose type is inferred
    (`shadow: { used: false }`), so the read resolves to the literal's member, not to the interface's.
  - `ActiveUrl.url`, `tooltip` (`state-svek-lines.ts`): read by the SVG driver through `UGraphicWithUrl<T>`.
  - `created.node` (`description/command-json.ts`): an anonymous parameter type; the two callers read their own local.
  - `NoteEdgeSweepTarget.edges[].id`, `from`, `to`, `attributes`, `minLen` (`state-note-layout.ts`): the accumulator
    passed in is a `PassAccumulator`, whose `edges` `state-svek-pass-read.ts` reads by id.
  - `CompositePass.root` (`state-svek-composite.ts`): the core `SvekResult` of the root pass. Nothing under `src`
    reads it yet; the pass tests do, and #436 draws through it.
- **Impact**: a field with no read on its own declaration is a candidate, not a finding. Before removing one, check
  reads through inferred literal types, generic parameters and element types of arrays the record is passed as; the
  type checker stays green when such a write is deleted. `literalreads.mjs`-style checks and the unit suites caught
  these, the compiler did not.
- **Confidence**: High

## Observation: second-ring fields removed
70 listed members went, plus the members and functions that only fed them. Upstream paths are under
`src/main/java/net/sourceforge/plantuml/`.

| Field | Upstream datum and reader | Our route | Verdict |
|---|---|---|---|
| `ClassifierDecl.typeParams` and the comma split behind it (`class-declaration-extractors.ts`) | one string: `classdiagram/command/CommandCreateClass.java:224` (`setGeneric(generic)`) | `typeParamsRawText`, to `class-entity-attributes.ts` | ours only, removed |
| member parser returns `isStatic`, `isAbstract`, `visibility`, `ownUrl` (`class-member-parser.ts`) | `cucadiagram/Member.java:115,124-125,134` | core `Member` | copy, removed |
| `RemovedLink.link`, `NotePlacement.id`, `LeafRead.bibliotekon`, `ClassElkModel.ast`, `ClassReadContext.ast`, and `theme`/`sprites` on `ClassifierPlacement`, `ClassLeafContext`, `ClassLeafRenderContext` | none; port plumbing | the diagram's `SkinParam` and the entity | ours only, removed |
| `StereotypeSpriteRef` and `stereotypeSprite` on `DescriptiveNode`, `NameSection`, `BracketDeclaration`, `StereotypeResult.sprite` | `svek/image/EntityImageDescription.java:195-196` asks the entity's `Stereotype` for its sprite | `core/svek/image/entity-image-description-of.ts` does the same | copy, removed |
| `DescriptionNodeGeo.name`, `qualifiedName`, `stereotype`, `styleStereotype`, `url`, `color`; `NodeGeoContext.stereotypeRules`, `topurl` | on the entity: `EntityImageDescription.java:142` (url), `atmp/CucaDiagram.java:616-636` (visible labels) | the entity, through the core images and `Cluster` | copy, removed |
| `DescriptionDiagramAST.stereotypeVisibilityRules`, `element-grammar.ts#visibleStereotypeLabels` | `classdiagram/command/CommandHideShowByGender.java:223` hands the rule to the diagram | `diagram.hideOrShow`, read by `CucaDiagramBase2#getVisibleStereotypeLabels` | copy, removed |
| `LinkBuildArgs.style`, `arrowHead`, `tailDecor`, `headDecor`, `hidden`, `norank`, `single`, `rawStyle`, `thicknessOverride`, `colorOverride`, `textColor`; `DirectionInfo.queue`; `LinkGroups.inside`, `head1`, `head2`, `style1`, `style2`, `color`; `link-colors.ts` | `descdiagram/command/CommandLinkElement.java:157-162,165,243` build the `LinkType` from the same groups | `link-entities.ts`, from the matched groups | copy, removed |
| `DescriptionGeometry.sprites`, `SvekPassInput.ast`, `theme`, `ParseState.inSpriteBlock` | none | none | ours only, removed |
| `ClassifyResult.firingOrder`, `allTransitions`, `FiringUnit`, `FlatLink.scopeId` | deepest group first: `dot/CucaDiagramSimplifierState.java:74-90`; pure inner links: `abel/Entity.java:711-713` | the core simplifier and `Entity#isAutarkic` | copy, removed |
| `LabelStyle` (`state-label-style.ts`), `PassAccumulator.labelStyle`, `theme` | `svek/SvekEdge.java:287,294` read alignment and wrap width off the `SkinParam` | core `SvekEdge` | copy, removed |
| `DiagramCtx.hideEmptyDescription`, `StateDiagramAST.hideEmptyDescription` | `dot/DotData.java:73-74` | `StateDiagram#isHideEmptyDescriptionForState` | copy, removed |
| `StateGeometry.concurrentGlobalIds`, `StateDiagramAST.concurrentGlobalIds` | the region group's `CONC<n>` name: `statediagram/StateDiagram.java:196-210` | the group entity's name | copy, removed |
| `StateColors.textColor`, `StateCreoleBlock.font`, `NoteEdgeCandidate.gmnName`, `creationIndex`, `ConcurrentRegionPassResult.acc`, `CorePassLinesOf.lines`, `CompositePass.ctx`, `DiagramCtx.rankdir`, `insideAutonomPass`, the `ascent`/`fontColor` returns of the box builders | none that we lack: text colour and fonts come off the entity's style in the core images | core | ours only, removed |

## Observation: two fitness functions had gone vacuous
- **Context**: cleaning up comments that named deleted files.
- **Finding**: `tests/architecture/sizer-renderer-parity.test.ts` globbed the description folder for `leaf-sizing*`
  files, which moved to `src/core/svek/image/` in `12fec795c`; it matched nothing. An `it.todo` in
  `tests/unit/class/class-body-embedded-diagram-conformance.test.ts` described a canvas defect that no longer exists.
- **Impact**: the glob now points at core, and the todo is a test that pins both fixtures' canvas to the jar's.
- **Confidence**: High

## Observation: citations of `FromSkinparamToStyle.java:187` for `classFontColor` are two lines stale
- **Context**: checking the lines the theme commit cites.
- **Finding**: `classFontColor` is at `sourceforge/plantuml/style/FromSkinparamToStyle.java:189`; line 187 is
  `classFontSize`. Corrected in `skinparam-key-handlers-table-b.ts` and `skinparam-accumulator.ts`. Still at 187:
  `src/core/theme-graph-colors-a.ts:121`, `tests/unit/skinparam.test.ts:201`,
  `tests/unit/class/class-font-color-tiers-t19.test.ts:22`. The docs the cull removed also cited
  `Entity.java:691-692` for `isAutarkic`, which is at `:695`.
  The second-ring pass found three more: `Entity.java:706-708` for the `isAutarkic` link walk (now `:711-713`),
  `CucaDiagram.java:608-616` for `isStereotypeLabelShown` (now `:630-636`) and `StateDiagram.java:197-211` for
  `concurrentState` (now `:196-210`). The first two are corrected where the pass touched them.
- **Impact**: a line number in this tree may predate an upstream edit; open the Java before repeating one.
- **Confidence**: High

