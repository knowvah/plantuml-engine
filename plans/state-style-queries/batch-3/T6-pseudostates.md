# T6: pseudostates read their own merged style (#238)

**Writes:** `src/diagrams/state/renderer-pseudostate.ts`, `state-pseudokind.ts`, and the readers of
`STATE_HISTORY_BUCKET`, `STATE_CIRCLE_START_BUCKET`, `STATE_CIRCLE_END_BUCKET`, `STATE_CHOICE_DIAMOND_BUCKET`,
`STATE_CHOICE_BUCKET`, `STATE_ACTIVITY_BAR_BUCKET`, `stateCircleStart/EndLineThickness`.

## Steps

1. Read `EntityImagePseudoState.java:96-130` (`drawU`: `colors.getColor(style, PName.LineColor, …)`,
   `style.getShadowing()`, `style.getStroke(colors)`) and each circle/branch/bar image's `drawU`.
2. For each pseudostate kind, read the style through T5's core query on `state.entity`, apply the entity's `Colors`
   as upstream does (`Colors#getColor(style, …)`), and the D4 helper. Delete the bucket reads.
3. Remove the history-specific theme plumbing in `state-pseudokind.ts` that the query replaces.

## Acceptance

- Given `m238_history_style`, `m238_history_inline` and the four history fixtures of group2681, then each renders at 0
  diffs (pin them `ZERO`).
- Given every state corpus row with a start/end circle, choice, fork/join bar or history, then the snapshot shows no
  mode-1 difference except rows moving toward the jar.
- Given mode 2 (`theme: 'dark'`), then a start circle's colours equal the T2 capture.

Observability: N/A. Rollback: Reversible.
