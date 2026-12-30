# Class drawn by core's export (toward #428), 2026-12-29

Upstream paths below are under `src/main/java/net/sourceforge/plantuml/`.

## Observation: the swap is nearly conformant before any class code changes

- **Context**: an experiment that handed class's maker's text block to `core/titled-text-block-export.ts` for a
  single-page, non-ELK source, and compared the result with the commit before it over the 955 class and object corpus
  fixtures.
- **Finding**: 77 fixtures changed a byte. Against the jar's comparator 76 stayed at 0 diffs and one got worse
  (`skinparam pathHoverColor`, below). Of the tags that changed, 29 more `rect` tags became byte-equal to the jar's
  (`style="stroke:none;"` on the document background), and `path` tags went from 130 to 121 of 270 (next
  observation). 16 of 23,764 class, object and oracle tests failed, 13 of them on the hover colour.
- **Impact**: the route is `{ route: 'CLASS_SVEK', printed: 'CLASS' }`-shaped: the class finalizer of
  `core/assemble-svg.ts` draws the document background itself and must not see an exported fragment.
- **Confidence**: High

## Observation: a circled character's path differs from the jar's by 0.001, either way

- **Context**: the `path` tags that changed in the experiment.
- **Finding**: every differing number is off by exactly 0.001, on both the old and the new drawing, in different
  fixtures. `core/spot-glyph-data.ts` holds the glyph outlines read off jar renders at three decimals (AWT is absent),
  where the jar adds float outline coordinates to the translate (`klimt/drawing/svg/DriverCenteredCharacterSvg.java:75-81`,
  `SvgGraphics.java:1004-1028`). A three-decimal coordinate plus a translate with a half-thousandth, or any of them under
  `scale .5`, lands on a rounding boundary, and the last bit of the translate's sum decides the side.
- **Impact**: not a regression of either drawing and not fixable without the outlines at full precision. The
  comparator's tolerance covers it.
- **Confidence**: Medium (mechanism read from both sources; no controlled run with full-precision outlines)

## Observation: a class page is drawn as often as upstream draws it, not more

- **Context**: retiring `core/svek/svek-draw-state.ts`, which put a pass's qualifier moves and `LinkConstraint` ends
  back so that one laid-out geometry could be rendered again.
- **Finding**: with the export, one layout is walked for its ink and drawn once, as `TextBlockExporter` does. Drawing
  the same `ClassLayout` page a second time moves the ends of a `constraint on links` line (probe: the two bodies
  differ). No production path does that: `src/index.ts` lays out per render, and `xdotPicture` gets its own layout.
- **Impact**: a test that wants two renders renders the source twice. `LinkConstraint#keepPosition` and
  `SvekEdgeLine#keepStart` are gone with their only caller.
- **Confidence**: High

## Observation: `newpage` hands the dpi on, and nothing else

- **Context**: three later-page rows of `class-scale-export` lost their `skinparam dpi` scale once the export read the
  page's own skin parameters.
- **Finding**: `descdiagram/command/CommandNewpage.java:84-88` copies the dpi to the new page's diagram when it is not
  96. `class-page-finish.ts#withDpiHandedOn` does the same; a page's own `skinparam dpi` comes later and wins.
- **Impact**: none beyond the rows; recorded because the parser comment used to say the hand-on was not modelled.
- **Confidence**: High

## Observation: `!option handwritten` did not reach a class diagram

- **Context**: the export reads `diagram.isHandwritten()` (`TitledDiagram.java:113-118`), which answers the skinparam
  or the option of the preprocessing artifact.
- **Finding**: `class-page-finish.ts#pageDiagramFactory` built every page's diagram over an empty
  `PreprocessingArtifact`, so only `skinparam handwritten true` drew by hand. The `sketchy` theme writes the option,
  so `class.sketchy` and `object.sketchy` of `tests/fixtures/caller-theme/` stood at 18 and 11 diffs under #402.
- **Impact**: each page now gets the block's artifact (`preprocessingArtifactOf`, as `CommandNewpage.java:85-86` hands
  it on). Both theme rows are at 0, and `class-scale-export/class/hand-option*.puml` are jar rows for the option
  itself. A handwritten link carries no `codeLine` in the jar (`klimt/drawing/hand/UGraphicHandwritten.java:89-92`).
  The handwritten rows still open under #402 are activity, mindmap and gantt.
