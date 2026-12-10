/**
 * `format(value, spec)`: the str, int and float presentations.
 *
 * @see sanskrit/Fmt.java:504-623 at b066ee08c
 */
import { floatBody, general, negative, repr } from './Fmt-float.js';
import { CHAR_RANGE_MESSAGE, cpLength, groupPadded, NONE, pad, parseSpec, signOf, type Spec } from './Fmt-spec.js';
import { MAX_CODE_POINT } from './int-bounds.js';
import { PyFloat } from './PyFloat.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import { Types } from './Types.js';

/** The refusals of the str presentation (Fmt.java:515-525). */
function checkStrSpec(s: Spec): void {
  if (s.type !== NONE && s.type !== 's') {
    throw PyOps.err(Types.VALUE_ERROR, `Unknown format code '${s.type}' for object of type 'str'`);
  }
  if (s.signGiven) {
    throw PyOps.err(Types.VALUE_ERROR, `${s.sign === ' ' ? 'Space' : 'Sign'} not allowed in string format specifier`);
  }
  if (s.alt) throw PyOps.err(Types.VALUE_ERROR, 'Alternate form (#) not allowed in string format specifier');
  if (s.align === '=' && !s.zeroAlign) {
    throw PyOps.err(Types.VALUE_ERROR, "'=' alignment not allowed in string format specifier");
  }
}

/** The str arm of `format` (Fmt.java:514-532). */
function formatStr(v: PyStr | string, spec: string): string {
  const s = parseSpec(spec, 's');
  checkStrSpec(s);
  let str = PyStr.text(v);
  if (s.prec >= 0 && cpLength(str) > s.prec) str = str.slice(0, PyStr.offsetOf(str, s.prec));
  if (s.zeroAlign) s.align = '<';
  return pad(s, '', '', str, '<');
}

/**
 * format(value, spec).
 *
 * @see sanskrit/Fmt.java:504-534 at b066ee08c
 */
export function format(value: unknown, spec: string): string {
  if (spec.length === 0) return PyOps.str(value);
  const v = typeof value === 'boolean' ? (value ? 1 : 0) : value;
  if (typeof v === 'number') return formatInt(v, parseSpec(spec, 'd'));
  if (v instanceof PyFloat) return formatFloat(v.v, parseSpec(spec, 'g'));
  if (PyStr.is(v)) return formatStr(v, spec);
  throw PyOps.err(Types.TYPE_ERROR, `unsupported format string passed to ${PyOps.typeName(v)}.__format__`);
}

/** The `c` presentation: the code point `v` as a character (Fmt.java:579-586). */
function formatChar(v: number, s: Spec): string {
  if (s.signGiven) throw PyOps.err(Types.VALUE_ERROR, "Sign not allowed with integer format specifier 'c'");
  if (s.alt) {
    throw PyOps.err(Types.VALUE_ERROR, "Alternate form (#) not allowed with integer format specifier 'c'");
  }
  if (v < 0 || v > MAX_CODE_POINT) throw PyOps.err(Types.OVERFLOW, CHAR_RANGE_MESSAGE);
  return pad(s, '', '', PyStr.ofCp(v), '>');
}

interface Radix {
  readonly radix: number;
  readonly prefix: string;
  readonly upper: boolean;
}

/** The radix and the alt prefix of the types `b`, `o`, `x`, `X`; `undefined` for the others (Fmt.java:555-578). */
function radixOf(t: string): Radix | undefined {
  switch (t) {
    case 'b':
      return { radix: 2, prefix: '0b', upper: false };
    case 'o':
      return { radix: 8, prefix: '0o', upper: false };
    case 'x':
      return { radix: 16, prefix: '0x', upper: false };
    case 'X':
      return { radix: 16, prefix: '0X', upper: true };
    default:
      return undefined;
  }
}

