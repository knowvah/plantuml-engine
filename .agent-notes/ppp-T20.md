## Observation: the legacy colour builtins drop `transparent` and keep the alpha the jar drops
- **Status**: Superseded: `transparent`/`background` input fixed in `152008638` (ported `parseColor`); alpha-0 output prints `transparent` since the exit task (`colorToString`, HColorSimple.java:69-70,126-127; jar probe `%hsl_color(10, 50, 50, 0)` = `transparent`).
- **Context**: T20, porting `PythonColorModule` and checking each `color.*` function against the jar (`tests/unit/core/tim/java-driver/make-runner-expected.mjs`).
- **Finding**: `tim/builtin/color-utils.ts` parses with `parseSimpleColor`, which rejects `transparent` and `background`; upstream's `HColorSet.getColor` accepts them, so the jar answers `%reverse_color("transparent")` = `#FFFFFF` and the port throws "No such color" (`ReverseColor.ts:34`). `reverseRgb` and `reverseHsluv` also kept the alpha of their argument where upstream builds `new XColor(r, g, b)` (`ColorOrder.java:65-68`, `ColorUtils.java:112`): fixed in T20 (opaque result). `colorToString` never prints `transparent` where `HColorSimple.asString` does (`HColorSimple.java:68-70`): `%hsl_color(h, s, l, 0)` differs. The Python module goes through `HColorSet.getColor` and `HColors.simple(..).asString()`, so it matches the jar on all three.
- **Impact**: the legacy `%darken`, `%lighten`, `%is_dark`, `%is_light`, `%reverse_*` and `%hsl_color` still differ from the jar for `transparent`/`background` input and alpha 0 results; not fixed here (outside T20).
- **Confidence**: High (jar-measured)

## Observation: `Interp.callFunction` kwargs order reaches the user through macro errors
- **Context**: journal row 11's open item (`Interp.java:174`).
- **Finding**: the only host caller is `PythonMacros.call` (`PythonMacros.java:173,186`), which passes a `LinkedHashMap` in call order; `PythonRunner` never calls `callFunction`. The order is observable: `f(z=1, y=2)` reports `unexpected keyword argument 'z'`, `f(y=1, z=2)` reports `'y'`. A TS `Map` keeps insertion order, as the `LinkedHashMap`; both rows are pinned in `python-runner.expected.json` from the jar.
- **Impact**: keep an insertion-ordered map at that seam.
- **Confidence**: High
