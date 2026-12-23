# T4: delete the geometry scaler

**Context (D2).** After T3 nothing calls `scaleClassGeometry` or `resolveClassScaleFactor`. #344 asks that it has no
caller left. The dead code goes too.

**Writes:** delete `src/diagrams/class/class-layout-scale-resolve.ts`, `class-scale-geo-row.ts`,
`class-scale-geo-body.ts`, `class-scale-geo-note.ts`, and `tests/unit/class/class-layout-scale-resolve.test.ts`,
`class-scale-geo{,-row,-body,-note}.test.ts`. Modify `src/diagrams/class/class-scale-geo.ts` and
`src/diagrams/class/class-geo-geometry-types.ts`, `docs/catalog.md` (generated),
`tests/architecture/cuca-fork-pin.json` (generated).

**Read:** the importers of each file: `ast-grep` or Serena's `find_referencing_symbols`, not a text search alone.

## Steps

1. Grep each export for a caller. `scaleDashArrayString` still has three (`renderer-assoc-lollipop.ts`,
   `renderer-classifier-dash.ts`, `renderer-classifier-badge-tag.ts`): move it into `class-scale-geo.ts` until T6 and T7.
2. Delete the files. Keep only `ScaledTheme`, `scaleClassTheme` and that function. Delete `ClassGeometry.scaleK`;
   `renderer.ts` then builds its theme with a factor of 1.
3. A deleted test may hold the only record of a mechanism, such as the `row.fontSize` fallback. Check each case: when it
   guards a drawn result, keep it as an assertion on the assembled SVG.

## Acceptance
- Given the tree, then no file names `scaleClassGeometry` or `resolveClassScaleFactor`.
- Given the snapshot against T3's capture, then 0 inputs changed.
- Given the fork pin, then entries are only lost.

Observability: N/A. Rollback: Reversible.
