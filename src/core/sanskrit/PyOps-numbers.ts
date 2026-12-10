/**
 * `PyOps`, part 1 (T13a): truthiness, size limits, the numbers, the binary,
 * in-place and unary operators. A part file of free functions (D1); `PyOps.ts`
 * is the class that names them. Only function declarations are exported:
 * `PyOps` reads them while it is being defined, in a module cycle.
 *
 * Java `Integer`/`Double` are `number`/`PyFloat` (D2). `Math.rint` and
 * `Math.copySign` are the helpers below.
 *
 * @see sanskrit/PyOps.java:75-134,148-396 at b066ee08c
 */
import { signBit } from '../double-bits.js';
import { Fmt } from './Fmt.js';
import { Op } from './Op.js';
import { PyFloat } from './PyFloat.js';
import { PyInt } from './PyInt.js';
import { PyList } from './PyList.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyRange } from './PyRange.js';
import { PySet } from './PySet.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { PyView } from './PyView.js';
import { PyDict } from './PyDict.js';
import { Types } from './Types.js';
import { LIST_TOO_LARGE, STRING_TOO_LARGE, TUPLE_TOO_LARGE } from './limit-messages.js';

/** How deep the comparison and the repr of nested containers go (PyOps.java:15). */
export const MAX_NESTING = 200;

/** `Java ?: null` of the arms of `binarySlow`: no arm of the chain applied (the chain's end is the TypeError). */
const NO_ARM: unique symbol = Symbol('no arm');

/** The operator symbols of the TypeError of `binarySlow` (PyOps.java:248-249). */
const OP_SYMBOLS: readonly string[] = ['+', '-', '*', '/', '//', '%', '** or pow()', '<<', '>>', '&', '|', '^'];

/**
 * `Math.rint`: the integer nearest to `x`, a tie going to the even one, and
 * the sign of a zero kept.
 */
export function rint(x: number): number {
  if (!Number.isFinite(x) || x % 1 === 0) return x;
  if (Math.abs(x % 1) === 0.5) return 2 * Math.round(x / 2);
  return Math.round(x);
}

/**
 * `Math.copySign(magnitude, sign)`: the sign bit of `sign` (a NaN has one too) on `magnitude`. The bit is read, not
 * a `sign < 0` test, because the sign bit of a NaN (and of -0) is part of the answer.
 */
export function copySign(magnitude: number, sign: number): number {
  return signBit(sign) ? -Math.abs(magnitude) : Math.abs(magnitude);
}

/**
 * Python truthiness.
 *
 * @see sanskrit/PyOps.java:71-95 at b066ee08c
 */
export function isTrue(v: unknown): boolean {
  if (typeof v === 'boolean') return v;
  if (typeof v === 'number') return v !== 0;
  if (v === PyNone.NONE) return false;
  if (PyStr.is(v)) return PyStr.text(v).length !== 0;
  if (v instanceof PyFloat) return v.v !== 0.0;
  return isTrue_container(v);
}

/** The container arms of `isTrue` (PyOps.java:86-95). */
function isTrue_container(v: unknown): boolean {
  if (v instanceof PyList) return v.items.length !== 0;
  if (v instanceof PyTuple) return v.items.length !== 0;
  if (v instanceof PyDict) return v.size() !== 0;
  if (v instanceof PySet) return v.size() !== 0;
  if (v instanceof PyRange) return v.longLength() !== 0;
  if (v instanceof PyView) return v.dict.size() !== 0;
  return true;
}

/**
 * MemoryError if a list cannot have this number of items.
 *
 * @see sanskrit/PyOps.java:98-101 at b066ee08c
 */
export function checkList(size: number): void {
  if (size > PyOps.MAX_LIST) throw PyOps.err(Types.MEMORY_ERROR, LIST_TOO_LARGE);
}

/**
 * MemoryError if a str cannot have this number of characters.
 *
 * @see sanskrit/PyOps.java:104-107 at b066ee08c
 */
export function checkString(length: number): void {
  if (length > PyOps.MAX_STRING) throw PyOps.err(Types.MEMORY_ERROR, STRING_TOO_LARGE);
}

