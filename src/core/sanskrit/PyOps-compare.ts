/**
 * `PyOps`, part 2 (T13a): identity, equality, ordering and `in`. A part file
 * of free functions (D1); `PyOps.ts` is the class that names them. The Java
 * `eq(a, b, depth)` is `eqDepth`, `compareBool` keeps its name, and each long
 * chain of `if`s is split at its statement boundaries into `<name>_<part>`
 * helpers (D4): a helper returns `undefined` when none of its arms applies, so
 * that the next one is tried, as the chain falls through.
 *
 * @see sanskrit/PyOps.java:425-762 at b066ee08c
 */
import type { Interp } from './Interp.js';
import type { Entry } from './PyDict.js';
import { PyDict } from './PyDict.js';
import { PyFloat } from './PyFloat.js';
import { PyInstance } from './PyInstance.js';
import { PyList } from './PyList.js';
import { Op } from './Op.js';
import { PyNotImplemented } from './PyNotImplemented.js';
import { asDouble, asInt, isNum, isTrue, rint, MAX_NESTING } from './PyOps-numbers.js';
import { PyOps } from './PyOps.js';
import { PyRange } from './PyRange.js';
import { PySet } from './PySet.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import type { PyType } from './PyType.js';
import { PyView } from './PyView.js';
import { Types } from './Types.js';
import { isSurrogate } from '../utf16.js';
import { RECURSION_EXCEEDED_IN_COMPARISON } from './limit-messages.js';

/** The operator symbols of the TypeError of `compareBool` (PyOps.java:425). */
const CMP_SYMBOLS: readonly string[] = ['==', '!=', '<', '<=', '>', '>='];

/** The special method of each ordering operator (PyOps.java:655). */
const ORDER_METHODS: readonly (string | undefined)[] = [undefined, undefined, '__lt__', '__le__', '__gt__', '__ge__'];

/**
 * `a is b`. Ints are the same object when they are equal. A bare JS string is
 * a primitive, so two equal bare strings are the same here where Java tells
 * two `String` objects apart; a `PyStr` has an identity, as in Java.
 * Maintainer ruling 2026-12-10 (#214 review F33): recorded in DIVERGENCES.md as
 * forced by JS strings having no identity.
 *
 * @see sanskrit/PyOps.java:427-433 at b066ee08c
 */
export function sameObject(a: unknown, b: unknown): boolean {
  return a === b;
}

/**
 * Python `==`.
 *
 * @see sanskrit/PyOps.java:435-437 at b066ee08c
 */
export function eq(a: unknown, b: unknown): boolean {
  return eqDepth(a, b, 0);
}

/**
 * The comparison of the items of a container: "is" is tried before "==", so a
 * NaN is equal to itself there.
 *
 * @see sanskrit/PyOps.java:440-442 at b066ee08c
 */
export function eqItem(a: unknown, b: unknown): boolean {
  return a === b || eqDepth(a, b, 0);
}

/** @see sanskrit/PyOps.java:444-520 at b066ee08c */
function eqDepth(a: unknown, b: unknown, depth: number): boolean {
  if (a === b) return !(a instanceof PyFloat) || a.v === a.v;
  if (isNum(a) && isNum(b)) return eq_numbers(a, b);
  if (PyStr.is(a)) return PyStr.is(b) && PyStr.text(a) === PyStr.text(b);
  return eq_containers(a, b, depth) ?? eq_rest(a, b);
}

/** The arms of `eq` for two numbers, bools included (PyOps.java:447-453). */
function eq_numbers(a: unknown, b: unknown): boolean {
  if (a instanceof PyFloat || b instanceof PyFloat) return asDouble(a) === asDouble(b);
  return asInt(a) === asInt(b);
}

/** The sequence, dict and set arms of `eq` (PyOps.java:455-501). */
function eq_containers(a: unknown, b: unknown, depth: number): boolean | undefined {
  if (a instanceof PyList) return b instanceof PyList && seqEq(a.items.slice(), b.items.slice(), depth);
  if (a instanceof PyTuple) return b instanceof PyTuple && seqEq(a.items, b.items, depth);
  if (a instanceof PyDict) return b instanceof PyDict && eq_dict(a, b, depth);
  return eq_sets(a, b);
}

