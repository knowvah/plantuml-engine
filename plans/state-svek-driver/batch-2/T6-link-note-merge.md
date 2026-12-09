# T6: upstream's `note on link` merge in core

**Upstream:** `svek/SvekEdge.java:308-326` (the merge), `:950-954` (how `drawU` draws `labelText`),
`klimt/shape/TextBlockUtils.java` (`mergeLR`, `mergeTB`), `TextBlockHorizontal.java:78-93`,
`TextBlockVertical.java:77-99`.

**Writes:** `src/core/svek/svek-edge-texts.ts` (a sibling if the hook needs one), and
`tests/unit/core/svek/svek-edge-texts-note.test.ts`. If no other caller is left,
`src/core/edge-label-box-note-merge.ts#computeMergedLabelBox` is deleted: grep `src/` first. State still calls it
until T8/T10.

## Steps

1. Build `labelText` as a `TextBlock`. With no note it is `labelOnly`. Otherwise:
   - LEFT: `mergeLR(noteOnly, labelOnly, CENTER)`;
   - RIGHT: `mergeLR(labelOnly, noteOnly, CENTER)`;
   - TOP: `mergeTB(noteOnly, labelOnly, CENTER)`;
   - else: `mergeTB(labelOnly, noteOnly, CENTER)`.
   Use core `TextBlockHorizontal`/`TextBlockVertical` (`src/core/klimt/shape/`). Set `divideLabelWidthByTwo` for
   `HALF_NOT_PRINTED`/`HALF_PRINTED_FULL`.
2. The label's DOT size and the drawn block both come from that one `TextBlock` (`appendLine` reads
   `labelText.calculateDimension`). Remove the copied box arithmetic.
3. `state-link-note-merge.ts`'s operand offsets are the expected values for the drawing positions. Compare in the
   test, for each `note on link` in the state goldens, using a state link built through core `Link`.

## Acceptance
- Given each legacy activity and Chen golden, then the snapshot shows 0 diffs, or each diff is jar-ward (`jar-ward.mts`)
  and journaled with `SvekEdge.java:308-326`.
- Given a `note left on link` and a `note bottom on link` from the state goldens, when the core label text is built,
  then its dimension equals `computeMergedLabelBox`'s for the same input, and the operand offsets equal
  `state-link-note-merge.ts#mergedOperandOffsets`.
- Given a `HALF_NOT_PRINTED` note, then `divideLabelWidthByTwo` is set (direct test).

Observability: N/A. Rollback: Reversible.
