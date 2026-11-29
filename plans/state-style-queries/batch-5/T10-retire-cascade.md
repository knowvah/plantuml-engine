# T10: delete the state cascade writers; fitness test

**Writes:** `src/core/style-cascade-state.ts` (delete), the state parts of `src/core/style-map-theme.ts`,
`style-cascade-class-snames.ts` (`STATE_*` constants with no reader left), the state rows of the element-scope
signature table, the `state*ByStereo` skinparam writers in `src/core/skinparam*.ts`, `state-bucket-colors.ts`,
`state-render-colors.ts`, `state-geo-types.ts` (colour fields no reader needs), `tests/architecture/state-style-queries.test.ts`.

## Steps

1. `grep -rn` every writer and reader of each state field and bucket. Delete the writer only when no reader in any
   engine remains, except D4's caller tier (which reads only what the caller set).
2. The JSDoc of the `state*` fields in `src/core/theme*.ts` stays untouched (d.ts). Comments elsewhere that name a
   deleted writer are re-pointed.
3. Fitness test, in the shape of `tests/architecture/style-engine.test.ts`: no file imports
   `style-cascade-state`; no `src/diagrams/state` file reads a `STATE_*_BUCKET` other than the two note buckets
   (D1), or a `state*` graph field outside the D4 caller-tier module.
4. Rewrite the unit tests that asserted the deleted writers, against the query, and journal each.

## Acceptance

- Given the T10 tree, then `src/core/style-cascade-state.ts` does not exist and the fitness test passes.
- Given `npm run build`, then `dist/*.d.ts` is `cmp`-equal to `/tmp/ssq-base-dts/`.
- Given the snapshot, then all five modes show 0 differences against the T9 commit's capture (journal the compare;
  recapture to a separate `/tmp/ssq-svg-t9` before T10 starts).

Observability: N/A. Rollback: Reversible.
