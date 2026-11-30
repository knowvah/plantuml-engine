# T2: port `DescriptionDiagram.java`, and check core is complete for description

**Upstream:** `descdiagram/DescriptionDiagram.java` (100 lines), `DescriptionDiagramFactory.java` (139;
`createEmptyDiagram`, the command list), `descdiagram/command/*.java`, `command/CommonCommands.java`,
`decoration/symbol/USymbols.java` (`fromString` overloads), `skin/ISkinParam.java` (`actorStyle`, `componentStyle`,
`packageStyle`).

**Writes:** `src/diagrams/description/DescriptionDiagram.ts`, `tests/unit/description/DescriptionDiagram.test.ts`; a
core file only if step 1 finds a gap.

## Steps

1. **Step 1 of the umbrella, for description.** List every `diagram.*`, `entity.*`, `link.*` call in
   `descdiagram/command/*.java`, the shared commands the factory adds (`CommandEndPackage`, `CommandNamespaceSeparator`,
   `CommandHideShow2`, `CommandRemoveRestore`, `CommandHideShowByGender`, `CommandFactoryNote*`, `CommandCreateJson*`,
   `CommandCreateMap`, `CommandCreateDomain`, `CommandUrl`), and every method `DescriptionDiagram.java` calls
   (`leafs`, `getLeafType`, `getUSymbol`, `muteToType(type, symbol)`, `applySingleStrategy`, `getPragma`). Confirm each
   core port and read its body against the Java. Port a missing one under its upstream name, with a test. Journal the
   list and the verdict (planning: none missing beyond T1's class).
2. Port `DescriptionDiagram.java` whole: constructor (`:52-54`), `cleanId` (`:56-67`: `()` prefix trimmed, `:x:/` and
   `(x)/` business forms unwrapped, else `super.cleanId`), `isUsecase` (`:69-79`), `makeDiagramReady` (`:80-89`:
   `super.makeDiagramReady()`, then STILL_UNKNOWN leaves `muteToType(DESCRIPTION, isUsecase() ? actorStyle().toUSymbol()
   : USymbols.INTERFACE)`), `checkFinalError` (`:90-98`: `packSomePackage` when `USE_INTERMEDIATE_PACKAGES` is false,
   then `applySingleStrategy`, then `super.checkFinalError()`). If core's `TitledDiagram` slice has no
   `makeDiagramReady`/`checkFinalError` default, add them on `DescriptionDiagram` with the `AbstractDiagram.java:162,166`
   defaults quoted (cms journal 3 precedent).
3. **The skin param (D3).** Find where layout resolves actor, component and package style today (`layout-types.ts:48`,
   `usymbol-resolve.ts:43`, `layout-package-style.ts`) and from what input (theme, `block.styleSource`). Build a skin
   param that answers `actorStyle()`/`componentStyle()`/`packageStyle()` from that same input, wrapping
   `DispatchSkinParam(SkinParamFresh)` as `createStateDiagram` does. Log every `ISkinParam` member the model calls on a
   handful of component and use-case fixtures and journal the list.
4. A `createDescriptionDiagram(source, preprocessing, previous?, dispatch?)` factory beside it
   (`DescriptionDiagramFactory.java#createEmptyDiagram`). Not wired into `parseDescription` yet.

## Acceptance

- Given `cleanId("() foo")`, `cleanId(":Actor:/")`, `cleanId("(Use)/")`, `cleanId("x")`, then `foo`, `Actor`, `Use`,
  and core's `cleanId("x")` result.
- Given a leaf created STILL_UNKNOWN and one `USECASE` leaf, when `makeDiagramReady` runs, then the unknown leaf is
  `DESCRIPTION` with `actorStyle().toUSymbol()` (`ACTOR_STICKMAN` by default); without the usecase leaf, `INTERFACE`.
- Given `skinparam actorStyle awesome` in the source, then the skin param's `actorStyle()` is `AWESOME` and the
  unknown leaf above mutes to `ACTOR_AWESOME`.
- Given `!pragma useIntermediatePackages false` and `A { B { c } }`, when `checkFinalError` runs, then A is packed;
  without the pragma, nothing is.

Observability: N/A. Rollback: Reversible.