/**
 * The number of items or characters of a value, for the count of the work on
 * it; 0 if it has none.
 *
 * @see sanskrit/PyOps.java:110-124 at b066ee08c
 */
export function size(o: unknown): number {
  if (typeof o === 'string') return o.length;
  if (o instanceof PyStr) return o.s.length;
  if (o instanceof PyList) return o.items.length;
  if (o instanceof PyTuple) return o.items.length;
  if (o instanceof PyDict) return o.size();
  if (o instanceof PySet) return o.size();
  return 0;
}

/** @see sanskrit/PyOps.java:137-139 at b066ee08c */
export function isIntLike(o: unknown): o is number | boolean {
  return typeof o === 'number' || typeof o === 'boolean';
}

/** @see sanskrit/PyOps.java:141-143 at b066ee08c */
export function isNum(o: unknown): o is number | boolean | PyFloat {
  return typeof o === 'number' || o instanceof PyFloat || typeof o === 'boolean';
}

/** @see sanskrit/PyOps.java:145-151 at b066ee08c */
export function asInt(o: unknown): number {
  if (typeof o === 'number') return o;
  if (typeof o === 'boolean') return o ? 1 : 0;
  throw PyOps.err(Types.TYPE_ERROR, `an integer is required, not '${PyOps.typeName(o)}'`);
}

/** @see sanskrit/PyOps.java:153-161 at b066ee08c */
export function asDouble(o: unknown): number {
  if (o instanceof PyFloat) return o.v;
  if (typeof o === 'number') return o;
  if (typeof o === 'boolean') return o ? 1 : 0;
  throw PyOps.err(Types.TYPE_ERROR, `must be real number, not ${PyOps.typeName(o)}`);
}

/**
 * An index argument.
 *
 * @see sanskrit/PyOps.java:164-170 at b066ee08c
 */
export function asIndex(o: unknown): number {
  if (typeof o === 'number') return o;
  if (typeof o === 'boolean') return o ? 1 : 0;
  throw PyOps.err(Types.TYPE_ERROR, `indices must be integers or slices, not ${PyOps.typeName(o)}`);
}

/** @see sanskrit/PyOps.java:172-181 at b066ee08c */
export function floatMod(x: number, y: number): number {
  let m = x % y;
  if (m !== 0) {
    if (y < 0 !== m < 0) m += y;
  } else {
    m = copySign(0.0, y);
  }
  return m;
}

/** @see sanskrit/PyOps.java:183-197 at b066ee08c */
export function floatFloorDiv(x: number, y: number): number {
  const m = x % y;
  let div = (x - m) / y;
  if (m !== 0 && y < 0 !== m < 0) div -= 1.0;
  let f: number;
  if (div !== 0) {
    f = Math.floor(div);
    if (div - f > 0.5) f += 1.0;
  } else {
    f = copySign(0.0, x / y);
  }
  return f;
}

/**
 * Math.pow with the special values of C99, which Java does not follow: 1 ** y,
 * x ** 0 and (-1) ** inf are 1.
 *
 * @see sanskrit/PyOps.java:200-204 at b066ee08c
 */
export function cPow(x: number, y: number): number {
  if (powIsOne(x, y)) return 1.0;
  return Math.pow(x, y);
}

/** The C99 cases that give 1 (the first condition of `cPow` and `floatPow`). */
function powIsOne(x: number, y: number): boolean {
  return y === 0 || x === 1.0 || (x === -1.0 && !Number.isFinite(y) && !Number.isNaN(y));
}

/** The domain errors of `floatPow` (PyOps.java:211-214). */
function powDomain(x: number, y: number): void {
  if (x === 0 && y < 0) throw PyOps.err(Types.ZERO_DIVISION, '0.0 cannot be raised to a negative power');
  if (x < 0 && !Number.isNaN(y) && Number.isFinite(y) && y !== rint(y)) {
    throw PyOps.err(Types.VALUE_ERROR, 'negative number cannot be raised to a fractional power');
  }
}

