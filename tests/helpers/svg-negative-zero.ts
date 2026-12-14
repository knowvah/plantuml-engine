/**
 * The number-token rule (nzn D3, issue #234): the jar never prints `-0`. `StringUtils.formatDecimal` ends in
 * `trimZeros`, whose last test is `if (s.equals("-0")) return "0";` (`StringUtils.java:639-642`), and its int fast
 * path returns `"0"` before it looks at the sign (`:593-594`). None of the 17,663 committed jar SVGs holds one
 * (2026-12-13), so the rule reads no golden and has no allowlist. `compareSvg` compares numbers, where `-0` equals `0`.
 *
 * Scanned: the attributes in which the jar prints a number that can be zero or negative, from an inventory of every
 * attribute in those SVGs, plus `r`, which none of them has. Not scanned:
 * - text content: a label may say `-0`, and Java's `%.2f` prints `-0.00` in a chart label;
 * - `id`, `href`, `title` and `data-*`: user text;
 * - `style`: widths and dash lengths, and it may hold a `url(#…)`;
 * - every other number (`font-size`, `stroke-width`, `stroke-dasharray`, the opacities, `stdDeviation`, `values`): a
 *   size, a share or a count. None is negative in those SVGs or in the port's 19,139 renders.
 *
 * Markup the scanner does not read, because neither side prints it (both populations, 2026-12-13):
 * - a tag with a single-quoted or a valueless attribute. The port's writers always print `name="value"`
 *   (`xml-writer.ts#attribute`, `svg.ts#attrs`);
 * - a number with no separator before its sign: `10-0` in a path is 10, then -0. Every printer puts a comma or a space
 *   between two numbers.
 */
// Code review: this check assumes the jar prints no -0 in a scanned attribute (none in 17,663 SVGs at b066ee08), so it
// has no allowlist. Revisit if a pin bump's jar prints one.

const NUMERIC_ATTRIBUTES = [
  ...['x', 'y', 'x1', 'y1', 'x2', 'y2', 'cx', 'cy', 'r', 'rx', 'ry', 'dx', 'dy', 'width', 'height'],
  ...['points', 'd', 'viewBox', 'transform', 'textLength', 'offset'],
];
/** One whole start tag and its name, so that neither text content nor a comment's words can pass for an attribute. */
const START_TAG = /<([A-Za-z][\w:.-]*)(?:\s+[\w:.-]+="[^"]*")+\s*\/?>/g;
/** The leading boundary keeps `stroke-width` and `data-x` out of `width` and `x`. */
const NUMERIC_ATTRIBUTE = new RegExp(`(?<![\\w:.-])(${NUMERIC_ATTRIBUTES.join('|')})="([^"]*)"`, 'g');
/** `-0`, alone or with a zero fraction, and not part of a longer number, as in `-0.5`. */
const NEGATIVE_ZERO = /(?<![\d.])-0(?:\.0*)?(?![\d.])/g;

/** What to do when {@link negativeZeros} finds one. */
export const NEGATIVE_ZERO_FIX =
  'Each fixture listed (tree:directory) prints -0 in element/@attribute; the jar never does (StringUtils.java:639-642). ' +
  'Likely cause: a printer that does not go through svg-format.ts#formatDecimal. Find it and call formatDecimal.';

/** Every `element/@attribute=token` in `svg` whose number token is a negative zero, in document order. */
export function negativeZeros(svg: string): string[] {
  const out: string[] = [];
  // Each regex has exactly the groups read here, so every index is defined when the match is.
  for (const [tag, element = ''] of svg.matchAll(START_TAG))
    for (const [, attr = '', value = ''] of tag.matchAll(NUMERIC_ATTRIBUTE))
      for (const [token] of value.matchAll(NEGATIVE_ZERO)) out.push(`${element}/@${attr}=${token}`);
  return out;
}

/** The gate's failure rows, `<fixture key>: <element/@attribute=token …>`, for every measured fixture that has a token. */
export function negativeZeroRows(
  measured: Iterable<readonly [string, { readonly negativeZeros: readonly string[] }]>,
): string[] {
  return [...measured]
    .filter(([, now]) => now.negativeZeros.length > 0)
    .map(([key, now]) => `${key}: ${now.negativeZeros.join(' ')}`);
}
