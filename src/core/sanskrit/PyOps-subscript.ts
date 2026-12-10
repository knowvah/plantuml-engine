/**
 * PyOps part 3: subscripts. `getitem`, `setitem` and `delitem` of lists,
 * tuples, dicts, strs and ranges, the slices they take, and `len`. Free
 * functions; `PyOps` holds them as statics.
 *
 * @see sanskrit/PyOps.java:756-957 at b066ee08c
 */
import { asIndex, checkList } from './PyOps-numbers.js';
import { toArrayList } from './PyOps-iter.js';
import { PyDict } from './PyDict.js';
import { PyError } from './PyError.js';
import { PyException } from './PyException.js';
import { PyInt } from './PyInt.js';
import { PyList } from './PyList.js';
import { PyNone } from './PyNone.js';
import { PyOps } from './PyOps.js';
import { PyRange } from './PyRange.js';
import { PySet } from './PySet.js';
import { PySlice } from './PySlice.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { PyView } from './PyView.js';
import { Types } from './Types.js';

/**
 * `i` counted from the end when negative; IndexError when out of range.
 *
 * @see sanskrit/PyOps.java:758-764 at b066ee08c
 */
export function normIndex(i: number, len: number, what: string): number {
  if (i < 0) i += len;
  if (i < 0 || i >= len) throw PyOps.err(Types.INDEX_ERROR, `${what} index out of range`);
  return i;
}

/** A resolved slice: start, count, step (Java's `int[3]` of `sliceRange`). */
export type SliceRange = [start: number, count: number, step: number];

/**
 * Resolves a slice against a length: `out` = {start, count, step}.
 *
 * @see sanskrit/PyOps.java:766-790 at b066ee08c
 */
export function sliceRange(s: PySlice, len: number, out: SliceRange): void {
  let step = 1;
  if (s.step !== PyNone.NONE) {
    step = asIndex(s.step);
    if (step === 0) throw PyOps.err(Types.VALUE_ERROR, 'slice step cannot be zero');
  }
  const [start, stop] = step > 0 ? sliceBoundsUp(s, len) : sliceBoundsDown(s, len);
  let count: number;
  if (step > 0) count = stop > start ? Math.trunc((stop - start + step - 1) / step) : 0;
  else count = start > stop ? Math.trunc((start - stop + -step - 1) / -step) : 0;
  out[0] = start;
  out[1] = count;
  out[2] = step;
}

/** The start and stop of a slice of a positive step (PyOps.java:775-777). */
function sliceBoundsUp(s: PySlice, len: number): [number, number] {
  const start = s.lower === PyNone.NONE ? 0 : clampIndex(asIndex(s.lower), len, 0, len);
  const stop = s.upper === PyNone.NONE ? len : clampIndex(asIndex(s.upper), len, 0, len);
  return [start, stop];
}

/** The start and stop of a slice of a negative step (PyOps.java:778-781). */
function sliceBoundsDown(s: PySlice, len: number): [number, number] {
  const start = s.lower === PyNone.NONE ? len - 1 : clampIndex(asIndex(s.lower), len, -1, len - 1);
  const stop = s.upper === PyNone.NONE ? -1 : clampIndex(asIndex(s.upper), len, -1, len - 1);
  return [start, stop];
}

/** @see sanskrit/PyOps.java:792-801 at b066ee08c */
function clampIndex(i: number, len: number, lo: number, hi: number): number {
  let v = i;
  if (v < 0) v += len;
  if (v < lo) v = lo;
  if (v > hi) v = hi;
  return v;
}

/** The slice `s` of a sequence of `len` items, resolved (the `new int[3]` of each Java arm). */
function resolve(s: PySlice, len: number): SliceRange {
  const r: SliceRange = [0, 0, 0];
  sliceRange(s, len, r);
  return r;
}

/** The items a resolved slice `r` picks from `a`, in order. */
function pick(a: readonly unknown[], r: Readonly<SliceRange>): unknown[] {
  const out: unknown[] = new Array<unknown>(r[1]);
  for (let k = 0, p = r[0]; k < r[1]; k++, p += r[2]) out[k] = a[p];
  return out;
}

/** @see sanskrit/PyOps.java:803-863 at b066ee08c */
export function getitem(o: unknown, idx: unknown): unknown {
  if (o instanceof PyList) return getitem_list(o, idx);
  if (o instanceof PyDict) return getitem_dict(o, idx);
  if (PyStr.is(o)) return (o instanceof PyStr ? o : PyStr.of(o)).getitem(idx);
  if (o instanceof PyTuple) return getitem_tuple(o, idx);
  if (o instanceof PyRange) return getitem_range(o, idx);
  throw PyOps.err(Types.TYPE_ERROR, `'${PyOps.typeName(o)}' object is not subscriptable`);
}

/** The list arm of `getitem` (PyOps.java:804-824). */
function getitem_list(o: PyList, idx: unknown): unknown {
  const l = o.items;
  if (typeof idx === 'number') {
    let i = idx;
    if (i < 0) i += l.length;
    if (i < 0 || i >= l.length) throw PyOps.err(Types.INDEX_ERROR, 'list index out of range');
    return l[i];
  }
  if (idx instanceof PySlice) return new PyList(pick(l, resolve(idx, l.length)));
  return l[normIndex(asIndex(idx), l.length, 'list')];
}

