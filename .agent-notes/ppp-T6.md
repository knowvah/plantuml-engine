## Observation: StringBuilder is string[] in the port
- **Context**: `PyStr.appendCp(StringBuilder, int)` (PyStr.java:173-177) is called by `Methods`, `Fmt`, `Interp` (BUILD_STRING).
- **Finding**: the port takes and returns a `string[]` of chunks (`appendCp(sb, cp)` pushes; the caller `join('')`s), not a string, so the Java in-place `append` contract holds.
- **Impact**: T11b/T14/T16 transcribe `StringBuilder sb` as `const sb: string[] = []` and `sb.toString()` as `sb.join('')`.
- **Confidence**: High

## Observation: a raw lone surrogate before a BMP char is not canonical
- **Context**: `PyStrObjectTest.aLoneSurrogateIsACharacterOfItsOwn` builds `PyStr.of("\ud83dx")`.
- **Finding**: such a string is not in the stored form (two high surrogates), so `cpSize(cpAt(s, 0))` is 2 for the lone `D83D` and a later `toCps` would step over the `x`. Upstream has the same behaviour; the test only reads `charAt(0)`. Ported unchanged.
- **Impact**: input to `PyStr.of` that comes from the host must go through `PyStr.ofCp`/`appendCp` for lone surrogates, never a literal.
- **Confidence**: Medium (read from the source and the test, not a failing case)
