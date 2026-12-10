/**
 * The format-spec half of `Fmt`: `Spec`, its parser and the padding and
 * grouping every presentation shares.
 *
 * A `char` that is `0` in the Java (no value) is the empty string here.
 *
 * @see sanskrit/Fmt.java:328-502 at b066ee08c
 */
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { Types } from './Types.js';

/** The most digits of a width or a precision (Fmt.java:384,403,703,724). */
export const MAX_FIELD_DIGITS = 100000000;
/** The space and `0` fill chars (Fmt.java:331, :375 write them as char literals). */
export const SPACE = 0x20;
export const ZERO_FILL = 0x30;
/** The align chars `<`, `>`, `^` and `=` (Fmt.java:346 writes them as char literals). */
const ALIGN_LEFT = 0x3c;
const ALIGN_RIGHT = 0x3e;
const ALIGN_CENTER = 0x5e;
const ALIGN_SIGN = 0x3d;
/** The digits `0` and `9`. */
export const ASCII_ZERO = 0x30;
const ASCII_NINE = 0x39;
/** The OverflowError of a `%c` / `{:c}` value outside `[0, 0x10ffff]` (Fmt.java:584, :788). */
export const CHAR_RANGE_MESSAGE = '%c arg not in range(0x110000)';
/** Java's "none" for a spec char that was not given. */
export const NONE = '';

/**
 * The parsed spec. Mutable on purpose, as the Java: `percentOne` and `format` adjust `fill`, `align` and `type`
 * after the parse.
 *
 * @see sanskrit/Fmt.java:330-343 at b066ee08c
 */
export class Spec {
  /** A code point. */
  fill = SPACE;
  fillGiven = false;
  align = NONE;
  sign = '-';
  signGiven = false;
  alt = false;
  zero = false;
  /** The '=' alignment comes from the 0 flag only. */
  zeroAlign = false;
  width = -1;
  grouping = NONE;
  prec = -1;
  type = NONE;
}

/** @see sanskrit/Fmt.java:345-347 at b066ee08c */
function isAlign(c: number): boolean {
  return c === ALIGN_LEFT || c === ALIGN_RIGHT || c === ALIGN_CENTER || c === ALIGN_SIGN;
}

/** A `char` read from the spec: the NUL char is Java's "none". */
function charOf(spec: string, i: number): string {
  const c = spec.charAt(i);
  return c === '\0' ? NONE : c;
}

/** Whether the UTF-16 unit at `i` is an ASCII digit. */
export function isDigitAt(spec: string, i: number): boolean {
  const c = spec.charCodeAt(i);
  return c >= ASCII_ZERO && c <= ASCII_NINE;
}

/** The spec being parsed and the next unit to read. */
interface Cursor {
  readonly spec: string;
  i: number;
}

/** The fill and the alignment (Fmt.java:354-366). */
function parseAlign(c: Cursor, s: Spec): void {
  const n = c.spec.length;
  if (n === 0) return;
  const first = PyStr.cpAt(c.spec, 0);
  const fl = PyStr.cpSize(first);
  if (n > fl && isAlign(c.spec.charCodeAt(fl))) {
    s.fill = first;
    s.fillGiven = true;
    s.align = charOf(c.spec, fl);
    c.i = fl + 1;
  } else if (isAlign(first)) {
    s.align = charOf(c.spec, 0);
    c.i = 1;
  }
}

/** The sign, `#` and `0` flags (Fmt.java:367-378). */
function parseFlags(c: Cursor, s: Spec): void {
  const ch = c.spec.charAt(c.i);
  if (c.i < c.spec.length && (ch === '+' || ch === '-' || ch === ' ')) {
    s.sign = ch;
    c.i++;
    s.signGiven = true;
  }
  if (c.i < c.spec.length && c.spec.charAt(c.i) === '#') {
    s.alt = true;
    c.i++;
  }
  if (c.i < c.spec.length && c.spec.charAt(c.i) === '0') {
    s.zero = true;
    c.i++;
  }
}

/** A run of decimal digits from the cursor: `-1` if there is none; the "Too many decimal digits" ValueError. */
function parseNumber(c: Cursor): number {
  let w = 0;
  let has = false;
  while (c.i < c.spec.length && isDigitAt(c.spec, c.i)) {
    w = w * 10 + (c.spec.charCodeAt(c.i++) - ASCII_ZERO);
    has = true;
    if (w > MAX_FIELD_DIGITS) throw PyOps.err(Types.VALUE_ERROR, 'Too many decimal digits in format string');
  }
  return has ? w : -1;
}

/** The grouping character, and the two refusals for a second one (Fmt.java:389-395). */
function parseGrouping(c: Cursor, s: Spec): void {
  const isSep = (i: number): boolean => i < c.spec.length && (c.spec.charAt(i) === ',' || c.spec.charAt(i) === '_');
  if (isSep(c.i)) s.grouping = c.spec.charAt(c.i++);
  if (s.grouping !== NONE && isSep(c.i)) {
    if (c.spec.charAt(c.i) !== s.grouping) throw PyOps.err(Types.VALUE_ERROR, "Cannot specify both ',' and '_'.");
    throw PyOps.err(Types.VALUE_ERROR, `Cannot specify '${s.grouping}' with '${s.grouping}'.`);
  }
}