- **Confidence**: High

## Observation: things seen and left alone

- **Context**: the comment and citation sweep after the class renderer was deleted.
- **Finding**:
  - `GraphvizImageBuilder#printGroups` is at `svek/GraphvizImageBuilder.java:460-475` (the mute at `:468-470`).
    `diagrams/description/ast.ts:43`, `core/svek/image/EntityImageEmptyPackage.ts:3` and three `activity-legacy` tests
    still cite `:416-418`.
  - `core/assemble-svg.ts#finalizeShellFragment` is a flat switch of 40 NLOC and CCN 28, over the hook's limits before
    and after this change (41 and 28 at `47adbccf3`).
  - `RenderFragment`'s doc comments on `preChromeWidth`, `documentBackgroundRect`, `diagramBorderColor` and `drawnMaxX`
    still name the deleted class renderer. They are published in `dist/*.d.ts`; a `//` note beside each says what holds
    now, as `510913bee` did for the border fields.
  - `theme.colors.graph.classBorderColorByStereo` is written by `core/skinparam-stereo-keys.ts` and read by nothing
    in `src`, at `47adbccf3` as well.
  - A class diagram's skinparam warnings are the first page's on every page (`class-warnings.ts`); upstream adds a
    warning to the diagram its line stands in (`command/CommandSkinParam.java:97-104`).
  - One captured source lays out differently from the jar, before and after this change (jar 371x248, ours 440x225):
    generic classes, `A [q1] --> GG`, `A --> GG <<foo>> : tagged`, `note right of A <<foo>>`. Not reduced.
- **Impact**: each is a separate, small piece of work.
- **Confidence**: High for the first five; Medium for the last (measured, mechanism not read)

## Observation: the shared export did not hand four options to its SvgOption

- **Context**: the one fixture that got worse, and the same sources on a state diagram.
- **Finding**: `TextBlockExporter#createUGraphicSVG` (`core/TextBlockExporter.java:393-425`) sets the hover colour of a
  path, the link target, `preserveAspectRatio` and the interactive assets. `titled-text-block-export.ts` set none, so
  state, Chen EER and legacy activity ignored `skinparam pathHoverColor`, `svgLinkTarget`, `preserveAspectRatio` and
  `!pragma svginteractive`; state did before #436 too. Class ignored the last three (its own document wrote the hover
  style only). `withFont` and `withConfigurationStore` (`:401-403`) are set but nothing reads them
  (`SvgGraphics.java:743` is commented out).
- **Impact**: fixed in the export; rows in `tests/fixtures/titled-export-options/`.
- **Confidence**: High

## Observation: a defs payload with CDATA was dropped by the merge

- **Context**: the hover style under a title, where the body's defs pass through `mergeFragmentDefs`.
- **Finding**: `klimt/document-shell-fragment.ts#splitTopLevelElements` counted `<![CDATA[...]]>` as an opening tag, so
  a `<style>` never closed and the element was dropped without an error. No producer wrote CDATA into a merged payload
  before.
- **Impact**: fixed by blanking CDATA sections before the scan, with `indexOf` so the scan stays linear.
- **Confidence**: High

## Observation: `skinparam svgLinkTarget` reaches the body of few engines

- **Context**: a title holding a link, which the document parts draw through `annotations/blocks-creole.ts`.
- **Finding**: the parts wrote `target="_top"` whatever the skinparam said, on every engine; fixed
  (`annotations/style.ts`, `AnnotationBoxStyle.linkTarget`). The bodies still do on description, use case, class,
  sequence and mindmap (measured against the jar, one source each: the jar writes `_blank` on every link, ours `_top` on
  the body's). Activity and the engines on the shared export are right.
- **Impact**: each engine's own `SvgOption` needs `theme.svgLinkTarget`; class gets it by moving onto the export. The
  others are not done here. `tests/unit/core/theme-config-tables.test.ts` no longer lists `svgLinkTarget` as held only.
- **Confidence**: High
