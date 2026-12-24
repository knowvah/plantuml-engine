## Observation: an engine snapshot with an asset store hides the no-artwork answer
- **Context**: csp T6 (#350), moving files onto core's `SkinParam`.
- **Finding**: the mission's snapshot and every golden ratchet render with the emoji store, so an emoji always has
  artwork. Without a store core's class draws the platform glyph (`UNTINTED_GLYPH_COLOR`), where files' own copy drew
  nothing. Only `tests/oracle/svg-conformance/extensions.ratchet.test.ts` renders files without a store; nine pins moved.
- **Impact**: a change to a shared text path needs a second snapshot without `assetStore`, and one on the default
  measurer. files keeps its answer in `src/diagrams/files/parser.ts#withoutPlatformGlyph` until #412 is ruled on.
- **Confidence**: High; measured on 7,841 inputs with a store, and on the 76 with an emoji or a listing without one.

## Observation: chrome text does not read the diagram's skin param
- **Context**: csp T6, `tests/fixtures/core-skin-param/guillemet-regex`.
- **Finding**: `src/core/annotations/blocks-creole.ts#chromeSkinSimple` answers `guillemet`, `getMonospacedFamily` and
  `getPadding` with constants, where `DiagramChromeFactory.java:358, 374, 394, 420, 431` hands over the diagram's own.
- **Impact**: a title, header, footer, caption or legend ignores those skinparams in every engine that draws one.
- **Confidence**: High; class, sequence, state, ebnf, activity, mindmap and regex rendered against the jar.
