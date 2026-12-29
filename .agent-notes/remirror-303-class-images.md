# #303 step 3a: class leaf images through core (2026-12-28)

Step 3a moves every leaf of a class diagram that is not a like-class box, an object, a lollipop, an association or a
tip: map, json, state, circle, usecase, description elements, ports, `diamond`, the empty package. Steps 3b and 3c
(`EntityImageLollipopInterface`, `EntityImageAssociation`, `EntityImageAssociationPoint`, `EntityImageTips`, then
`EntityImageObject` and `EntityImageClass`) are still owed under #303.

## Observation: a caller's or a test's theme does not reach a core image
- **Context**: unit tests that built a theme with `resolveSkinparam` and handed it to `layoutClass` stopped tinting a
  map.
- **Finding**: core's images read the entity's own style builder (`Entity.java:760-772`), which only the source's
  `skinparam` / `<style>` lines and a caller's `RenderOptions.theme` (turned into config lines, #312) fill. A theme
  handed straight to `layoutClass` is read by class's own boxes only.
- **Impact**: a test of a core-drawn leaf writes its skinparams in the source and renders with `renderSync`.
- **Confidence**: High

## Observation: `skinparam jsonBackgroundColor` is not a skinparam of the jar
- **Context**: a retired unit test expected a green json box.
- **Finding**: `FromSkinparamToStyle.java:238` has `addMagic(SName.map)` and no line for `SName.json`; the jar leaves
  the json box `#F1F1F1`. Class's own json drawing had honoured the key through the theme.
- **Impact**: `src/core/skinparam-element-buckets.ts:114` still lists `json` as a bucket; nothing drawn reads it now.
- **Confidence**: High

## Observation: the degenerate page's geometry holds the box of a core leaf, not its ink
- **Context**: a class diagram of one `circle A`.
- **Finding**: `ClassGeometry.totalHeight` is 38 (the 18 px icon), and the document is the jar's 44 because the core
  image's fragment widens it at the draw (`renderer-leaf.ts#tryRenderCoreLeaf`). Embedded and `newpage` pages of such
  a leaf match the jar (`r303` probes `embed-lone-circle`, `newpage-lone`).
- **Impact**: a reader of the geometry alone under-reports a lone core leaf whose label leaves its box. It goes away
  when the class page is drawn by the core pass (step 3c).
- **Confidence**: High

## Observation: under `!pragma layout smetana` core kept the node polygon, and description never set the flag
- **Context**: a hexagon in a class diagram under the pragma drew its outline once class stopped reading the node.
- **Finding**: `SvekNode#setPolygon`'s only caller is `DotStringFactory.java:454`; `CucaDiagramFileMakerSmetana` stores
  none. Core's `DotStringFactory#solveNodes` stored it whatever the maker; class hid that with its own
  `layoutEngine === 'smetana'` test. Description's `!pragma layout smetana` rule never called `setUseSmetana(true)`
  (`CommandPragma.java:126-127`), so its links were drawn as `SvekEdge` and its hexagons outlined.
- **Impact**: both fixed. On `unknown/revezi-19-kuki251` the count against the jar rises 2352 to 3222 while the 132
  path/polygon tag mismatches of its links go to 0: the links now pair with the jar's, and their Smetana geometry is
  what is counted. State's parser was not checked for the same flag.
- **Confidence**: High

## Observation: class's parser reads `usecase (Long use case\nname) as U2` as one name
- **Context**: authoring `usecase-in-class`.
- **Finding**: under `allowmixing` the whole text becomes the name; the jar splits display and code
  (`classdiagram/command/CommandCreateElementFull2.java:100-150`). 64 diffs before and after this step.
- **Impact**: needs its own issue; the fixture uses the quoted form.
- **Confidence**: High

## Observation: two forms the jar rejects and ours draws
- **Context**: authoring the fixtures.
- **Finding**: `usecase "x" as U <<main>> #line.dashed` in a class diagram, and `json J #back:pink;line:blue {`, are
  syntax errors in the jar (`[From ... (line N)]`); ours draws both. Unchanged by this step.
