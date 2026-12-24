# T8: nwdiag, wire, gantt

**Context.** D1 to D3. wire has the one copy that caches its sheets, as core does. gantt's class is also used as a value.

**Writes:** delete `src/diagrams/nwdiag/nwdiag-skin-param.ts`, `src/diagrams/wire/wire-skin-param.ts` and
`src/diagrams/gantt/gantt-skin-param.ts`. Move the imports of the seven nwdiag files, `WireDiagram.ts`, `WireDiagramFactory.ts`,
`gantt/{GanttDiagram,GanttDiagramConfig,GanttDiagramFactory}.ts`, `gantt/draw/header/TimeHeader.ts`, and the tests
`nwdiag/helpers/nwdiag.ts`, `wire/helpers.ts`, `gantt/{gantt-skin-param.test,draw/TaskDrawSeparator.test,draw/AbstractTaskDraw.test,helpers/gantt-diagram-fixture}.ts`,
`core/svg-dimension-style-skin-param.test.ts`. Rerun the fork pin: the `wire-skin-param.ts` row of
`tests/architecture/cuca-fork-pin.json` goes.

**Read:** [../members.md](../members.md); the three files whole; `TimeHeader.ts:25-95`: its import of `SkinParam` stays a **value** import (`instanceof`). Now that the
class is shared, check what else can reach that `instanceof`.

**Interface in:** core `SkinParam`, `SkinParamSource` (T2 to T4).

## Acceptance
- Given `sprite-nwdiag`, `guillemet-nwdiag` and `guillemet-gantt`, then 0 diffs, in `ZERO`.
- Given the `sprite-gantt*` and `sprite-wire*` rows, then they stay `ZERO`.
- Given the snapshot, then each `DIFF` is a journaled member of [../members.md](../members.md), and none is `AWAY`.

Observability: N/A. Rollback: Reversible.
