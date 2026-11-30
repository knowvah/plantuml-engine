# T17: `Stereogroup` and `Colors.applyStyle` in core

**Java:** `stereo/Stereogroup.java` (215: `build(RegexResult)`, `build(String)`, the group split `:76-79`,
`getInnerColors` `:163-213`, the style-applying overload `:150-160`), `stereo/StereotypePattern.java` (its
Stereogroup-related regex), `klimt/color/Colors.java:221-236` (`applyStyle`). The inner list is parsed by wrapping it
in a throwaway selector for the style parser: it must go through the T5 `RawStyleParser`, not a hand split.

**Writes:** `src/core/stereo/Stereogroup.ts` (new), `src/core/stereo/StereotypePattern.ts`, `src/core/abel/Colors.ts`,
`tests/unit/core/stereo/Stereogroup.test.ts`, `tests/unit/core/abel/Colors.test.ts` (or the existing Colors test).

Notes:
- `ValueNull.asColor` returns black (`ValueNull.java:87-89`): that is why the jar strokes `#000` in #245. Keep it.
- `getInnerColors` throws `NoSuchColorException` upstream; check how the port's `Colors` reports an unknown colour and
  mirror the command's handling (error page or not) per caller in T18.
- After the port, `npx vitest run tests/architecture` may list files that cite `Stereogroup` without importing it
  (activity 8, state 3): regenerate the pin (`npx tsx scripts/update-cuca-fork-pin.ts`) for state, and journal; T18
  removes activity's.

## Acceptance
- Given `<<FontColor:red;BackGroundColor:blue;>>`, then `getInnerColors` holds text red and back blue, line unset.
- Given `<<#pink>><<##blue>><<###red>>` (and the label forms upstream accepts), then back/line/text match the Java.
- Given two groups `<<A>> <<B>>`, then `build` keeps both, in order.

Observability: N/A. Rollback: Reversible.
