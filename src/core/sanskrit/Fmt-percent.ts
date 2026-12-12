/**
 * The `%` operator on a str.
 *
 * @see sanskrit/Fmt.java:625-852 at b066ee08c
 */
import { asciiStr } from './Fmt-repr.js';
import { formatFloat, formatInt } from './Fmt-format.js';
import {
  ASCII_ZERO,
  CHAR_RANGE_MESSAGE,
  checkSize,
  cpLength,
  isDigitAt,
  MAX_FIELD_DIGITS,
  pad,
  signOf,
  Spec,
  SPACE,
  ZERO_FILL,
} from './Fmt-spec.js';
import { MAX_CODE_POINT } from './int-bounds.js';
import { PyDict } from './PyDict.js';
import { PyFloat } from './PyFloat.js';
import { PyInt } from './PyInt.js';
import { PyList } from './PyList.js';
import { PyOps } from './PyOps.js';
import { PyRange } from './PyRange.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { Types } from './Types.js';

/** The parse of one `%` format: the arguments, the next one to read and the cursor. Mutated as the Java's locals. */
interface PercentState {
  readonly fmt: string;
  readonly arg: unknown;
  readonly args: readonly unknown[];
  /** What has a subscript and is neither a tuple nor a str: read by `%(key)s`, and need not be used. */
  readonly mapping: boolean;
  next: number;
  i: number;
}

/** The flags and the sizes of one directive. */
interface Directive {
  left: boolean;
  plus: boolean;
  space: boolean;
  zero: boolean;
  alt: boolean;
  width: number;
  prec: number;
}

/** The `(key)` of a directive: its value, or `undefined` when there is none (Fmt.java:648-667). */
function parseKey(st: PercentState): { readonly value: unknown } | undefined {
  const { fmt } = st;
  const n = fmt.length;
  if (!(st.i < n && fmt.charAt(st.i) === '(')) return undefined;
  let depth = 1;
  let j = st.i + 1;
  while (j < n && depth > 0) {
    if (fmt.charAt(j) === '(') depth++;
    else if (fmt.charAt(j) === ')') depth--;
    j++;
  }
  if (depth > 0) throw PyOps.err(Types.VALUE_ERROR, 'incomplete format key');
  if (!st.mapping) throw PyOps.err(Types.TYPE_ERROR, 'format requires a mapping');
  const key = fmt.slice(st.i + 1, j - 1);
  const value = PyOps.getitem(st.arg, PyStr.of(key));
  st.next = st.args.length; // a format with keys has no positional argument
  st.i = j;
  return { value };
}

/** The flag characters (Fmt.java:668-683). */
function parseFlags(st: PercentState, d: Directive): void {
  for (; st.i < st.fmt.length; st.i++) {
    const f = st.fmt.charAt(st.i);
    if (f === '-') d.left = true;
    else if (f === '+') d.plus = true;
    else if (f === ' ') d.space = true;
    else if (f === '0') d.zero = true;
    else if (f === '#') d.alt = true;
    else break;
  }
}

/** The int a `*` reads from the arguments (Fmt.java:687-692, 714-719). */
function starArg(st: PercentState): number {
  if (st.next >= st.args.length) throw PyOps.err(Types.TYPE_ERROR, 'not enough arguments for format string');
  const w = st.args[st.next++];
  if (!PyOps.isIntLike(w)) throw PyOps.err(Types.TYPE_ERROR, '* wants int');
  return PyOps.asInt(w);
}

/** A run of digits, at most `MAX_FIELD_DIGITS`; `-1` for none (Fmt.java:698-707, 721-727). */
function digitsRun(st: PercentState, message: string): number {
  let w = 0;
  let has = false;
  while (st.i < st.fmt.length && isDigitAt(st.fmt, st.i)) {
    w = w * 10 + (st.fmt.charCodeAt(st.i++) - ASCII_ZERO);
    has = true;
    if (w > MAX_FIELD_DIGITS) throw PyOps.err(Types.VALUE_ERROR, message);
  }
  return has ? w : -1;
}