/** @see sanskrit/PyOps.java:206-219 at b066ee08c */
export function floatPow(x: number, y: number): number {
  if (powIsOne(x, y)) return 1.0;
  if (Number.isNaN(x) || Number.isNaN(y)) return Number.NaN;
  powDomain(x, y);
  const r = Math.pow(x, y);
  if (!Number.isFinite(r) && !Number.isNaN(r) && Number.isFinite(x) && Number.isFinite(y)) {
    throw PyOps.err(Types.OVERFLOW, "(34, 'Numerical result out of range')");
  }
  return r;
}

/**
 * The float result of an arithmetic operator, or `undefined` for an operator
 * that does not apply to floats (Java `null`).
 *
 * @see sanskrit/PyOps.java:221-246 at b066ee08c
 */
function floatOp(op: number, x: number, y: number): PyFloat | undefined {
  switch (op) {
    case Op.BIN_ADD:
      return new PyFloat(x + y);
    case Op.BIN_SUB:
      return new PyFloat(x - y);
    case Op.BIN_MUL:
      return new PyFloat(x * y);
    case Op.BIN_POW:
      return new PyFloat(floatPow(x, y));
    default:
      return floatDivOp(op, x, y);
  }
}

/** The three divisions of `floatOp`, each refusing a zero divisor (PyOps.java:229-240, 243-244). */
function floatDivOp(op: number, x: number, y: number): PyFloat | undefined {
  const kind = DIV_KINDS.get(op);
  if (kind === undefined) return undefined;
  if (y === 0) throw PyOps.err(Types.ZERO_DIVISION, `float ${kind} by zero`);
  if (op === Op.BIN_DIV) return new PyFloat(x / y);
  return new PyFloat(op === Op.BIN_FLOORDIV ? floatFloorDiv(x, y) : floatMod(x, y));
}

const DIV_KINDS: ReadonlyMap<number, string> = new Map([
  [Op.BIN_DIV, 'division'],
  [Op.BIN_FLOORDIV, 'floor division'],
  [Op.BIN_MOD, 'modulo'],
]);

/**
 * `a op b` for the operators of `Op.BIN_*`.
 *
 * @see sanskrit/PyOps.java:251-271 at b066ee08c
 */
export function binary(op: number, a: unknown, b: unknown): unknown {
  if (typeof a === 'number' && typeof b === 'number') {
    switch (op) {
      case Op.BIN_ADD:
        return PyInt.add(a, b);
      case Op.BIN_SUB:
        return PyInt.sub(a, b);
      case Op.BIN_MUL:
        return PyInt.mul(a, b);
      default:
        return PyInt.binary(op, a, b);
    }
  }
  if (a instanceof PyFloat && b instanceof PyFloat) {
    const r = floatOp(op, a.v, b.v);
    if (r !== undefined) return r;
  }
  return binarySlow(op, a, b);
}

const BOOL_BITS: ReadonlySet<number> = new Set([Op.BIN_AND, Op.BIN_OR, Op.BIN_XOR]);

/** The arms of `binarySlow` for two numbers, bools included (PyOps.java:274-286). */
function binarySlow_numbers(op: number, a: unknown, b: unknown): unknown {
  if (a instanceof PyFloat || b instanceof PyFloat) return floatOp(op, asDouble(a), asDouble(b));
  if (typeof a === 'boolean' && typeof b === 'boolean' && BOOL_BITS.has(op)) {
    return op === Op.BIN_AND ? a && b : op === Op.BIN_OR ? a || b : a !== b;
  }
  return PyInt.binary(op, asInt(a), asInt(b));
}

/** The arm of `binarySlow` for a str on the left (PyOps.java:287-298). */
function binarySlow_strLeft(op: number, a: PyStr | string, b: unknown): unknown {
  if (op === Op.BIN_ADD && PyStr.is(b)) {
    const x = PyStr.text(a);
    const y = PyStr.text(b);
    if (x.length + y.length > PyOps.MAX_STRING) throw PyOps.err(Types.MEMORY_ERROR, STRING_TOO_LARGE);
    return PyStr.like(a instanceof PyStr ? a : b, x + y);
  }
  if (op === Op.BIN_MUL && isIntLike(b)) return PyStr.like(a, repeatString(PyStr.text(a), asInt(b)));
  if (op === Op.BIN_MOD) return PyStr.like(a, Fmt.percent(PyStr.text(a), b));
  return undefined;
}

