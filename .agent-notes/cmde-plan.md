## Observation: core has no AbstractEntityDiagram; three engine diagrams copy getDotStrings
- **Context**: Planning #310 (description onto the core cuca model), step-1 check of the description commands.
- **Finding**: Every `diagram.*` call in `descdiagram/command/*.java` has a core port, but upstream's
  `classdiagram/AbstractEntityDiagram.java` (`getDotStrings`, `getDescription`, `packSomePackage`) has no core class.
  `StateDiagram.ts` and `ChenEerDiagram.ts` each copy `getDotStrings`; description copies `packSomePackage` in
  `namespace-pack.ts`; class copies it in `class-namespace-pack.ts`. Core `Entity#canBePacked`/`setPacked` exist.
- **Impact**: The cmde brief ports it into `src/core/classdiagram/` (D2); step 3 (#311) can extend it for class.
- **Confidence**: High

## Observation: description resolves actor/component/package style at layout, upstream at command time
- **Context**: Same planning; `DescriptionDiagram#isUsecase` and `USymbols.fromString` need the skin param.
- **Finding**: Upstream reads `skinParam.actorStyle()`/`componentStyle()`/`packageStyle()` while the command executes
  (`CommandCreateElementFull.java:282,303`, `CommandPackageWithUSymbol.java:202`, `DescriptionDiagram.java:69-89`).
  The port's AST stores a keyword (`descriptive-keywords.ts` `USymbol`) and resolves the style once at layout
  (`layout-types.ts:48`). Core `ISkinParam` has none of these members; `USymbols.ts:119` has `SkinParamSymbolStyles`.
  A mid-diagram `skinparam actorStyle` change is therefore read differently (unmeasured).
- **Impact**: An engine moved onto core entities needs a skin param answering those members; cmde D3.
- **Confidence**: High for the code reading; Medium that a mid-diagram change diverges (no oracle run).

## Observation: description folds hide/remove at layout time, so an AST-only snapshot cannot see that move
- **Context**: Same planning; designing the AST snapshot from cms D4.
- **Finding**: `layout.ts:228,402` and `description-elk-adapter.ts:535-538` compute `effectiveHiddenIds`/
  `effectiveRemovedIds` from rule lists stored on the AST (`hideShowRules`, `removeUnlinked`).
- **Impact**: The cmde snapshot carries a `derived` visibility section (D5) so the hide/remove move is checked per task.
- **Confidence**: High
