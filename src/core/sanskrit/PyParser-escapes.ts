/**
 * The escape sequences of a non-raw string literal body: the part of `PyParser`'s string reading that
 * `PyParser-strings.ts` hands each literal text to (D1; split from it for the 500-line file limit).
 *
 * @see sanskrit/PyParser.java:1401-1493 at b066ee08c
 */
import { MAX_CODE_POINT } from './int-bounds.js';
import { javaDigit } from './PyLexer-chars.js';
import { PyStr } from './PyStr.js';
import { PySyntaxError } from './PySyntaxError.js';
import type { Token } from './Token.js';

/**
 * The longest octal escape is `\ooo`.
 *
 * @see sanskrit/PyParser.java:1401-1477 at b066ee08c
 */
const MAX_OCTAL_DIGITS = 3;
/** The hex digits of `\xhh`, `\uxxxx` and `\Uxxxxxxxx` (PyParser.java:1452-1458). */
const HEX2_DIGITS = 2;
const HEX4_DIGITS = 4;
const HEX8_DIGITS = 8;
/** The code of `'0'`: an octal digit's value is its code minus this (Java `e - '0'`, PyParser.java:1463-1466). */
const DIGIT_ZERO = 0x30;

/**
 * The escapes that stand for one fixed text (the plain arms of the `switch` of `unescape`).
 *
 * @see sanskrit/PyParser.java:1401-1477 at b066ee08c
 */
const SIMPLE_ESCAPES: ReadonlyMap<string, string> = new Map([
  ['\n', ''],
  ['\\', '\\'],
  ["'", "'"],
  ['"', '"'],
  ['a', '\x07'],
  ['b', '\b'],
  ['f', '\f'],
  ['n', '\n'],
  ['r', '\r'],
  ['t', '\t'],
  ['v', '\x0b'],
]);

/**
 * Decodes the escape sequences of a non-raw string literal body.
 *
 * @see sanskrit/PyParser.java:1401-1477 at b066ee08c
 */
export function unescape(s: string, t: Token): string {
  if (!s.includes('\\')) return s;
  const sb: string[] = [];
  const n = s.length;
  let i = 0;
  while (i < n) {
    const c = s.charAt(i++);
    if (c !== '\\') {
      sb.push(c);
      continue;
    }
    if (i >= n) {
      sb.push('\\');
      break;
    }
    const e = s.charAt(i++);
    i = unescape_escape(s, i, e, sb, t);
  }
  return sb.join('');
}

/**
 * The `switch (e)` of `unescape`: appends the escape `e` and returns the next index.
 *
 * @see sanskrit/PyParser.java:1401-1477 at b066ee08c
 */
function unescape_escape(s: string, i: number, e: string, sb: string[], t: Token): number {
  const simple = SIMPLE_ESCAPES.get(e);
  if (simple !== undefined) {
    sb.push(simple);
    return i;
  }
  switch (e) {
    case 'x':
      return hexEscape(s, i, HEX2_DIGITS, sb, t);
    case 'u':
      return hexEscape(s, i, HEX4_DIGITS, sb, t);
    case 'U':
      return hexEscape(s, i, HEX8_DIGITS, sb, t);
    case 'N':
      throw new PySyntaxError('\\N{...} escapes are not supported', t.line, t.col);
    default:
      return unescape_octal(s, i, e, sb);
  }
}

/**
 * The default arm: an octal escape of up to three digits, or a backslash kept as it is.
 *
 * @see sanskrit/PyParser.java:1401-1477 at b066ee08c
 */
function unescape_octal(s: string, i: number, e: string, sb: string[]): number {
  if (!(e >= '0' && e <= '7')) {
    sb.push('\\', e);
    return i;
  }
  const n = s.length;
  let v = e.charCodeAt(0) - DIGIT_ZERO;
  let count = 1;
  while (count < MAX_OCTAL_DIGITS && i < n && s.charAt(i) >= '0' && s.charAt(i) <= '7') {
    v = v * 8 + (s.charCodeAt(i++) - DIGIT_ZERO);
    count++;
  }
  PyStr.appendCp(sb, v);
  return i;
}

/**
 * @see sanskrit/PyParser.java:1479-1493 at b066ee08c
 */
function hexEscape(s: string, i: number, digits: number, sb: string[], t: Token): number {
  if (i + digits > s.length) throw new PySyntaxError('truncated escape sequence', t.line, t.col);
  let v = 0;
  for (let k = 0; k < digits; k++) {
    const d = javaDigit(s.charAt(i + k), 16);
    if (d < 0) throw new PySyntaxError('invalid escape sequence', t.line, t.col);
    v = v * 16 + d;
  }
  // Java's `if (v > 0x10FFFF || v < 0)` (PyParser.java:1489): its `v < 0` catches the `int` wrap of 8 digits; a JS
  // number does not wrap (8 hex digits stay below 2^32), so `> MAX_CODE_POINT` alone covers both
  if (v > MAX_CODE_POINT) throw new PySyntaxError('escape sequence out of range', t.line, t.col);
  PyStr.appendCp(sb, v);
  return i + digits;
}