/** The dict arm of `eq` (PyOps.java:466-480), `a` and `b` being dicts. */
function eq_dict(x: PyDict, y: PyDict, depth: number): boolean {
  if (x.size() !== y.size()) return false;
  if (depth > MAX_NESTING) throw PyOps.err(Types.RECURSION_ERROR, RECURSION_EXCEEDED_IN_COMPARISON);
  for (const [key, e] of x.map.entries()) {
    const o: Entry | undefined = y.map.get(key);
    if (o === undefined || !(e.value === o.value || eqDepth(e.value, o.value, depth + 1))) return false;
  }
  return true;
}

/** The set and view arms of `eq` (PyOps.java:481-501). */
function eq_sets(a: unknown, b: unknown): boolean | undefined {
  if (a instanceof PySet) {
    if (b instanceof PySet) return PySet.keysEqual(a.map, b.map);
    // a set and dict.keys() compare as sets
    return b instanceof PyView && b.kind === PyView.KEYS && PySet.keysEqual(a.map, b.dict.map);
  }
  if (a instanceof PyView && b instanceof PySet) return a.kind === PyView.KEYS && PySet.keysEqual(a.dict.map, b.map);
  if (a instanceof PyView && b instanceof PyView) return eq_views(a, b);
  return undefined;
}

/** keys() and items() compare as sets, values() by identity (PyOps.java:491-501). */
function eq_views(x: PyView, y: PyView): boolean {
  if (x.kind !== y.kind || x.kind === PyView.VALUES || x.dict.size() !== y.dict.size()) return false;
  for (const [key, e] of x.dict.map.entries()) {
    const o: Entry | undefined = y.dict.map.get(key);
    if (o === undefined || (x.kind === PyView.ITEMS && !eqItem(e.value, o.value))) return false;
  }
  return true;
}

/** The range and native-class arms of `eq`, then `false` (PyOps.java:503-519). */
function eq_rest(a: unknown, b: unknown): boolean {
  if (a instanceof PyRange && b instanceof PyRange) return eq_range(a, b);
  if (PyOps.isNative(a) || PyOps.isNative(b)) {
    // a == b runs a.__eq__(b), then b.__eq__(a) if it is missing or returns NotImplemented;
    // only the classes written in Java have __eq__, the others compare by identity
    let r = callNative(a, '__eq__', b);
    if (r === PyNotImplemented.INSTANCE) r = callNative(b, '__eq__', a);
    if (r !== PyNotImplemented.INSTANCE) return isTrue(r);
  }
  return false;
}

/** Two ranges are equal when they hold the same numbers (PyOps.java:503-509). */
function eq_range(a: PyRange, b: PyRange): boolean {
  const n = a.longLength();
  if (n !== b.longLength()) return false;
  return n === 0 || (a.start === b.start && (n === 1 || a.step === b.step));
}

/**
 * Runs a special method of an instance of a native class: NotImplemented if
 * there is none. A native class gets its interpreter when its module is made
 * (`DatetimeLib.create(in)`), as Java reads `type.interp` without a test.
 *
 * @see sanskrit/PyOps.java:527-539 at b066ee08c
 */
export function callNative(self: unknown, method: string, ...args: unknown[]): unknown {
  if (PyOps.isNative(self)) {
    const fn = self.type.lookup(method);
    if (fn !== undefined) return interpOf(self.type).call(fn, self, ...args);
  }
  return PyNotImplemented.INSTANCE;
}

/** The interpreter a class runs its special methods in (Java reads `type.interp` without a test). */
function interpOf(t: PyType): Interp {
  return t.interp as Interp;
}

/** @see sanskrit/PyOps.java:541-550 at b066ee08c */
function seqEq(x: unknown[], y: unknown[], depth: number): boolean {
  if (x.length !== y.length) return false;
  if (depth > MAX_NESTING) throw PyOps.err(Types.RECURSION_ERROR, RECURSION_EXCEEDED_IN_COMPARISON);
  for (let i = 0; i < x.length; i++) if (x[i] !== y[i] && !eqDepth(x[i], y[i], depth + 1)) return false;
  return true;
}

/**
 * The order of two strs: that of their code points.
 *
 * @see sanskrit/PyOps.java:553-564 at b066ee08c
 */
export function compareStrings(a: string, b: string): number {
  const n = Math.min(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const x = a.charCodeAt(i);
    const y = b.charCodeAt(i);
    if (x !== y) {
      if (isSurrogate(x) || isSurrogate(y)) return compareCodePoints(a, b);
      return x - y;
    }
  }
  return a.length - b.length;
}

/**
 * For strs with a character outside the BMP or a lone surrogate, whose chars
 * are not code points.
 *
 * @see sanskrit/PyOps.java:567-577 at b066ee08c
 */