/** The width: digits or `*` (Fmt.java:684-708). */
function parseWidth(st: PercentState, d: Directive): void {
  if (st.i < st.fmt.length && st.fmt.charAt(st.i) === '*') {
    st.i++;
    d.width = starArg(st);
    if (d.width < 0) {
      d.left = true;
      d.width = -d.width;
    }
  } else d.width = digitsRun(st, 'width too big');
}

/** The precision: `.`, then digits or `*` (Fmt.java:709-729). */
function parsePrecision(st: PercentState, d: Directive): void {
  if (!(st.i < st.fmt.length && st.fmt.charAt(st.i) === '.')) return;
  st.i++;
  if (st.i < st.fmt.length && st.fmt.charAt(st.i) === '*') {
    st.i++;
    d.prec = Math.max(0, starArg(st));
  } else d.prec = Math.max(0, digitsRun(st, 'precision too big'));
}

/** The `Spec` a directive makes (Fmt.java:753-763). */
function specOf(d: Directive, type: string): Spec {
  const s = new Spec();
  s.width = d.width;
  s.prec = d.prec;
  s.alt = d.alt;
  s.sign = d.plus ? '+' : d.space ? ' ' : '-';
  if (d.left) s.align = '<';
  else if (d.zero && 'diouxXeEfFgG'.includes(type)) {
    s.fill = ZERO_FILL;
    s.align = '=';
  }
  return s;
}

/** The refusal of a type character (Fmt.java:747-751). */
function unsupportedFormat(fmt: string, i: number): never {
  const cp = PyStr.cpAt(fmt, i - 1);
  throw PyOps.err(
    Types.VALUE_ERROR,
    `unsupported format character '${PyStr.ofCp(cp)}' (0x${cp.toString(16)}) at index ${PyStr.cpCount(fmt.slice(0, i - 1))}`,
  );
}

/**
 * One directive, after its `%`: the text it makes, `undefined` for `%%` (Fmt.java:645-764).
 *
 * @see sanskrit/Fmt.java:645-766 at b066ee08c
 */
function directive(st: PercentState): string | undefined {
  const start = st.i;
  const keyed = parseKey(st);
  const d: Directive = { left: false, plus: false, space: false, zero: false, alt: false, width: -1, prec: -1 };
  parseFlags(st, d);
  parseWidth(st, d);
  parsePrecision(st, d);
  while (st.i < st.fmt.length && 'lhL'.includes(st.fmt.charAt(st.i))) st.i++;
  if (st.i >= st.fmt.length) throw PyOps.err(Types.VALUE_ERROR, 'incomplete format');
  const type = st.fmt.charAt(st.i++);
  if (type === '%' && st.i - 1 === start) return undefined;
  if (keyed === undefined && st.next >= st.args.length) {
    throw PyOps.err(Types.TYPE_ERROR, 'not enough arguments for format string');
  }
  const v = keyed === undefined ? st.args[st.next++] : keyed.value;
  if (!'sracdiuoxXeEfFgG'.includes(type)) unsupportedFormat(st.fmt, st.i);
  checkSize(d.width, d.prec);
  return percentOne(type, v, specOf(d, type));
}

/**
 * `fmt % arg`.
 *
 * @see sanskrit/Fmt.java:627-770 at b066ee08c
 */
export function percent(fmt: string, arg: unknown): string {
  const args: readonly unknown[] = arg instanceof PyTuple ? arg.items : [arg];
  const mapping = arg instanceof PyDict || arg instanceof PyList || arg instanceof PyRange;
  const st: PercentState = { fmt, arg, args, mapping, next: 0, i: 0 };
  const out: string[] = [];
  let length = 0;
  while (st.i < fmt.length) {
    const c = fmt.charAt(st.i++);
    if (c !== '%') {
      out.push(c);
      length++;
      continue;
    }
    const text = directive(st);
    if (text === undefined) {
      out.push('%');
      length++;
      continue;
    }
    out.push(text);
    length += text.length;
    PyOps.checkString(length);
  }
  if (st.next < args.length && !mapping) {
    throw PyOps.err(Types.TYPE_ERROR, 'not all arguments converted during string formatting');
  }
  return out.join('');
}

