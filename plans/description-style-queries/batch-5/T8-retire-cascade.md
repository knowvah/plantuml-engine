# T8: retire the description cascade, pin it with a fitness test

**Read first:** `src/core/style-cascade-description.ts` and every importer (`grep -rn style-cascade-description src`),
`src/core/skinparam-arrow-stereo.ts` (the skinparam half of `descriptionArrowTagCascade`, which stays: it is a
skinparam writer, D1), `tests/architecture/state-style-queries.test.ts` (the shape to copy).

**Do:**
1. Delete the file and its call; the two fields stay declared, JSDoc untouched (D4). Snapshot first: 0 differences
   in all modes, or stop and find the reader T7 missed.
2. `tests/architecture/description-style-queries.test.ts`: the file is gone; no import of it; no read of
   `descriptionCascadeArrowColor` under `src/`; an allowlist of the description modules still calling
   `theme-element-resolve.ts`/`usymbol-resolve.ts` style helpers or `elements[...]` buckets (the caller tier, the
   entity-less fallback, the note files D1 leaves to #304) that may only shrink; a self-check that the detector finds a
   planted read.
3. Measure: snapshot 0 vs the T7 capture; the README gates; `cmp` the d.ts.

## Acceptance
- Given the T8 tree, then `src/core/style-cascade-description.ts` does not exist and the fitness test passes.
- Given the snapshot against the T7 capture, then all five modes print 0.
- Given `npm run build`, then `dist/*.d.ts` is byte-identical to `/tmp/dsq-base-dts/`.

Observability: N/A. Rollback: Reversible.