function compareCodePoints(a: string, b: string): number {
  let i = 0;
  let j = 0;
  while (i < a.length && j < b.length) {
    const x = PyStr.cpAt(a, i);
    const y = PyStr.cpAt(b, j);
    if (x !== y) return x < y ? -1 : 1;
    i += PyStr.cpSize(x);
    j += PyStr.cpSize(y);
  }
  return a.length - i - (b.length - j);
}

/** @see sanskrit/PyOps.java:579-594 at b066ee08c */
function test(op: number, c: number): boolean {
  switch (op) {
    case Op.CMP_EQ:
      return c === 0;
    case Op.CMP_NE:
      return c !== 0;
    case Op.CMP_LT:
      return c < 0;
    case Op.CMP_LE:
      return c <= 0;
    case Op.CMP_GT:
      return c > 0;
    default:
      return c >= 0;
  }
}

/** `-1`, `0` or `1`: `x < y ? -1 : x > y ? 1 : 0`. */
function threeWay(x: number, y: number): number {
  return x < y ? -1 : x > y ? 1 : 0;
}

/**
 * `a op b` for the operators of `Op.CMP_*`.
 *
 * @see sanskrit/PyOps.java:596-598 at b066ee08c
 */
export function compare(op: number, a: unknown, b: unknown): boolean {
  return compareBool(op, a, b, 0);
}

/** @see sanskrit/PyOps.java:600-653 at b066ee08c */
function compareBool(op: number, a: unknown, b: unknown, depth: number): boolean {
  if (typeof a === 'number' && typeof b === 'number') return test(op, threeWay(a, b));
  if (op === Op.CMP_EQ || op === Op.CMP_NE) return eqDepth(a, b, depth) === (op === Op.CMP_EQ);
  return compare_scalars(op, a, b) ?? compare_containers(op, a, b, depth) ?? compare_user(op, a, b);
}

/** The number and str arms of `compareBool`, `undefined` when neither applies. */
function compare_scalars(op: number, a: unknown, b: unknown): boolean | undefined {
  if (isNum(a) && isNum(b)) return compare_numbers(op, a, b);
  if (PyStr.is(a) && PyStr.is(b)) return test(op, compareStrings(PyStr.text(a), PyStr.text(b)));
  return undefined;
}

/** The arm of `compareBool` for two numbers (PyOps.java:601-625). */
function compare_numbers(op: number, a: unknown, b: unknown): boolean {
  if (a instanceof PyFloat || b instanceof PyFloat) {
    const x = asDouble(a);
    const y = asDouble(b);
    switch (op) {
      case Op.CMP_LT:
        return x < y;
      case Op.CMP_LE:
        return x <= y;
      case Op.CMP_GT:
        return x > y;
      default:
        return x >= y;
    }
  }
  return test(op, threeWay(asInt(a), asInt(b)));
}

/** The list, tuple and set arms of `compareBool` (PyOps.java:628-645). */
function compare_containers(op: number, a: unknown, b: unknown, depth: number): boolean | undefined {
  if (a instanceof PyList && b instanceof PyList) return seqCompare(op, a.items.slice(), b.items.slice(), depth);
  if (a instanceof PyTuple && b instanceof PyTuple) return seqCompare(op, a.items, b.items, depth);
  if (a instanceof PySet && b instanceof PySet) return compare_sets(op, a, b);
  return undefined;
}

/** The order of sets is inclusion: a < b is "a is a proper subset of b" (PyOps.java:632-645). */
function compare_sets(op: number, x: PySet, y: PySet): boolean {
  switch (op) {
    case Op.CMP_LT:
      return x.size() < y.size() && PySet.isSubset(x, y);
    case Op.CMP_LE:
      return PySet.isSubset(x, y);
    case Op.CMP_GT:
      return x.size() > y.size() && PySet.isSubset(y, x);
    default:
      return PySet.isSubset(y, x);
  }
}

/** The user-class arm of `compareBool`, then its TypeError (PyOps.java:646-652). */
function compare_user(op: number, a: unknown, b: unknown): boolean {
  if (a instanceof PyInstance || b instanceof PyInstance) {
    const r = orderUser(op, a, b);
    if (r !== PyNotImplemented.INSTANCE) return isTrue(r);
  }
  throw PyOps.err(
    Types.TYPE_ERROR,
    `'${CMP_SYMBOLS[op]}' not supported between instances of '${PyOps.typeName(a)}' and '${PyOps.typeName(b)}'`,
  );
}

