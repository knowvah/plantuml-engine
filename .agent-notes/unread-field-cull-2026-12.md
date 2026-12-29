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

## Observation: a second ring of unread fields is left
- **Context**: rerunning the scan after the cull.
- **Finding**: 195 further property signatures in class, state and description engine files have no read under `src`.
  They are parser intermediates and geometry members that only the removed fields consumed: `LinkBuildArgs.*`
  (`description/link-grammar.ts`), `Member.name` and `Member.type`, the visibility and static intermediates of
  `class-member-parser.ts`, and many state composite and geometry members. `NoteDecorations.url` was one; it went with
  the theme commit.
- **Impact**: not checked against the Java and not removed. Each needs the same check as above.
- **Confidence**: Medium (the scan counts a read through a cast or a key table as no read)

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
- **Impact**: a line number in this tree may predate an upstream edit; open the Java before repeating one.
- **Confidence**: High