/** The grouping character must go with the type (Fmt.java:415-420). */
function checkGrouping(s: Spec, defaultType: string): void {
  if (s.grouping === NONE) return;
  // ',' goes with the decimal types, '_' with the binary, octal and hexadecimal ones too
  const t = s.type === NONE ? defaultType : s.type;
  if (!'deEfFgG%'.includes(t) && (s.grouping === ',' || !'boxX'.includes(t))) {
    throw PyOps.err(Types.VALUE_ERROR, `Cannot specify '${s.grouping}' with '${t}'.`);
  }
}

/**
 * `defaultType`: the type the messages name when the spec has none ('d' for an int, 's' for a str).
 *
 * @see sanskrit/Fmt.java:349-429 at b066ee08c
 */
export function parseSpec(spec: string, defaultType: string): Spec {
  const s = new Spec();
  const c: Cursor = { spec, i: 0 };
  parseAlign(c, s);
  parseFlags(c, s);
  const w = parseNumber(c);
  if (w >= 0) s.width = w;
  parseGrouping(c, s);
  if (c.i < spec.length && spec.charAt(c.i) === '.') {
    c.i++;
    const p = parseNumber(c);
    if (p < 0) throw PyOps.err(Types.VALUE_ERROR, 'Format specifier missing precision');
    s.prec = p;
  }
  if (c.i < spec.length) s.type = charOf(spec, c.i++);
  if (c.i < spec.length) throw PyOps.err(Types.VALUE_ERROR, `Invalid format specifier '${spec}'`);
  checkSize(s.width, s.prec);
  checkGrouping(s, defaultType);
  if (s.zero && !s.fillGiven) {
    s.fill = ZERO_FILL;
    if (s.align === NONE) {
      s.align = '=';
      s.zeroAlign = true;
    }
  }
  return s;
}

/**
 * MemoryError for a width or a precision that asks for more than the largest str.
 *
 * @see sanskrit/Fmt.java:431-434 at b066ee08c
 */
export function checkSize(width: number, prec: number): void {
  PyOps.checkString(Math.max(width, prec));
}

/** @see sanskrit/Fmt.java:436-438 at b066ee08c */
export function cpLength(s: string): number {
  return PyStr.cpCount(s);
}

/** `n` copies of the code point (Fmt.java:440-445); `String.repeat` gives the same text as the append loop. */
function repeat(cp: number, n: number): string {
  return PyStr.ofCp(cp).repeat(Math.max(0, n));
}

/**
 * Pads sign + prefix + body to the width.
 *
 * @see sanskrit/Fmt.java:447-466 at b066ee08c
 */
export function pad(s: Spec, sign: string, prefix: string, body: string, defaultAlign: string): string {
  const len = cpLength(sign) + cpLength(prefix) + cpLength(body);
  if (s.width <= len) return sign + prefix + body;
  const n = s.width - len;
  const a = s.align === NONE ? defaultAlign : s.align;
  switch (a) {
    case '<':
      return sign + prefix + body + repeat(s.fill, n);
    case '^': {
      const left = Math.trunc(n / 2);
      return repeat(s.fill, left) + sign + prefix + body + repeat(s.fill, n - left);
    }
    case '=':
      return sign + prefix + repeat(s.fill, n) + body;
    default:
      return repeat(s.fill, n) + sign + prefix + body;
  }
}

/**
 * Groups the digits; a zero padding goes inside the groups, and takes the digits as far as the width.
 *
 * @see sanskrit/Fmt.java:468-480 at b066ee08c
 */
export function groupPadded(digits: string, s: Spec, fixedLen: number, restLen: number, size: number): string {
  let d = digits;
  if (s.align === '=' && s.fill === ZERO_FILL && s.width > 0) {
    let k = d.length;
    while (fixedLen + k + Math.trunc((k - 1) / size) + restLen < s.width) k++;
    d = '0'.repeat(Math.max(0, k - d.length)) + d;
  }
  return group(d, s.grouping, size);
}

/** @see sanskrit/Fmt.java:482-496 at b066ee08c */
export function group(digits: string, sep: string, size: number): string {
  const n = digits.length;
  if (n <= size) return digits;
  const sb: string[] = [];
  const first = n % size;
  if (first > 0) sb.push(digits.slice(0, first));
  for (let i = first; i < n; i += size) {
    if (sb.length > 0) sb.push(sep);
    sb.push(digits.slice(i, i + size));
  }
  return sb.join('');
}

/** @see sanskrit/Fmt.java:498-502 at b066ee08c */
export function signOf(s: Spec, neg: boolean): string {
  if (neg) return '-';
  return s.sign === '+' ? '+' : s.sign === ' ' ? ' ' : '';
}