/**
 * &lt;, &lt;=, &gt; and &gt;= between objects of classes of the program, as
 * CPython does: the method of the left operand (a.__lt__(b)), then, if it is
 * missing or returns NotImplemented, the reflected method of the right one
 * (b.__gt__(a)). Returns NotImplemented when neither answers, and the caller
 * raises the TypeError. There is no __eq__, so == and != stay identity.
 *
 * @see sanskrit/PyOps.java:664-672 at b066ee08c
 */
function orderUser(op: number, a: unknown, b: unknown): unknown {
  const r = callOrder(a, ORDER_METHODS[op] as string, b);
  if (r !== PyNotImplemented.INSTANCE) return r;
  // the reflected operator: a < b is b > a, a <= b is b >= a
  const reflected =
    op === Op.CMP_LT ? Op.CMP_GT : op === Op.CMP_GT ? Op.CMP_LT : op === Op.CMP_LE ? Op.CMP_GE : Op.CMP_LE;
  return callOrder(b, ORDER_METHODS[reflected] as string, a);
}

/**
 * The special method `method` of the instance `self` run on `other`, or
 * NotImplemented. A class of the program has its interpreter from
 * `BUILD_CLASS` (`type.interp`).
 *
 * @see sanskrit/PyOps.java:674-682 at b066ee08c
 */
function callOrder(self: unknown, method: string, other: unknown): unknown {
  if (self instanceof PyInstance) {
    const fn = self.type.lookup(method);
    if (fn !== undefined) return interpOf(self.type).call(fn, self, other);
  }
  return PyNotImplemented.INSTANCE;
}

/** @see sanskrit/PyOps.java:684-692 at b066ee08c */
function seqCompare(op: number, x: unknown[], y: unknown[], depth: number): boolean {
  if (depth > MAX_NESTING) throw PyOps.err(Types.RECURSION_ERROR, RECURSION_EXCEEDED_IN_COMPARISON);
  const n = Math.min(x.length, y.length);
  for (let i = 0; i < n; i++) {
    if (x[i] !== y[i] && !eqDepth(x[i], y[i], depth + 1)) return compareBool(op, x[i], y[i], depth + 1);
  }
  return test(op, threeWay(x.length, y.length));
}

/**
 * Three-way comparison for sorting, min and max: uses only the "less than"
 * relation.
 *
 * @see sanskrit/PyOps.java:695-705 at b066ee08c
 */
export function order(a: unknown, b: unknown): number {
  if (typeof a === 'number' && typeof b === 'number') return threeWay(a, b);
  if (PyStr.is(a) && PyStr.is(b)) return compareStrings(PyStr.text(a), PyStr.text(b));
  if (compareBool(Op.CMP_LT, a, b, 0)) return -1;
  if (compareBool(Op.CMP_LT, b, a, 0)) return 1;
  return 0;
}

/**
 * `item in container`.
 *
 * @see sanskrit/PyOps.java:707-754 at b066ee08c
 */
export function contains(container: unknown, item: unknown): boolean {
  if (PyStr.is(container)) {
    if (!PyStr.is(item)) {
      throw PyOps.err(Types.TYPE_ERROR, `'in <string>' requires string as left operand, not ${PyOps.typeName(item)}`);
    }
    return PyStr.text(container).includes(PyStr.text(item));
  }
  if (container instanceof PyList) return container.items.some((x) => eqItem(x, item));
  if (container instanceof PyTuple) return container.items.some((x) => eqItem(x, item));
  if (container instanceof PyDict) return container.containsKey(item);
  if (container instanceof PySet) return container.contains(item);
  if (container instanceof PyRange) return contains_range(container, item);
  if (container instanceof PyView) return contains_view(container, item);
  throw PyOps.err(Types.TYPE_ERROR, `argument of type '${PyOps.typeName(container)}' is not iterable`);
}

/** The range arm of `contains` (PyOps.java:735-748). */
function contains_range(r: PyRange, item: unknown): boolean {
  if (!isNum(item)) return false;
  const d = asDouble(item);
  if (d !== rint(d)) return false;
  const v = Math.trunc(d);
  if (r.step > 0 ? v < r.start || v >= r.stop : v > r.start || v <= r.stop) return false;
  return (v - r.start) % r.step === 0;
}

/** The view arm of `contains` (PyOps.java:749-754). */
function contains_view(v: PyView, item: unknown): boolean {
  if (v.kind === PyView.KEYS) return v.dict.containsKey(item);
  const it = v.iterator();
  for (let x = it.next(); x !== undefined; x = it.next()) if (eqItem(x, item)) return true;
  return false;
}
