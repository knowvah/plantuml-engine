## Observation: a class link made by `implements`/`extends` in a class header has no `sourceLine`
- **Context**: csq T2, storing a link's own arrow style from `rel.link.getStyleBuilder()`.
- **Finding**: `class A implements B` makes a `Relationship` with no `sourceLine`, so the pre-csq `styleBuilderAt(line)`
  lookup never gave it an own arrow style. Its core `Link` does hold the right builder. Row: `guxode-39-dobi371`.
- **Impact**: until T12 the annotator keeps the old condition. A reader that moves to the link's builder gains these links,
  and their caller-tier value is the flat theme's, while a link that has a `sourceLine` drew its style's before.
- **Confidence**: High

## Observation: `createStyleDispatch` places each skinparam at its own line only when given `skinparamAssignments`
- **Context**: csq T2, the class parse needs a link's builder as it stood at the link's line.
- **Finding**: `positionedDeclarationsOf` puts a skinparam where the `<style>` before it stands. `locatedDeclarationsOf`
  (moved from sequence to `mindmap-style-builder.ts`) uses each assignment's own position and value, so a key assigned
  twice executes twice and the priorities in `Value#toString` grow. The values stay equal (0 of 2,250 class inputs).
- **Impact**: compare values without the `(priority)` suffix across the two dispatches.
- **Confidence**: High

## Observation: each `newpage` page has its own theme and style builder
- **Context**: the csq review, after T2 had scoped the class theme to the first page as description does.
- **Finding**: `core/later-pages.ts` splits the block at the `newpage` lines the parser executes (`core/newpage-lines.ts`
  skips the ones inside a note, a legend or a body) and gives each page a theme from its own declarations, `skin`
  included. The jar's SVG holds page 1 only, so no SVG oracle covers the later pages.
- **Impact**: test a later page through `renderPagesSync` (`tests/unit/class/csq-later-pages.test.ts`).
- **Confidence**: High
