# T1: an unset sprite `<text>` fill draws black

## Context

Upstream `d65e76ebf` ("SvgNanoParser: a text without fill is black, not a NullPointerException") changed
`SvgNanoParser.java:310`, in `drawText` (java:289-322), to:

```java
// No fill on the text, on its groups or in its style: the default of SVG is
// black. (This parser does not apply <style> rules, so a sprite which colors
// its text only through CSS ends here.)
final HColor color = fontColor == null ? HColors.BLACK : HColorSet.instance().getColorOrWhite(fontColor);
```

`fontColor` is `getFillString(s, stackG)` (java:301; java:340-355 walks the text, its `style=`, then each `<g>` on the
stack). `HColors.BLACK` is `set.getColorOrWhite("#000000")` (`HColors.java:86`). The port's `drawText`
(`src/core/klimt/sprite/svg-nanoparser-shapes.ts:252-278`) sends `fontColor` straight to the local
`getColorOrWhite` (lines 82-85), whose `undefined` branch returns `WHITE`.

Decisions: [D1](../decisions.md#d1-an-unset-text-fill-resolves-to-a-local-black-constant-not-through-getcolororwhite),
[D2](../decisions.md#d2-the-rows-are-held-in-a-new-all-zero-authored-gate).

## Read-set

- `~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svg/parser/SvgNanoParser.java:289-355`
- `src/core/klimt/sprite/svg-nanoparser-shapes.ts:25-36,72-85,252-278`
- `tests/unit/core/klimt/sprite/SvgNanoParser.test.ts:393-470` (the `drawText` describe; the
  "falls back to white when no fill= is present anywhere" test asserts the old behaviour)
- `tests/helpers/authored-rows.ts` (whole file, 55 lines)
- `tests/oracle/svg-conformance/description-svek-driver.authored.test.ts` (a `describeAuthoredRows` caller to mirror)
- `plans/svg-sprite-text-fill/measurements/fixtures/` (the six rows and their planning jar SVGs; removed in review,
  2026-12-15, as byte-identical to `tests/fixtures/svg-sprite-text-fill/`)

## Steps (TDD)

1. **Red, unit.** In the `drawText` describe, change the white-fallback test to expect `fc.color` `'#000000'` (or the
   exact string `toSvgHex` gives for black — read it, don't assume) and rename it after upstream's comment ("no fill on
   the text, its groups or its style: black"). Add: a `fill="notacolor"` text gives the white fallback
   (`getColorOrWhite`'s unparsable branch), and a `<g fill="#0000FF">` ancestor gives blue. Run the file; the black test
   fails.
2. **Red, gate.** Copy `plans/svg-sprite-text-fill/measurements/fixtures/*` to `tests/fixtures/svg-sprite-text-fill/`.
   Re-render the six oracles there with `scripts/oracle-render.sh <abs tests/fixtures/svg-sprite-text-fill> <the six
   .puml>` and confirm each matches the planning copy byte for byte (journal it; if one differs, the new render wins
   and the difference is journaled). Delete any `svek-N.dot` it leaves. Write
   `tests/oracle/svg-conformance/svg-sprite-text-fill.authored.test.ts`: a header comment in the form of its neighbours
   (issue #239, `SvgNanoParser.java:310`, `d65e76ebf`, what each row covers), then `describeAuthoredRows` with the six
   rows. Run it: `unset` and `css-only-nano` fail, the other four and rows-on-disk pass. If a passing row fails on
   comments (`describeAuthoredRows` also compares the SVG comments), read `svg-comments.ts` and fix the cause; do not
   drop the row.
3. **Green.** In `drawText`: `const color = toSvgHex(fontColor === undefined ? BLACK : getColorOrWhite(fontColor));`
   with `const BLACK: ResolvedColor = { r: 0, g: 0, b: 0, a: 255 };` beside `WHITE`, its JSDoc citing `HColors.java:86`
   and `SvgNanoParser.java:310`. Carry upstream's comment above the line. Update the local `getColorOrWhite` JSDoc
   (lines 72-81) so it no longer implies `drawText` gets white for an absent fill.
4. Run the unit file and the gate: all green, gate count 7 (9 after the journal row 3 push-forward rows). Then the README gates.
5. Commit: `fix(sprite): draw an unfilled svg sprite text black, as the jar does`, body why (upstream `d65e76ebf`;
   SVG's default fill is black; the Nano parser ignores `<style>`, so a CSS-coloured text lands here), footer
   `Refs: #239`, the harness `Co-Authored-By` trailer.

## Interface contracts

None consumed or produced by another task. `drawText`'s signature does not change; `BLACK` is module-private (no new
export, so no `npm run catalog`).

## Acceptance criteria

- Given the issue's repro (`unset`), when rendered with `renderSync` + `DeterministicMeasurer`, then 0 diffs against
  the jar and the sprite text carries `fill="#000"`.
- Given `css-only-nano` (upstream `svg2GroupsWithStyle.puml` without the sax pragma), when rendered, then 0 diffs and
  both texts are `#000`.
- Given `set`, `invalid`, `group`, `style`, when rendered, then each stays at 0 diffs (`#F00`, `#FFF`, `#00F`, `#0F0`).
- Given the gate file, when run, then 7 tests collect and pass, and rows-on-disk equals the six `.puml` files (9 and eight after journal row 3,
  amended 2026-12-15).
- Given the unit file, when run, then the absent-fill test asserts black and the invalid-fill test asserts white.

## Quality bar

The four gates plus `format:check`; 90/90/90 coverage holds (the new ternary's both arms are covered by the unit
tests). No `dist/*.d.ts` change (compare with `/tmp/stf-base-dts/`).

Observability: N/A — no new observable operations. Rollback: Reversible (revert the commit).