/** The dict arm of `getitem`: a missing key is KeyError(key) (PyOps.java:825-830). */
function getitem_dict(o: PyDict, idx: unknown): unknown {
  const v = o.get(idx);
  if (v === undefined) throw new PyError(new PyException(Types.KEY_ERROR, [idx]));
  return v;
}

/** The tuple arm of `getitem` (PyOps.java:835-846). */
function getitem_tuple(o: PyTuple, idx: unknown): unknown {
  const t = o.items;
  if (idx instanceof PySlice) return new PyTuple(pick(t, resolve(idx, t.length)));
  return t[normIndex(asIndex(idx), t.length, 'tuple')];
}

/** The range arm of `getitem` (PyOps.java:847-862). */
function getitem_range(rg: PyRange, idx: unknown): unknown {
  if (idx instanceof PySlice) return sliceOfRange(rg, resolve(idx, rg.length()));
  // the length may be above the largest int: the index is not
  const len = rg.longLength();
  let i = asIndex(idx);
  if (i < 0) i += len;
  if (i < 0 || i >= len) throw PyOps.err(Types.INDEX_ERROR, 'range object index out of range');
  return rg.get(i);
}

/** @see sanskrit/PyOps.java:865-870 at b066ee08c */
function sliceOfRange(rg: PyRange, r: Readonly<SliceRange>): PyRange {
  // Code review: newStep/newStop use JS doubles where Java uses long; products may exceed 2^53 but PyInt.check rejects
  // any value outside int range, so the result is unchanged. Revisit if PyInt's int bound is ever widened past 2^31.
  const newStep = rg.step * r[2];
  const newStart = rg.start + r[0] * rg.step;
  const newStop = newStart + newStep * r[1];
  return new PyRange(PyInt.check(newStart), PyInt.check(newStop), PyInt.check(newStep));
}

/**
 * Replaces `count` items of `items` from `start` by `src`, in place (Java
 * `subList(start, start + count).clear()` then `addAll(start, src)`); a loop
 * rather than `splice(...src)`, which a large `src` would overflow.
 */
function replaceRange(items: unknown[], start: number, count: number, src: readonly unknown[]): void {
  const tail = items.slice(start + count);
  items.length = start;
  for (const x of src) items.push(x);
  for (const x of tail) items.push(x);
}

/** @see sanskrit/PyOps.java:872-901 at b066ee08c */
export function setitem(o: unknown, idx: unknown, v: unknown): void {
  if (o instanceof PyList) {
    if (idx instanceof PySlice) setitem_slice(o.items, idx, v);
    else o.items[normIndex(asIndex(idx), o.items.length, 'list assignment')] = v;
    return;
  }
  if (o instanceof PyDict) {
    o.put(idx, v);
    return;
  }
  throw PyOps.err(Types.TYPE_ERROR, `'${PyOps.typeName(o)}' object does not support item assignment`);
}

/** `l[a:b:c] = v` (PyOps.java:876-893). */
function setitem_slice(l: unknown[], idx: PySlice, v: unknown): void {
  const [start, count, step] = resolve(idx, l.length);
  const src = toArrayList(v);
  if (step === 1) {
    checkList(l.length - count + src.length);
    replaceRange(l, start, count, src);
    return;
  }
  if (src.length !== count) {
    throw PyOps.err(
      Types.VALUE_ERROR,
      `attempt to assign sequence of size ${src.length} to extended slice of size ${count}`,
    );
  }
  for (let k = 0, p = start; k < count; k++, p += step) l[p] = src[k];
}

/**
 * Charges no work, as PyOps.java:903-933 charges none (unlike slice assignment).
 * Maintainer ruling 2026-12-10 (#214 review): mirror the jar.
 *
 * @see sanskrit/PyOps.java:903-933 at b066ee08c
 */
export function delitem(o: unknown, idx: unknown): void {
  if (o instanceof PyList) {
    if (idx instanceof PySlice) delitem_slice(o.items, idx);
    else o.items.splice(normIndex(asIndex(idx), o.items.length, 'list assignment'), 1);
    return;
  }
  if (o instanceof PyDict) {
    if (o.remove(idx) === undefined) throw new PyError(new PyException(Types.KEY_ERROR, [idx]));
    return;
  }
  throw PyOps.err(Types.TYPE_ERROR, `'${PyOps.typeName(o)}' object doesn't support item deletion`);
}

/** `del l[a:b:c]` (PyOps.java:907-923). */
function delitem_slice(l: unknown[], idx: PySlice): void {
  const [start, count, step] = resolve(idx, l.length);
  if (step === 1) {
    replaceRange(l, start, count, []);
    return;
  }
  const kill: boolean[] = new Array<boolean>(l.length).fill(false);
  for (let k = 0, p = start; k < count; k++, p += step) kill[p] = true;
  const keep: unknown[] = [];
  for (let i = 0; i < kill.length; i++) if (!kill[i]) keep.push(l[i]);
  replaceRange(l, 0, l.length, keep);
}

/** @see sanskrit/PyOps.java:935-953 at b066ee08c */
export function len(o: unknown): number {
  if (PyStr.is(o)) return (o instanceof PyStr ? o : PyStr.of(o)).length();
  if (o instanceof PyList) return o.items.length;
  if (o instanceof PyTuple) return o.items.length;
  if (o instanceof PyDict) return o.size();
  if (o instanceof PySet) return o.size();
  if (o instanceof PyRange) return o.length();
  if (o instanceof PyView) return o.dict.size();
  throw PyOps.err(Types.TYPE_ERROR, `object of type '${PyOps.typeName(o)}' has no len()`);
}