/** `%s`, `%r`, `%a` (Fmt.java:774-781). */
function percentStr(type: string, v: unknown, s: Spec): string {
  let str = type === 's' ? PyOps.str(v) : type === 'r' ? PyOps.repr(v) : asciiStr(PyOps.repr(v));
  if (s.prec >= 0 && cpLength(str) > s.prec) str = str.slice(0, PyStr.offsetOf(str, s.prec));
  return pad(s, '', '', str, '>');
}

/** `%c` (Fmt.java:782-795). */
function percentChar(v: unknown, s: Spec): string {
  let str: string;
  if (PyStr.is(v) && cpLength(PyStr.text(v)) === 1) str = PyStr.text(v);
  else if (typeof v === 'number' || typeof v === 'boolean') {
    const cp = PyOps.asInt(v);
    if (cp < 0 || cp > MAX_CODE_POINT) throw PyOps.err(Types.OVERFLOW, CHAR_RANGE_MESSAGE);
    str = PyStr.ofCp(cp);
  } else throw PyOps.err(Types.TYPE_ERROR, '%c requires int or char');
  return pad(s, '', '', str, '>');
}

/** The int a `%d`-like directive takes (Fmt.java:802-812). */
function percentIntArg(type: string, v: unknown): number {
  const decimal = type === 'd' || type === 'i' || type === 'u';
  if (typeof v === 'number' || typeof v === 'boolean') return PyOps.asInt(v);
  // only %d, %i and %u truncate a float
  if (v instanceof PyFloat && decimal) return PyInt.fromDouble(v.v);
  throw PyOps.err(
    Types.TYPE_ERROR,
    `%${type} format: ${decimal ? 'a real number' : 'an integer'} is required, not ${PyOps.typeName(v)}`,
  );
}

/** The digits of `|iv|` for a type (Fmt.java:817-819). */
function precisionDigits(iv: number, type: string): string {
  const a = Math.abs(iv);
  if (type === 'd') return a.toString();
  if (type === 'o') return a.toString(8);
  return type === 'x' ? a.toString(16) : a.toString(16).toUpperCase();
}

/** The alt prefix of a precision-padded int (Fmt.java:823). */
function precisionPrefix(t: Spec): string {
  if (!t.alt) return '';
  return t.type === 'o' ? '0o' : t.type === 'x' ? '0x' : t.type === 'X' ? '0X' : '';
}

/** `%d`, `%i`, `%u`, `%o`, `%x`, `%X` (Fmt.java:796-830). */
function percentInt(type: string, v: unknown, t: Spec): string {
  const iv = percentIntArg(type, v);
  t.type = type === 'i' || type === 'u' ? 'd' : type;
  if (t.prec < 0) return formatInt(iv, t);
  // precision: minimum number of digits
  const digits = precisionDigits(iv, t.type);
  const prefix = precisionPrefix(t);
  t.fill = SPACE;
  if (t.align === '=') t.align = '';
  return pad(t, signOf(t, iv < 0), prefix, '0'.repeat(Math.max(0, t.prec - digits.length)) + digits, '>');
}

/** `%e`, `%E`, `%f`, `%F`, `%g`, `%G` (Fmt.java:831-848). */
function percentFloat(type: string, v: unknown, s: Spec): string {
  let d: number;
  if (v instanceof PyFloat) d = v.v;
  else if (typeof v === 'number' || typeof v === 'boolean') d = PyOps.asInt(v);
  else throw PyOps.err(Types.TYPE_ERROR, `must be real number, not ${PyOps.typeName(v)}`);
  s.type = type;
  if (s.prec < 0) s.prec = 6;
  return formatFloat(d, s);
}

/**
 * One directive's value.
 *
 * @see sanskrit/Fmt.java:772-852 at b066ee08c
 */
export function percentOne(type: string, v: unknown, s: Spec): string {
  if ('sra'.includes(type)) return percentStr(type, v, s);
  if (type === 'c') return percentChar(v, s);
  if ('diuoxX'.includes(type)) return percentInt(type, v, s);
  if ('eEfFgG'.includes(type)) return percentFloat(type, v, s);
  throw new Error(`java.lang.IllegalStateException: format character ${type}`);
}
