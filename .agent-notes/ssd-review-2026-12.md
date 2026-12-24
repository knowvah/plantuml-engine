> **Superseded (2026-12-23, #350):** `activity-legacy-skin-param.ts` is gone. Core's `SkinParam#getBackgroundColor` reads `skinParamHtmlColor`, so the difference named here is closed.

## Observation: activity-legacy getBackgroundColor still reads getColorOrNull
- **Context**: Fixing the state-svek-driver review: `StateSkinParam#getBackgroundColor` now reads
  `skinParamHtmlColor(this, COLOR_PARAM_BACKGROUND)` (`rose-html-color.ts`), mirroring `SkinParam.java:333-341, 390-415`.
- **Finding**: The near-copy at `src/diagrams/activity-legacy/activity-legacy-skin-param.ts:279` still calls
  `HColorSet.instance().getColorOrNull(value)`. Upstream's `getHtmlColor` turns `transparent`/`none` into transparent
  and an unresolvable value into white (`SkinParam.java:403-415`); `getColorOrNull` yields `null` for both, so the
  copy falls through to the document style instead.
- **Impact**: `skinparam backgroundColor transparent` (or a typo) on a legacy activity diagram can diverge from the
  jar. Fix it with the same `skinParamHtmlColor` call, plus a test that puts a `<style>` after the skinparam (a
  legacy skinparam is otherwise converted into the style and masks the difference).
- **Confidence**: High (code read); output divergence not measured against the jar.

## Observation: runInkWalk reports an empty walk as the origin box
- **Context**: Writing direct tests for `state-svek-lines.ts#flatLinesOf`.
- **Finding**: `LimitFinder#getMinMax` returns `MinMax.getEmpty(true)`, the `(0,0,0,0)` box, when nothing was drawn
  (`LimitFinder.java:245-247`), so `runInkWalk` cannot tell "drew nothing" from "drew at the origin". `flatLinesOf`'s
  `undefined` branch was unreachable. It now calls `runInkWalkDrawn` (`ink-walk.ts`), which answers `undefined`.
- **Impact**: Any walk measured apart from the one upstream folds it into (a port-only split) must use
  `runInkWalkDrawn`, or the origin leaks into the union. A state diagram with no links and a composite with no inner
  links rendered identically to the jar both before and after the change.
- **Confidence**: High
