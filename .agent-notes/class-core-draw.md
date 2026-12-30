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
