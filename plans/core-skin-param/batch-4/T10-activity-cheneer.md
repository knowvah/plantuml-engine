# T10: activity-legacy and cheneer

**Context.** D1 to D3. The two that differ most from the others, and the two cuca engines among the thirteen.

**Writes:** delete `src/diagrams/activity-legacy/activity-legacy-skin-param.ts` and `src/diagrams/cheneer/cheneer-skin-param.ts`. Move the
imports of `activity-legacy/{ActivityDiagram,ActivityDiagramFactory,activity-legacy-font-param}.ts`,
`cheneer/{ChenEerDiagram,ChenEerDiagramFactory}.ts` and `tests/unit/core/svg-dimension-style-skin-param.test.ts`.

**Read:** [../members.md](../members.md); both files whole; SkinParam.java:334-341, 391-415 (`getBackgroundColor`: an unknown colour is white, not the style);
`src/core/skin/SkinParamColors.ts`.

**Interface in:** core `SkinParam`, `SkinParamSource` (T2 to T4).

## Acceptance
- Given `sprite-` and `guillemet-` for activity-legacy and cheneer, then 0 diffs, in `ZERO`.
- Given the `background-*`, `same-class-width-*` and `swimlanes-activity-legacy` rows, then they stay `ZERO`.
- Given the activity-legacy and cheneer DOT-parity files, then every golden stays EQUAL.
- Given the snapshot, then each `DIFF` is a journaled member of [../members.md](../members.md), and none is `AWAY`.

Observability: N/A. Rollback: Reversible.
