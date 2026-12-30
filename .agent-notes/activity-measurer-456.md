# Activity layout and the precision of text widths (#456)

## Observation: upstream's exact comparisons rest on `float` text bounds
- **Context**: Three activity diagrams drew an error page with the default measurer, `snake-merge: not a horizontal
  or vertical line`, and drew under `DeterministicMeasurer`.
- **Finding**: `FontMetrics.getStringBounds` (`FileFormat.java:300-301`) returns a `Rectangle2D.Float`; a probe on
  openjdk gave widths and heights that are all exact floats. Sums and halves of 24-bit values are exact in a `double`,
  so `(left - l1) + l1` is `left` in the jar. `FormulaMeasurer`, `JarMeasurer` and a canvas return full doubles, and
  there it can miss `left` by the last bit. `Direction.fromVector` (`utils/Direction.java:112-128`) then throws.
- **Impact**: `layoutActivity` rounds the bounds of any measurer (`src/core/measurer-float.ts`). The same rounding
  removed doubled and zero-length arrow lines from 8 goldens that drew without an error. The grouping of sums in the
  walkers is not the cause. Other diagram types still lay out with unrounded widths; none is known to fail.
- **Confidence**: High

## Observation: the ratchets cannot see a precision defect
- **Context**: Why no test caught the above.
- **Finding**: `DeterministicMeasurer` rounds its widths to `float` itself (`measurer-deterministic.ts`), so every
  oracle test runs in the precision that hides it.
- **Impact**: A defect that depends on the measurer needs a test with the default one, as in
  `tests/unit/activity/activity-default-measurer.test.ts`.
- **Confidence**: High
