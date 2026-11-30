## Observation: style-dispatch engine copies, now that a core one exists
- **Context**: ssq T1 (#306) moved `src/core/klimt/sprite/listsprite-style-dispatch.ts` to
  `src/core/style/style-dispatch.ts` and routed list-sprite and state through it (D2).
- **Finding**: Engine copies of the same `createStyleDispatch`/`executeDeclarationsBefore` pair remain:
  `src/diagrams/{regex/regex,ebnf/ebnf,wire/wire,timing/timing,cheneer/cheneer,activity-legacy/legacy}-style-dispatch.ts`,
  and inline copies in `board/BoardDiagramFactory.ts`, `mindmap/MindMapDiagramFactory.ts`, `wbs/WBSDiagramFactory.ts`,
  `chart/ChartDiagramFactory.ts`, `nwdiag/NwDiagramFactory.ts`, `gantt/GanttDiagramFactory.ts`; sequence has a
  position-exact variant (`sequence-skin-param.ts`, reads `skinparamAssignments`).
- **Impact**: A cleanup issue can route them through `src/core/style/style-dispatch.ts`. The core one does not tag
  dark mode by itself; `markDarkScheme` does it (list-sprite does not call it, as before).
- **Confidence**: High

## Observation: the parse-time builder equals currentStyleBuilderOf on every state input
- **Context**: ssq T1 step 5, `plans/state-style-queries/measurements/builder-equivalence.mts`.
- **Finding**: 628 parsed state inputs (299 cache + fixtures), 6 properties × 5 queries: 0 differences, `mode dark`
  compared against a dark-tagged clone. Bad `<style>` sheets never reach the state parse: `index.ts` cuts them first
  (`commandCutsOf`, `style-command.ts`), so the dispatch's refusal path is unreachable through `renderSync`.
- **Impact**: Per-element queries can read `entity.getSkinParam().getCurrentStyleBuilder()` without a gate.
- **Confidence**: High