/**
 * The first three arms of the chain of `binarySlow`: numbers, a str on the
 * left, a str on the right of `*`. `NO_ARM` when none applies, so that the
 * rest of the chain runs; `undefined` when an arm applies and gives nothing.
 *
 * @see sanskrit/PyOps.java:274-299 at b066ee08c
 */
function binarySlow_scalars(op: number, a: unknown, b: unknown): unknown {
  if (isNum(a) && isNum(b)) return binarySlow_numbers(op, a, b);
  if (PyStr.is(a)) return binarySlow_strLeft(op, a, b);
  if (PyStr.is(b) && op === Op.BIN_MUL && isIntLike(a)) {
    return PyStr.like(b, repeatString(PyStr.text(b), asInt(a)));
  }
  return NO_ARM;
}

/** The arm of `binarySlow` for a list on the left (PyOps.java:300-311). */
function binarySlow_listLeft(op: number, a: PyList, b: unknown): unknown {
  if (op === Op.BIN_ADD && b instanceof PyList) {
    const x = a.items;
    const y = b.items;
    if (x.length + y.length > PyOps.MAX_LIST) throw PyOps.err(Types.MEMORY_ERROR, LIST_TOO_LARGE);
    return new PyList([...x, ...y]);
  }
  if (op === Op.BIN_MUL && isIntLike(b)) return repeatList(a, asInt(b));
  return undefined;
}

/** The arm of `binarySlow` for a tuple on the left (PyOps.java:314-325). */
function binarySlow_tupleLeft(op: number, a: PyTuple, b: unknown): unknown {
  if (op === Op.BIN_ADD && b instanceof PyTuple) {
    const x = a.items;
    const y = b.items;
    if (x.length + y.length > PyOps.MAX_LIST) throw PyOps.err(Types.MEMORY_ERROR, TUPLE_TOO_LARGE);
    return new PyTuple([...x, ...y]);
  }
  if (op === Op.BIN_MUL && isIntLike(b)) return repeatTuple(a, asInt(b));
  return undefined;
}

/**
 * The arms of the chain of `binarySlow` after the scalar ones: list, tuple
 * and set operands.
 *
 * @see sanskrit/PyOps.java:300-332 at b066ee08c
 */
function binarySlow_containers(op: number, a: unknown, b: unknown): unknown {
  if (a instanceof PyList) return binarySlow_listLeft(op, a, b);
  if (a instanceof PyTuple) return binarySlow_tupleLeft(op, a, b);
  if (op === Op.BIN_MUL && isIntLike(a)) {
    if (b instanceof PyList) return repeatList(b, asInt(a));
    if (b instanceof PyTuple) return repeatTuple(b, asInt(a));
  }
  if (a instanceof PySet && b instanceof PySet) return PySet.binary(op, a, b);
  return undefined;
}

/** @see sanskrit/PyOps.java:273-335 at b066ee08c */
function binarySlow(op: number, a: unknown, b: unknown): unknown {
  let r = binarySlow_scalars(op, a, b);
  if (r === NO_ARM) r = binarySlow_containers(op, a, b);
  if (r !== undefined) return r;
  throw PyOps.err(
    Types.TYPE_ERROR,
    `unsupported operand type(s) for ${OP_SYMBOLS[op]}: '${PyOps.typeName(a)}' and '${PyOps.typeName(b)}'`,
  );
}

/**
 * `a op= b`: a list or a set is changed in place and is the result.
 *
 * @see sanskrit/PyOps.java:337-363 at b066ee08c
 */