/** The `b`, `o`, `x`, `X` presentations (Fmt.java:555-578). */
function formatRadix(v: number, s: Spec, r: Radix): string {
  const prefix = s.alt ? r.prefix : '';
  const text = Math.abs(v).toString(r.radix);
  let body = r.upper ? text.toUpperCase() : text;
  if (s.grouping === '_') body = groupPadded(body, s, signOf(s, v < 0).length + prefix.length, 0, 4);
  return pad(s, signOf(s, v < 0), prefix, body, '>');
}

/** The `d` and `n` presentations, and the empty type (Fmt.java:548-554). */
function formatDecimal(v: number, s: Spec): string {
  const digits = Math.abs(v).toString();
  const body = s.grouping !== NONE ? groupPadded(digits, s, signOf(s, v < 0).length, 0, 3) : digits;
  return pad(s, signOf(s, v < 0), '', body, '>');
}

/** The checks before an int is formatted (Fmt.java:540-543). */
function checkIntSpec(s: Spec): void {
  if (s.type !== NONE && !'dnboxXc'.includes(s.type)) {
    throw PyOps.err(Types.VALUE_ERROR, `Unknown format code '${s.type}' for object of type 'int'`);
  }
  if (s.prec >= 0) throw PyOps.err(Types.VALUE_ERROR, 'Precision not allowed in integer format specifier');
}

/**
 * The int presentations. Java's `Math.abs((long) v)` of an int32 is exact in a `number`.
 *
 * @see sanskrit/Fmt.java:536-589 at b066ee08c
 */
export function formatInt(v: number, s: Spec): string {
  if (s.type !== NONE && 'eEfFgG%'.includes(s.type)) return formatFloat(v, s);
  checkIntSpec(s);
  if (s.type === 'c') return formatChar(v, s);
  const radix = radixOf(s.type);
  return radix === undefined ? formatDecimal(v, s) : formatRadix(v, s, radix);
}

/** The body of a float with a type or a precision (Fmt.java:603-613). */
function typedFloatBody(a: number, s: Spec): string {
  const t = s.type;
  const tt = t === NONE || t === 'n' ? 'g' : t;
  const prec = s.prec < 0 ? 6 : s.prec;
  let body: string;
  if (tt === '%') body = floatBody(a * 100, 'f', prec, s.alt) + '%';
  else if (t === NONE && Number.isFinite(a)) body = general(a, prec, false, s.alt, true);
  else body = floatBody(a, tt, prec, s.alt);
  return t === NONE ? withPointZero(body) : body;
}

/** Java's "n" is the `n` of "nan" and "inf" (Fmt.java:612). */
function withPointZero(body: string): string {
  return !body.includes('.') && !body.includes('e') && !body.includes('n') ? body + '.0' : body;
}

/** The integer part of a float body takes the grouping (Fmt.java:615-621). */
function groupFloat(body: string, s: Spec, neg: boolean): string {
  const dot = body.indexOf('.');
  const e = body.indexOf('e');
  const end = dot >= 0 ? dot : e >= 0 ? e : body.length;
  return groupPadded(body.slice(0, end), s, signOf(s, neg).length, body.length - end, 3) + body.slice(end);
}

/**
 * The float presentations; an int with a float type comes here too.
 *
 * @see sanskrit/Fmt.java:591-623 at b066ee08c
 */
export function formatFloat(d: number, s: Spec): string {
  const t = s.type;
  if (t !== NONE && !'eEfFgGn%'.includes(t)) {
    throw PyOps.err(Types.VALUE_ERROR, `Unknown format code '${t}' for object of type 'float'`);
  }
  const neg = negative(d) && !Number.isNaN(d);
  const a = Math.abs(d);
  let body: string;
  if (t === NONE && s.prec < 0) body = Number.isNaN(a) ? 'nan' : repr(a);
  else body = typedFloatBody(a, s);
  if (s.grouping !== NONE && a !== Infinity && !Number.isNaN(a)) body = groupFloat(body, s, neg);
  return pad(s, signOf(s, neg), '', body, '>');
}
