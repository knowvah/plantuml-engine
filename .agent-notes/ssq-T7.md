## Observation: single-line nested `<style>` blocks do not parse as nested selectors
- **Context**: rewriting leaf-zone tests through `renderSync`.
- **Finding**: `stateDiagram { name { BackGroundColor X } description { ... } }` on one line applied no style; the same source with `name {` / `}` on separate lines did.
- **Impact**: test sources must put nested blocks on their own lines.
- **Confidence**: Medium (observed, mechanism in the style parser not read).

## Observation: name_description_body cannot reach 0 from T7
- **Context**: T7 acceptance says 57 -> 0.
- **Finding**: 53 diffs remain, all on composite `s1` (title/description font sizes, header height 17 vs 19, width 202 vs 233); leaves match.
- **Impact**: closes with T8.
- **Confidence**: High.