export function inplace(op: number, a: unknown, b: unknown): unknown {
  if (a instanceof PySet && b instanceof PySet && PySet.inplace(op, a, b)) return a;
  if (a instanceof PyList) {
    if (op === Op.BIN_ADD) {
      const src = PyOps.toArrayList(b);
      checkList(a.items.length + src.length);
      for (const item of src) a.items.push(item);
      return a;
    }
    if (op === Op.BIN_MUL && isIntLike(b)) return inplace_repeat(a, asInt(b));
  }
  return binary(op, a, b);
}

/** `l *= n` (PyOps.java:347-360). */
function inplace_repeat(l: PyList, n: number): PyList {
  if (n <= 0) {
    l.items.length = 0;
  } else if (l.items.length > 0) {
    // Port-only, no output difference: an empty list stays empty for any n, where Java's loop (PyOps.java:356-357)
    // spins n times appending nothing (0 * n never exceeds MAX_LIST). ReviewFixes.test.ts pins it for n = 2^31 - 1.
    if (l.items.length * n > PyOps.MAX_LIST) throw PyOps.err(Types.MEMORY_ERROR, LIST_TOO_LARGE);
    const copy = l.items.slice();
    for (let i = 1; i < n; i++) for (const item of copy) l.items.push(item);
  }
  return l;
}

/** @see sanskrit/PyOps.java:365-374 at b066ee08c */
function repeatString(s: string, n: number): string {
  if (n <= 0 || s.length === 0) return '';
  if (s.length * n > PyOps.MAX_STRING) throw PyOps.err(Types.MEMORY_ERROR, STRING_TOO_LARGE);
  return s.repeat(n);
}

/** @see sanskrit/PyOps.java:376-385 at b066ee08c */
function repeatList(l: PyList, n: number): PyList {
  const r: unknown[] = [];
  // Port-only, no output difference: an empty list yields an empty list for any n, where Java's loop
  // (PyOps.java:381-382) spins n times adding nothing (0 * n never exceeds MAX_LIST). ReviewFixes.test.ts pins it.
  if (n > 0 && l.items.length > 0) {
    if (l.items.length * n > PyOps.MAX_LIST) throw PyOps.err(Types.MEMORY_ERROR, LIST_TOO_LARGE);
    for (let i = 0; i < n; i++) for (const item of l.items) r.push(item);
  }
  return new PyList(r);
}

/** @see sanskrit/PyOps.java:387-396 at b066ee08c */
function repeatTuple(t: PyTuple, n: number): PyTuple {
  if (n <= 0 || t.items.length === 0) return PyTuple.EMPTY;
  if (t.items.length * n > PyOps.MAX_LIST) throw PyOps.err(Types.MEMORY_ERROR, TUPLE_TOO_LARGE);
  const r: unknown[] = [];
  for (let i = 0; i < n; i++) for (const item of t.items) r.push(item);
  return new PyTuple(r);
}

/**
 * Unary minus. A bool gives the negated int; `0 - x` rather than `-x`: JS has
 * a negative zero, a Java int has not.
 *
 * @see sanskrit/PyOps.java:398-407 at b066ee08c
 */
export function negate(a: unknown): unknown {
  if (typeof a === 'number') return PyInt.neg(a);
  if (a instanceof PyFloat) return new PyFloat(-a.v);
  if (typeof a === 'boolean') return 0 - asInt(a);
  throw PyOps.err(Types.TYPE_ERROR, `bad operand type for unary -: '${PyOps.typeName(a)}'`);
}

/** @see sanskrit/PyOps.java:409-415 at b066ee08c */
export function plus(a: unknown): unknown {
  if (typeof a === 'number' || a instanceof PyFloat) return a;
  if (typeof a === 'boolean') return asInt(a);
  throw PyOps.err(Types.TYPE_ERROR, `bad operand type for unary +: '${PyOps.typeName(a)}'`);
}

/** @see sanskrit/PyOps.java:417-421 at b066ee08c */
export function invert(a: unknown): unknown {
  if (typeof a === 'number' || typeof a === 'boolean') return ~asInt(a);
  throw PyOps.err(Types.TYPE_ERROR, `bad operand type for unary ~: '${PyOps.typeName(a)}'`);
}
