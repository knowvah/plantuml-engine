# T9: the fitness test

**Context.** The rule "scale once, at export" is an architecture rule, so a test holds it.

**Writes:** `tests/architecture/class-export-scale.test.ts` (new), `planning/next-missions.md` (line 885, the `scaleK`
remnants of class).

**Read:** one existing file under `tests/architecture/` for the shape and the source walk.

## Steps

1. No file under `src/diagrams/class/` names `scaleK`, or imports `resolveScaleFactor` or `scaleActivityBody`. Read
   `src/core/scale-command.ts` for the exports a diagram may use: parsing a `ScaleSpec` and `isExportScaled` stay legal.
2. No file under `src/diagrams/class/` calls `.affine(` with a scale. If a legal use exists, name it in the test with its
   Java line.
3. Prove it red: put one violation in, see it fail, take it out. Journal that.

## Acceptance
- Given the tree, then the test passes. Given a class file that calls `resolveScaleFactor`, then it fails and names the
  file.
- Given the vega ratchet, then `puml/theme_same_as_legacy#svg` is in neither JSON file.

Observability: N/A. Rollback: Reversible.
