/**
 * The lexical layer of the xdot writer (ADR-004, #418): numbers, counted strings and DOT strings.
 *
 * There are two layers of escaping, and they do not mix. A drawing attribute's value is xdot text, where a
 * string is counted in bytes and a backslash is doubled ({@link xdotCounted}). That value, like every name and
 * every other value, is then one DOT string, where only a quote is escaped ({@link dotString}).
 *
 * Upstream PlantUML has no such output; the formats are graphviz's.
 * @see https://graphviz.org/docs/outputs/canon/#xdot
 * @see https://graphviz.org/doc/info/lang.html
 */

/** A value the writer cannot put in the text: a number that is not finite, or a string DOT cannot hold. */
export class XdotValueError extends Error {
  override readonly name = 'XdotValueError';
}

/**
 * Decimals of a coordinate in points. It is the precision our SVG prints at (`DEFAULT_SVG_DECIMALS`,
 * `svg-format.ts:16`), so both outputs place a point on the same thousandth.
 */
const POINT_DECIMALS = 3;

/** Decimals of a size in inches: 0.00001 in is 0.00072 pt, finer than {@link POINT_DECIMALS}. */
const INCH_DECIMALS = 5;

/** graphviz's `POINTS_PER_INCH`. @see ~/git/graphviz/lib/common/geom.h:58 */
const POINTS_PER_INCH = 72;

/** Returns `value`, or throws if it is not a finite number. */
export function finite(value: number): number {
  if (!Number.isFinite(value)) throw new XdotValueError(`${value} is not a finite number`);
  return value;
}

function fixed(value: number, decimals: number): string {
  const text = finite(value)
    .toFixed(decimals)
    .replace(/\.?0+$/, '');
  return text === '-0' || text === '' ? '0' : text;
}

/** A number of points: at most three decimals, no trailing zeros, never `-0`. */
export function xdotNumber(value: number): string {
  return fixed(value, POINT_DECIMALS);
}

/** A size given in points, written in inches, as graphviz writes a node's `width` and `height`. */
export function xdotInches(points: number): string {
  return fixed(finite(points) / POINTS_PER_INCH, INCH_DECIMALS);
}

const UTF8 = new TextEncoder();

/** The length of `text` in UTF-8 bytes, which is how xdot counts a string. */
export function utf8Length(text: string): number {
  return UTF8.encode(text).length;
}

/**
 * `n -text`: the text's length in UTF-8 bytes, then the text. graphviz writes it as `"%s%zu -%s "`
 * (`~/git/graphviz/plugin/core/gvrender_core_dot.c:83-86`). A backslash is written twice and counted once,
 * which is how graphviz's own reader counts (`~/git/graphviz/lib/xdot/xdot.c:125-141`).
 */
export function xdotCounted(text: string): string {
  return `${utf8Length(text)} -${text.replace(/\\/g, '\\\\')}`;
}

/**
 * Text as Graphviz's `escString`, the type of `label`, `tooltip` and `URL`. There a backslash starts an escape:
 * `\n`, `\l` and `\r` end a line, `\N` and its like stand for a name, and `\\` is one backslash
 * (`~/git/graphviz/lib/common/labels.c:78-89`, `:276-282`). So a backslash is written twice and a line break as
 * `\n`. A text in this form never {@link losesBackslash}, so DOT can hold any text.
 */
export function escString(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n');
}

/**
 * True if DOT would not read `text` back from a quoted string. Its scanner takes backslashes in pairs, then
 * reads `\"` as a quote and drops a backslash before a line feed
 * (`~/git/graphviz/lib/cgraph/scan.l:137-142`). So a run of an odd number of backslashes cannot stand before
 * a quote, a line feed or the end.
 */
function losesBackslash(text: string): boolean {
  let run = 0;
  for (const character of text) {
    if (character === '\\') {
      run++;
      continue;
    }
    if ((character === '"' || character === '\n') && run % 2 === 1) return true;
    run = 0;
  }
  // The end of the text closes a run too.
  return run % 2 === 1;
}

/**
 * `text` as a quoted DOT string that dot-engine's `parse` reads back as the same text.
 *
 * Interim: dot-engine has graphviz's own canonicalizer (`agstrcanon`) but does not export it
 * (`docs/graphviz-issues/44-agstrcanon-not-exported.md`). When it does, call it here and keep the check:
 * graphviz's writer has none, and writes a string that ends in a backslash as text it cannot read again.
 *
 * @throws {XdotValueError} if DOT cannot hold the text
 */
export function dotString(text: string): string {
  if (losesBackslash(text)) {
    throw new XdotValueError(
      `${JSON.stringify(text)} cannot be written as a DOT string: ` +
        'double the backslash that stands before a quote, a line feed or the end',
    );
  }
  // Only the quote is escaped, as in graphviz's writer (`~/git/graphviz/lib/cgraph/write.c:136-137`): the
  // scanner keeps both backslashes of a pair (`scan.l:139`), so doubling one here would change the text.
  return `"${text.replace(/"/g, '\\"')}"`;
}

/** DOT's keywords, which are not names unless quoted. @see ~/git/graphviz/lib/cgraph/scan.l:126-131 */
const DOT_KEYWORDS: ReadonlySet<string> = new Set(['node', 'edge', 'graph', 'digraph', 'subgraph', 'strict']);

const BARE_NAME = /^[A-Za-z_][A-Za-z_0-9]*$/;

/** An attribute's name: bare if it is an identifier and not a keyword, as `dot` writes `pos` and `_draw_`. */
export function dotKey(key: string): string {
  return BARE_NAME.test(key) && !DOT_KEYWORDS.has(key.toLowerCase()) ? key : dotString(key);
}

/**
 * The points of `x0, y0, x1, y1, ...` as written numbers, with y flipped on the page height.
 * @throws {XdotValueError} if the list has an odd length or a value is not finite
 */
export function flippedPoints(points: readonly number[], pageHeight: number): (readonly [string, string])[] {
  if (points.length % 2 !== 0) {
    throw new XdotValueError(`a point list has an odd number of values: ${points.length}`);
  }
  const pairs: (readonly [string, string])[] = [];
  for (let index = 0; index < points.length; index += 2) {
    pairs.push([xdotNumber(points[index]!), flippedY(points[index + 1]!, pageHeight)]);
  }
  return pairs;
}

/** `y` of the SVG frame as a written y of graphviz's frame, which points up. */
export function flippedY(y: number, pageHeight: number): string {
  return xdotNumber(pageHeight - finite(y));
}
