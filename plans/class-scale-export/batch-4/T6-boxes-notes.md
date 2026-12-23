# T6: boxes, bodies and notes without a factor

**Context (D2).** These files multiply literals by `theme.scaleK`, which is 1 since T3.

**Writes:** in `src/diagrams/class/`: `renderer-note.ts`, `renderer-note-{lines,stroke,background,dispatch}.ts`,
`renderer-classifier-{box,badge-tag,colors,dash,header-icon,map-dividers,rows}.ts`, `renderer-body-enhanced.ts`,
`renderer-bullet-atom.ts`, `class-badge.ts`; their tests under `tests/unit/class/`.

**Read:** the snapshot of the batch start.

**Rule for each file.** Read it whole. Replace `ScaledTheme` with `Theme`, drop the `k` parameter and `theme.scaleK`
factors, and drop an un-scale and re-scale pair together. A doc comment that explains the factor goes with it; one that
explains a Java mechanism stays.

`renderer-note.ts` is at 515 lines, over the hook's cap. Removing the factor should bring it under; if it does not, move
one function to a sibling. Tests that pass a factor other than 1 lose that case only when the authored gate draws the
same shape scaled. If no row does, add one.

## Acceptance
- Given these files, then none names `scaleK`, `ScaledTheme` or `scaleDashArrayString`.
- Given the snapshot against the batch start, then 0 inputs changed.
- Given the authored gate, then every row is still at 0.

Observability: N/A. Rollback: Reversible.
