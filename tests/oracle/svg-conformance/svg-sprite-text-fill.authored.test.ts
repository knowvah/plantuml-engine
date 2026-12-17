/**
 * Authored svg-sprite-text-fill gate (stf, issue #239): the fill of a `<text>` in an SVG sprite drawn by the Nano
 * parser. Upstream `d65e76ebf` made `SvgNanoParser.java:310` draw a text with no fill on itself, its `<g>` ancestors or
 * its `style=` in `HColors.BLACK`, the default of SVG; any fill found still goes through
 * `HColorSet#getColorOrWhite` (`getFillString`, `SvgNanoParser.java:340-355`).
 *
 * Rows are the `.puml` files under `tests/fixtures/svg-sprite-text-fill/`, each with its jar `.svg` beside it
 * (`scripts/oracle-render.sh`). A ZERO row has 0 `compareSvg` diffs and the jar's comments (`svg-comments.ts`).
 */
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { describeAuthoredRows } from '../../helpers/authored-rows.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures/svg-sprite-text-fill');

/** Rows with 0 diffs and the jar's comments, all 2026-12-15. */
const ZERO: readonly string[] = [
  // The issue's repro: no fill anywhere, so `fontColor == null` draws `HColors.BLACK` (`SvgNanoParser.java:310`).
  'unset',
  // A `fill=` on the text itself (`DATA_FILL`, `SvgNanoParser.java:341`).
  'set',
  // An unparsable `fill=`: `HColorSet#getColorOrWhite` falls back to white.
  'invalid',
  // A `<g fill=...>` around the text: the `stackG` walk (`SvgNanoParser.java:348-352`).
  'group',
  // The filled `<g>` two levels up: the unfilled inner `<g>` returns null and the walk goes on (java:349-352).
  'group-nested',
  // `fill="none"` is a fill found, so it goes to `getColorOrWhite`, which does not parse it: white.
  'fill-none',
  // `style="fill:..."` on the text (`STYLE_FILL`, `SvgNanoParser.java:343-345`).
  'style',
  // Upstream's `svg-sprites/svg2GroupsWithStyle.puml` without its `!pragma svgparser sax`: the Nano parser ignores
  // `<style>`, so both texts have no fill and draw black, the case `d65e76ebf` names.
  'css-only-nano',
];

describeAuthoredRows({ title: 'svg-sprite-text-fill authored rows', fixtures: FIXTURES, rows: ZERO });
