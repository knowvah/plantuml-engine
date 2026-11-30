## Observation: the bundled d.ts carries the whole style engine
- **Context**: style-index-engine T6, which adds `Style.getQuery()`.
- **Finding**: `dist/plantuml-engine.d.ts` includes non-exported `declare class Style`, `StyleBuilder`, `StyleKey`
  and `StyleSignatureBasic`, because exported types reach them (`FontConfiguration.create(ISkinParam, Style)`,
  `ISkinParam.getCurrentStyleBuilder()`). Adding one method to `Style` changes the d.ts. Files under
  `src/core/style/parser/` that no exported type reaches, and `src/core/utils/BlocLines.ts`, do not.
- **Impact**: a brief that rewrites internal style classes cannot also require "`dist/*.d.ts` unchanged". It needs a
  maintainer ruling on whether transitively emitted internals count, or a plan that cuts the reference first.
- **Confidence**: High (controlled build experiment, diff of 2 lines).

## Observation: StyleAtomTrie returns walk order, not load order
- **Context**: T2, porting `StyleAtomTrie.java:123-137`.
- **Finding**: `findMatching` is a depth-first walk over the query's sorted atoms, with each node's entries before its
  children. Declarations on different paths come back in that walk order, not in load order, and
  `StyleIndex#computeMergedStyle` merges in that order.
- **Impact**: a merge tie that `DarkString#mergeWith` decides by order follows the walk. Expect this when T8 compares
  against the old legacy-then-plain `StyleStorage` scan.
- **Confidence**: High (Java read; port test pins it).