- **Impact**: error-page divergence rows that need the maintainer's ruling (docs/svg-conformance.md).
- **Confidence**: High

## Observation: a lone `portin P` in a class diagram is 5 diffs from the jar
- **Context**: probing degenerate pages of core leaves (`r303/p20/lone-port`).
- **Finding**: 5 diffs before and after this step; not diagnosed.
- **Impact**: open; needs a diagnosis of the degenerate page of an `EntityImagePort`.
- **Confidence**: Medium

## Observation: `BodierMap#getBody` and `BodierJSon#getBody` still throw "not yet ported"
- **Context**: reading how core's `EntityImageMap` gets its `TextBlockMap`.
- **Finding**: `src/core/cucadiagram/BodierMap.ts:84` and `BodierJSon.ts:59` throw, naming `TextBlockMap` /
  `TextBlockCucaJSon` as not ported; both are, and the images build them directly where upstream calls
  `entity.getBodier().getBody(...)` (`BodierMap.java:102-108`, `BodierJSon.java:83-87`).
- **Impact**: a structural gap inside core; the messages are stale.
- **Confidence**: High

## Observation: issues this step answers beyond #303's members
- **Context**: rebinding unit tests.
- **Finding**: #405 (an actor's `MinimumWidth` widened the class canvas: jar `0 0 211 92`, ours was `0 0 284 92`) is 0
  diffs now (`class-entity-images/actor-minwidth`); the `class-map-tab` fixture, pinned as an expected failure, is
  conformant (`TextBlockMap.java:176-178`).
- **Impact**: #405 can close on the fixture.
- **Confidence**: High

## Observation: class's `()` declaration takes no stereotype, url or colour
- **Context**: #303 step 3b, authoring lollipop fixtures (2026-12-28).
- **Finding**: `() I [[http://example.com]]`, `() "Iface" as I #pink` and `() "x" as L <<s>>` draw in the jar (a
  description circle, `<!--entity I-->`; `CommandCreateElementFull2.java:126-150` has `STEREOTYPE`, `UrlBuilder.OPTIONAL`
  and `ColorParser.exp1()`), and are a syntax error in ours: `class-command-containers.ts:301` matches `()` with a
  pattern of its own that ends at the code. Same before and after the step.
- **Impact**: a parser re-mirror, not an image defect; no fixture covers it. Needs an issue.
- **Confidence**: High

## Observation: handwritten mode never reaches a class, description or state diagram
- **Context**: #303 step 3b, probe `!option handwritten true` / `skinparam handwritten true` on a class diagram.
- **Finding**: the jar draws every shape through `UGraphicHandwritten` (polygons for ellipses and rectangles); ours
  draws plain shapes (13-27 diffs on a five-line diagram). `UGraphicHandwritten` is only wired in `src/core/UgDiagram.ts`.
- **Impact**: becomes a one-place wrap once class draws every leaf through a core `UGraphic`. Needs an issue.
- **Confidence**: High

## Observation: `EntityImageTips` waits for `EntityImageClass` and the note layer
- **Context**: #303 step 3b lists four images; three moved.
- **Finding**: `EntityImageTips#drawU` reads `nodeOther.getImage().getInnerPosition(member)` (`EntityImageTips.java:158-161`),
  which is `EntityImageClass`'s body, and draws an `Opale` per tip with its own colours and stereotype
  (`:79-97,190-201`); core's `Entity#getTips` holds a `Display` per member, not a `Tip`.
- **Impact**: ported with the class image (step 3c) and #304's notes, not before.
- **Confidence**: High

## Observation: the SVG backend runs its drivers for a hidden shape

- **Context**: Step 3b's gate run failed `class-style` row `p_assoc_hidden` (a hidden association diamond under
  `diamond { Shadowing 9 }`): the jar keeps the shadow `<filter>` def, ours wrote none.
