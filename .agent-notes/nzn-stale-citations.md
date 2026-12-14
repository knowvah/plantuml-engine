# nzn: stale citations outside the mission's files

Found by the review of `plans/negative-zero-numbers/` on 2026-12-13. Comments only, left for a cleanup change.

## Observation: `SvgGraphics.java:468-475` no longer holds `format`
- **Context**: Correcting the same citation in `src/core/svg-format.ts`.
- **Finding**: At the pin `b066ee08`, `SvgGraphics#format` is `:482-484`, one call to `StringUtils.formatDecimal`
  (`StringUtils.java:517-558`). `git grep -ln "SvgGraphics.java:468" -- src tests` still lists 28 files.
- **Impact**: A reader who opens the Java there finds gradient code. The claim those comments make, that the jar formats
  once after the scale, is still true.
- **Confidence**: High

## Observation: `svg-seed.ts` cites a deleted module
- **Context**: `svg-format.ts`'s header had the same stale reference.
- **Finding**: `src/core/klimt/drawing/svg/svg-seed.ts:44-49` points at `core/number-format.ts` "own doc comment". That file
  does not exist; its rounding is `svg-format.ts#javaFixedN`.
- **Impact**: The reference leads nowhere.
- **Confidence**: High
