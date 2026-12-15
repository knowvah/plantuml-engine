## Observation: two stale comments in `src/core/klimt/sprite/ColorResolver.ts`
- **Context**: svg-sprite-text-fill (stf, #239), T2 grep for stale "unfilled sprite text is white" claims.
- **Finding**: (1) The file header says the port has no `HColor`/`HColorSimple` hierarchy ("none exist"); `src/core/klimt/color/HColors.ts` and `HColorSimple.ts` exist now. (2) Its `getColorOrWhite` JSDoc cites `HColorSet#getColorOrWhite (java:60-64)`; at pin `1b659af4e` the method is `HColorSet.java:58-62`.
- **Impact**: Comment-only; a later cleanup can correct both. Neither affects rendering.
- **Confidence**: High

## Observation: upstream `HColorSet#getColorOrWhite(null)` throws, it does not return white
- **Context**: stf T1, rewording the local `getColorOrWhite` in `svg-nanoparser-shapes.ts`.
- **Finding**: `HColorSet.java:78-79` `parseColor(String s)` begins `if (s.startsWith("#"))`, so a null code is a NullPointerException; that is the NPE upstream `d65e76ebf` names. A port helper that maps `undefined` to white models a value upstream never returns.
- **Impact**: When an `undefined` arm of a ported `getColorOrWhite` is reachable, check what the jar does at that call site (it may catch the NPE, or guard the null as `SvgNanoParser.java:310` now does) rather than assuming white.
- **Status (2026-12-15, stf review)**: the `undefined` arm of `svg-nanoparser-shapes.ts#getColorOrWhite` was removed (parameter typed `string`); neither port copy (`ColorResolver.ts:80`, `svg-nanoparser-shapes.ts:90`) accepts `undefined` now. The impact line stands for any new port of the method.
- **Confidence**: High
