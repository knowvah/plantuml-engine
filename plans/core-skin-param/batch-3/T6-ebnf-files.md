# T6: ebnf, regex, listsprite, files

**Context.** D1 to D3. regex and listsprite re-export ebnf's class, so they move with it. listsprite's file is a core module that imports
from `src/diagrams/`.

**Writes:** delete `src/diagrams/ebnf/ebnf-skin-param.ts`, `src/diagrams/files/files-skin-param.ts` and
`src/core/klimt/sprite/listsprite-skin-param.ts`. Keep `src/diagrams/regex/regex-skin-param.ts` for `tileStyleBuilder` only,
without its re-export. Move the imports of the 14 ebnf files, `PSystemRegex.ts`, `PSystemRegexFactory.ts`,
`ListSpriteDiagram.ts`, `ListSpriteDiagramFactory.ts`, `files/{files-row,parser,renderer}.ts`, and the tests
`ebnf/{helpers,factory-common.test}.ts`, `regex/helpers.ts`, `files/files-row.test.ts`,
`activity/ftile/vcompact/FloatingNote.test.ts`, `core/svg-dimension-style-skin-param.test.ts`. Remove the listsprite entry in
`tests/architecture/layering.test.ts:92-99`.

**Read:** [../members.md](../members.md); the four files whole. files lacks `svgDimensionStyle` and reads the theme for it: move it to the member only if its output
stays the same.

**Interface in:** core `SkinParam`, `SkinParamSource` (T2 to T4).

## Acceptance
- Given `sprite-ebnf-note`, `sprite-files-note`, `guillemet-ebnf` and `hyperlink-ebnf`, then 0 diffs, in `ZERO`.
- Given `guillemet-regex`, then it stays `OPEN` at 4, and its reason names the title mechanism (D9).
- Given the layering test, then it passes without the listsprite entry.
- Given the snapshot, then each `DIFF` is a journaled member of [../members.md](../members.md), and none is `AWAY`.

Observability: N/A. Rollback: Reversible.
