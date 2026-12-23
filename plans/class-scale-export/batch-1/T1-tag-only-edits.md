# T1: the string passes edit tags only

**Context (D5).** `shiftFragmentBody`, `formatScaledFragmentBody` and `scaleActivityBody` find attributes with a regex
over the whole body. Text content such as `x="10"` matches too, so a title or member is rewritten. Upstream has no such
pass: it formats numbers as it draws (`klimt/drawing/svg/SvgGraphics.java:540-541`), so text is never touched.

**Writes:** `src/core/annotations/coord-shift.ts`, `src/core/TextBlockExporter.ts`,
`tests/unit/core/annotations/` or `tests/unit/core/TextBlockExporter.test.ts` for the new cases,
`tests/fixtures/class-scale-export/engines/`, `tests/oracle/svg-conformance/class-scale-export.authored.test.ts` (new).

**Read:** the `coord-shift.ts` and `TextBlockExporter.ts` hunks of `measurements/spike.patch`;
`src/core/assemble-svg-splice.ts` and the `mapOutsideInlineDefs` callers; `tests/helpers/authored-rows.ts`.

## Steps

1. Start the authored gate with `describeAuthoredRows`. Rows: `state-text` (`st-text`), `sequence-text` (`seq-text`),
   `description-text` (`desc-text`). Copy the sources from `probes/engines/` and render their oracles.
2. Write the one helper that applies an edit inside tags. An attribute value may hold `>`, never a raw `"`. Text may hold
   a raw `"` and never a raw `<`. The scan must be linear (D5): add a test over a long unclosed tag.
3. Use it in the three passes.

**Interface output (T3):** `inTags(markup: string, edit: (tag: string) => string): string`.

## Acceptance
- Given `scale 2` and the title `x="3"`, when state, sequence or description renders, then the title reads `x="3"` and
  the row has 0 diffs.
- Given a body with the text `width="7"` and a rect of width 7, when it is scaled by 2, then only the rect changes.
- Given an attribute value that holds `>`, then the attributes after it are still scaled.
- Given the snapshot, then 0 inputs are further from the jar.

Observability: N/A. Rollback: Reversible.