- **Finding**: `UGraphicSvg#manageHiddenAutomatically()` is false (`UGraphicSvg.java:103-116`), so
  `AbstractUGraphic#draw` (`AbstractUGraphic.java:217`) does not skip a hidden shape there; it sets
  `SvgGraphics#setHidden` around the driver, and each element writer calls `manageShadow` before its
  `if (hidden == false)` and `ensureVisible` after it (`SvgGraphics.java:654-668`). A hidden shadowed shape therefore
  leaves a filter def and counts toward the document extent. Every other backend skips the shape. Core had a stand-in
  graphic that passed only comments, and `SvekEdge#drawHiddenU` for lines; both are gone. `UHidden` is now a real
  `UChange` (`src/core/klimt/shape/UHidden.ts`) kept by `AbstractCommonUGraphic`, and `SvekResult`, `drawEdges`,
  state's `drawLeafImage`, description's `drawBody` and class's core-leaf drawer apply it as `SvekResult.java:84,97`
  do. `LimitFinder` accepts the change and measures in full (`LimitFinder.java:79`), so no walk needs a
  `respectHidden` switch. The display list records the flag per shape (`display-list.ts`).
- **Impact**: Three fixtures that differed by one from the jar before the port are now gated at zero
  (`state-style/hidden_shadow_*`, `description-entity-images/hidden-shadow`, `class-entity-images/map-hidden-shadow`).
  Class's own leaves (class, object, note) still answer `hidden` themselves until they move to core. `Footprint`'s
  graphic throws on `UHidden`, as upstream's does (`Footprint.java:89`).
- **Confidence**: High

## Observation: an object is core's `EntityImageObject`, the first leaf through core's body stack

- **Context**: #303 step 3c, phase A. `GeneralImageBuilder.java:184-185` builds `EntityImageObject` for `OBJECT`.
- **Finding**: `EntityImageObject` (`src/core/svek/image/EntityImageObject.ts`) is the first image that runs
  `BodierLikeClassOrObject#getBody` → `BodyEnhanced1` / `MethodsOrFieldsArea` on a real style. The body's "seam"
  style (`BodyEnhanced1Style`) is filled from the merged `Style` by `entity-body-style.ts#entityBodyStyle`, so the
  doc comments in `BodyEnhanced1Config.ts` and `MethodsOrFieldsArea.ts` that call the style cascade unported are out
  of date. Four authored probes that class's own object drawer missed are now exact (creole in a field, a `|_` tree,
  a member link, visibility icons). The port election reads `Member#getDisplay(false)`, where a literal `\t` stays
  two characters (`MethodsOrFieldsArea.java:212-235`): the old `\t` control in `class-object-row-ports.test.ts`
  expected the opposite and the jar's `svek-1.dot` settles it (rows 22, 14, 18).
- **Impact**: class's eleven `class-object-*` / `object-kind-style` modules and core's `EntityImageObjectStyle.ts`
  are gone, with the object branches of the classifier drawer. `SkinParam#getCircledCharacterRadius` is now the
  real one (`SkinParam.java:577-580`, `FontParam.CIRCLED_CHARACTER` 17 bold Monospaced).
- **Confidence**: High

## Observation: a tip on a core-drawn host asks the image where the member is

- **Context**: `object/zagodo-28-ranu153` (a note on `Obj::Name`) went 0 → 3 when objects moved.
- **Finding**: `note-tips-resolve.ts` read the host geometry's rows, which a core-drawn leaf does not have.
  `ClassCoreLeaf.innerPosition` now answers `ent.getBestMatch(member)` then `image.getInnerPosition`, as
  `EntityImageTips.java:158-161` does, and `resolveTips` uses it when the host is a core leaf.
- **Impact**: an interim bridge; it leaves with `EntityImageTips`.
- **Confidence**: High

## Observation: class's object command accepts colour forms the jar refuses

