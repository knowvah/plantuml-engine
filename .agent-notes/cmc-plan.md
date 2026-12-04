## Observation: core lacks AbstractClassOrObjectDiagram; class rewrites association links on its AST
- **Context**: Planning #311 (class onto the core cuca model), step-1 check of the class command list.
- **Finding**: Every live `diagram.*` call in `ClassDiagramFactory`'s commands has a core port except the methods of
  `objectdiagram/AbstractClassOrObjectDiagram.java` (`associationClass` x2, `insertBetween`,
  `getNbOfHozizontalLollipop`, `setLegend`) and `ClassDiagram.java` itself. The port emulates them as AST rewrites in
  `class-assoc-{couple,double-couple,subsume,circle-group}.ts`. Core `Link`/`LinkArg`/`LinkType` already have every
  member those bodies use.
- **Impact**: The cmc brief ports it into `src/core/objectdiagram/` (D2) before moving the engine.
- **Confidence**: High

## Observation: class folds hide/remove in two places, parse end and layout time
- **Context**: Same planning; designing the AST snapshot from cmde D5.
- **Finding**: `parser.ts:105-110,480-487` apply portion/kind/entity/visibility directives onto classifier fields at
  parse end; `layout.ts:157-158,296-309,404` and `class-elk-layout.ts:119,142-143` compute removed ids, removed
  ranks, hidden ids, hidden notes and member-portion suppression at layout time.
- **Impact**: The cmc snapshot's `derived` section carries all five layout-time answers (D5).
- **Confidence**: High

## Observation: cross-engine imports need a layering allow entry
- **Context**: Same planning; reusing description's symbol-style skin param for class.
- **Finding**: `tests/architecture/layering.test.ts:142-172` allowlists each class -> description import with a reason.
- **Impact**: cmc T2 adds one entry for `DescriptionSkinParam` (D3).
- **Confidence**: High
