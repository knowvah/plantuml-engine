## Observation: a caller Partial<Theme> with colors.elements wipes every document element bucket
- **Context**: ssq T6 moved state pseudo-states onto per-element style queries with D4's caller tier.
- **Finding**: `deepMergeTheme` (`src/core/theme-merge.ts:141-157`) spreads `partial.colors` over the built theme,
  so a caller `colors.elements` replaces the whole map; `mergeElementBuckets` exists but is not used there. Any engine
  reading element buckets drew skin defaults for document-styled elements under such a theme.
- **Impact**: Engines moving onto per-element queries (#307 description, #308 class) meet the same choice; #312 asks
  the maintainer. `style-caller-theme.ts#CallerTheme.elementsReplaced` reproduces the old output meanwhile.
- **Confidence**: High

## Observation: the state `[*]` circles are synthesised geometry, not projected states
- **Context**: ssq T6.
- **Finding**: `layout.ts#buildPseudoNodeGeos` and the composite `addLocalPseudoNodes` build the start/end circles
  from transition endpoints; the `*start*`/`*end*` entities exist on the diagram but are not projected. Their style
  needs the document builder, now carried as `StateDiagramAST.styleBuilder`.
- **Impact**: Any per-element read for a `[*]` node goes through `withAnchorPseudoStyles` (or the AST builder).
- **Confidence**: High