- **Context**: authoring object fixtures for step 3c.
- **Finding**: `object D #back:yellow {`, `object D ##blue` and `object D #line:red` are jar syntax errors (the jar
  takes a plain `#color`, a gradient, and `<<s>> #color`); ours parses and draws them. Unchanged by the move.
- **Impact**: needs an issue (error-page class of divergence).
- **Confidence**: High

## Observation: a class-like leaf is core's `EntityImageClass`; class has no image code of its own left but notes and tips
- **Context**: #303 step 3c phase B, moving class, interface, enum, annotation and the other class-like leaves to core.
- **Finding**: `GeneralImageBuilder`'s like-class arm builds `EntityImageClass` and wraps it in `EntityImageProtected` when the entity has a neighbourhood (`GeneralImageBuilder.java:107-116`). Only the dispatch wraps: a helper that builds the image itself and wraps it again draws the border twice. `src/diagrams/class` builds an image only for `NOTE` and `TIPS` leaves (`class-leaf-image.ts`). `ClassifierGeo` is `{ id, kind, x, y, width, height, hidden?, protectedBorder?, usymbol?, uid, page?, quarkName?, coreLeaf }`.
- **Impact**: a class row that differs from the jar is now a core defect, shared with description and state. Class files that still cite retired modules in comments (`renderer-classifier-*`, `class-badge`, `class-stereotype`, `class-layout-fonts`) are the note code #304 retires.
- **Confidence**: High

## Observation: the class geometry carries the measurer core's images draw with
- **Context**: a multi-page test that called `renderClass(layoutClass(...))` drew no class at all after the move.
- **Finding**: core's images measure when they draw, so the renderer needs the layout's measurer. Only the plugin (`index.ts`) used to put it on the geometry and `renderCoreLeaf` returned silently without one. `ClassGeometry.measurer` is now required and each layout (`layout.ts`, `class-layout-multipage.ts`, `class-elk-layout.ts`) sets it; `ClassPageGeometry` is the per-page part without it.
- **Impact**: a hand-built `ClassGeometry` in a test needs `measurer`.
- **Confidence**: High

## Observation: the circled character's font is not the default font
- **Context**: porting `EntityImageClassHeader#getCircledCharacter` and `SkinParam#getFont`.
- **Finding**: `SkinParam.java:494` skips `defaultfontname` for `FontParam.CIRCLED_CHARACTER`, so `skinparam defaultFontName` does not change the spot letter; `defaultFontSize` and `defaultFontStyle` do. On the oracle's platform `Courier` resolves to the same face as `Monospaced`: the jar draws byte-identical outlines for both at sizes 12, 17 and 20 for `C`, `I`, `E`, `A` and `@`.
- **Impact**: `spot-glyph-sized-data.ts#isDefaultSpotFace` treats both families as the default face. A (letter, size, face) with no capture draws no letter; captures are added from a jar SVG, as `class-spot` and `class-spot-size` did for `Y`, `Z` and size 20.
- **Confidence**: High

## Observation: an unknown spot colour is the neutral grey at one site
- **Context**: `tests/unit/core/unknown-color-neutral.test.ts` failed after the move.
- **Finding**: the jar reads a spot's colour with the throwing `getColor` (`StereotypeDecoration.java:163`, `:175`) and draws an error page; under the 2026-11-04 ruling (#143) we draw with `UNKNOWN_COLOR_NEUTRAL`. Core's `StereotypeDecoration` takes the colour resolver as a parameter and never throws, so the ruling lives in `class-entity-attributes.ts#classStereotypeOf`. `objectdiagram/command/leaf-command-support.ts:32` still passes plain `parseColor`.
- **Impact**: a second engine that builds a `Stereotype` needs the same resolver to keep the ruling.
- **Confidence**: High

