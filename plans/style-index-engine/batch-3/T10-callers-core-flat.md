# T10: callers in flat `src/core/*.ts`

**Writes:** the `src/core/*.ts` files (not sub-directories) the batch command lists: the theme family (`theme*.ts`,
`build-theme.ts`), `style-map-*.ts`, `style-cascade-*.ts`, `style-element-scope.ts`, `skinparam-*.ts`,
`activity-*-style.ts`, `*-style-facts.ts`, `document-back-color.ts`, `arrow-label-font.ts`, `skin-command.ts`,
`style-command.ts` (about 55 at planning).

Recipe: T9. These files are the per-diagram `Theme` path that steps 2-4 retire (D1); move them onto `StyleQuery` as
they stand, and do not restructure them. Many have no single upstream method (`style-cascade-class-snames.ts`'s
`ARROW_SNAMES` arrays): express their atom lists as `StyleQuery.of3(...)` or the matching `StyleQueries` constant
when it has exactly those atoms, and cite the constant's `StyleQueries.java` line.

## Acceptance
- Given the batch command over `src/core/*.ts`, then it lists no file.
- Given the README gates, then all pass.

Observability: N/A. Rollback: Reversible.
