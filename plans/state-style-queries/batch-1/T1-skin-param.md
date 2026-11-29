# T1: the state skin param holds the document's builder (decisions.md D2)

**Writes:** `src/diagrams/state/StateDiagram.ts` (`createStateDiagram`), `src/diagrams/state/parser.ts`
(`initParseState`, the pass loop), a core dispatch module (for example `src/core/style/style-dispatch.ts`),
`tests/unit/state/state-skin-param.test.ts`.

## Steps

1. Read `CommonCommands.java:78-81`, `CommandSkinParam.java`, `CommandStyleMultilinesCSS.java:80-95`,
   `SkinParam.java:164-167,217-218` and `TitledDiagram.java:109-110`. Then `cheneer-style-dispatch.ts`,
   `ActivityDiagramFactory.ts:244-260` and `mindmap-style-builder.ts` (`createMindmapSkinParam`, `executeDeclaration`,
   `positionedDeclarationsOf`).
2. Write the core dispatch with the shape the engine copies share (`createStyleDispatch`, `executeDeclarationsBefore`).
   Do not touch the engine copies; list them in `.agent-notes/ssq-T1.md` for a cleanup issue.
3. In the state parse, execute the declarations in source order as the passes walk the lines (pass ONE is enough:
   upstream runs `CommandSkinParam` in every pass, but muting twice gives the same builder; check that and journal it),
   and the rest after the last line, as `ActivityDiagramFactory.ts` does. A rejected `<style>` returns the refusal
   the dispatch returns, at the line upstream reports (`style-2997` rows show the shape).
4. `createStateDiagram` takes the dispatch's style and wraps it: `SkinParamDelegator` over the current `SkinParamFresh`,
   overriding `getCurrentStyleBuilder()` (and only the other members a T5 query reaches: list them).
5. Test: for each `.puml` under `tests/fixtures/state-style/` (after T3; until then, five inline sources covering a
   `<style>`, a `skinparam stateBackgroundColor<<x>>`, a `skin`, an inherited `{{ }}` embed and `skinparam mode dark`),
   the parse-end builder and `currentStyleBuilderOf(pre)` answer the same `Value#toString` for `BackGroundColor`,
   `LineColor`, `FontColor`, `FontSize`, `LineThickness`, `RoundCorner` on `STATEDIAG_STATE`, `STATEDIAG_STATE_NAME`,
   `STATEDIAG_STATE_GROUP`, `StyleQueries.ARROW.add('stateDiagram')` and `StyleQueries.DIAMOND.add('history')`.

## Acceptance

- Given `<style> state { BackGroundColor gold }`, when the block parses, then
  `entity.getSkinParam().getCurrentStyleBuilder().getMergedStyle(STATEDIAG_STATE).value('BackGroundColor')`
  prints `#FFD700` for a projected state's entity.
- Given two `parseState` calls on different sources, then their entities' builders are different objects.
- Given the snapshot inputs (once T2 exists, rerun it then), then the builder comparison of step 5 shows 0
  unexplained differences.
- Given the T1 tree, then every state survey row and authored gate is unchanged (nothing reads the builder yet).

Observability: N/A. Rollback: Reversible.