## Observation: core writes what the jar writes on the entity group
- **Context**: tests that pinned class's own group attributes.
- **Finding**: `UGroup#fix` writes every non-word character of a group attribute as `.` (`UGroup.java:71-72`), so `data-qualified-name` of `x"y` is `x..y`. The group carries `data-source-line`, which counts the document's lines only: a caller's named theme adds none, a written `skinparam` does (jar: `class A` after one `!theme` line is line 2).
- **Impact**: two renders that differ by a config line differ in `data-source-line`; compare them without it.
- **Confidence**: High

## Observation: under `FixedMeasurer(8,16)` core's class is 2px off the retired class code
- **Context**: two byte-exact pins (`lengthadjust-lad-t1b`, `class-newpage-layout`) changed.
- **Finding**: with the jar-matching `DeterministicMeasurer` the old tree, this tree and the jar agree (0 diffs on the probes). With the fake fixed measurer the row height and name baseline differ by 2, because the retired code floored a row at its own constant where core reads the measurer.
- **Impact**: a pin taken under `FixedMeasurer` says nothing about the jar; re-capture it, do not chase it.
- **Confidence**: Medium

## Observation: two class parser divergences the fixtures surfaced
- **Context**: authoring `tests/fixtures/class-entity-images/class-*`.
- **Finding**: (1) `class "Long name" as C<K, V>` then `C --> D`: the jar has one entity `C`; ours creates a second `C` for the link (197 diffs). (2) `skinparam spotChar<<a>><<b>> E` is a syntax error in the jar; ours accepts it. Both were so before #303.
- **Impact**: neither has an issue yet. The jar matches `spotchar<<stereo>>` for a class written `<<stereo>> <<other>>`, as ours does.
- **Confidence**: High

## Observation: about 120 comments name files this step deleted
- **Context**: the retirement removed 46 class files and two core ones.
- **Finding**: `theme-graph-colors-{a,b,c}.ts`, `skinparam-element-buckets.ts`, `theme.ts` and class's note code still say "read by `renderer-classifier-box.ts`" and the like. Many of those theme fields are now written and never read.
- **Impact**: the fix is to delete the write-only theme fields with their comments, once, after #304 retires class's note code. Editing the comments alone would leave the dead fields.
- **Confidence**: Medium

## Observation: description reads `actorStyle` once, from the whole document
- **Context**: a shadowed-actor probe for #260 with two `skinparam actorStyle` lines scored 53.
- **Finding**: `DescriptionSkinParam`'s constructor (`description-skin-param.ts:45-58`) snapshots `actorStyle`, `componentStyle` and `packageStyle` from the dispatcher's pre-scanned skinparam map, so `actor A` then `skinparam actorStyle hollow` draws A hollow. The jar binds the symbol when the command runs (`CommandCreateElementFull.java:281-282`, `USymbols.java:165`), so A is a stick man. `actor A` / `actor/ B` / `skinparam actorStyle hollow`: 22 diffs. Same before #303.
- **Impact**: a parser-seam divergence, not an image one; no issue yet. The class's own doc comment calls the snapshot a decision (D3).
- **Confidence**: High

## Observation: `EntityImageTips` moves with class's notes, in #304
- **Context**: #303 lists `EntityImage*`; `EntityImageTips` is the one class image not in core.
- **Finding**: it is an `Opale` per tip over a `BodyFactory.create3` body (`EntityImageTips.java:190-201`), sized and placed through the note geometry (`NoteGeo`, `note-tips-resolve.ts`, `class-ink-note.ts`) that class's notes share. Moving it alone needs a third leaf path that #304's class step then replaces. Core's `Entity#putTip` also holds a `Display` where upstream holds a `Tip` with its own colours and stereotype (`Entity.java:516-517`, `Tip.java:51-73`).
- **Impact**: #304's class step ports `Tip` and `EntityImageTips` and retires `ClassLeafImage`, `note-tips-resolve.ts` and `ClassCoreLeaf.innerPosition`. #303's members (#253, #259, #260, #288, #294, #377) all hold without it.
- **Confidence**: High
