/**
 * PyOps part 4: iteration. `isIterable`, `getIter`, `toArrayList` and `extend`.
 * Free functions; `PyOps` holds them as statics.
 *
 * @see sanskrit/PyOps.java:126-134, 958-1002 at b066ee08c
 */
import { checkList } from './PyOps-numbers.js';
import { ArrayIter, DictIter, ListIter, RangeIter, StrIter } from './PyIter.js';
import type { PyIter } from './PyIter.js';
import type { Interp } from './Interp.js';
import { Memory } from './Memory.js';
import { PyDict } from './PyDict.js';
import { PyList } from './PyList.js';
import { PyOps } from './PyOps.js';
import { PyRange } from './PyRange.js';
import { PySet, SetIter } from './PySet.js';
import { PyStr } from './PyStr.js';
import { PyTuple } from './PyTuple.js';
import { PyView } from './PyView.js';
import { Types } from './Types.js';
import { RANGE_TOO_LARGE, SEQUENCE_TOO_LARGE } from './limit-messages.js';

/**
 * `list.extend(v)`, `l += v` and `[*v]`: the limit, the work and the memory.
 *
 * @see sanskrit/PyOps.java:127-133 at b066ee08c
 */
export function extend(interp: Interp, items: unknown[], v: unknown): void {
  const src = toArrayList(v);
  checkList(items.length + src.length);
  interp.work(src.length);
  interp.allocated(Memory.SLOT * src.length);
  for (const x of src) items.push(x);
}

/**
 * True for what `getIter` accepts. `PyIter` is an interface in the port: an
 * object with a `next` method is the Java `instanceof PyIter`.
 *
 * @see sanskrit/PyOps.java:957-961 at b066ee08c
 */
export function isIterable(o: unknown): boolean {
  return (
    o instanceof PyList ||
    o instanceof PyTuple ||
    PyStr.is(o) ||
    o instanceof PyRange ||
    o instanceof PyDict ||
    o instanceof PySet ||
    o instanceof PyView ||
    isPyIter(o)
  );
}

/** Java `o instanceof PyIter`. */
function isPyIter(o: unknown): o is PyIter {
  return typeof o === 'object' && o !== null && typeof (o as { next?: unknown }).next === 'function';
}

/** @see sanskrit/PyOps.java:963-983 at b066ee08c */
export function getIter(o: unknown): PyIter {
  if (o instanceof PyList) return new ListIter(o);
  if (o instanceof PyTuple) return new ArrayIter(o.items);
  if (o instanceof PyStr) return new StrIter(o.s, true);
  if (typeof o === 'string') return new StrIter(o);
  if (o instanceof PyRange) return new RangeIter(o);
  if (o instanceof PyDict) return new DictIter(o);
  if (o instanceof PySet) return new SetIter(o);
  if (o instanceof PyView) return o.iterator();
  if (isPyIter(o)) return o;
  throw PyOps.err(Types.TYPE_ERROR, `'${PyOps.typeName(o)}' object is not iterable`);
}

/**
 * The items of an iterable, in a new array.
 *
 * @see sanskrit/PyOps.java:985-1002 at b066ee08c
 */
export function toArrayList(o: unknown): unknown[] {
  if (o instanceof PyList) return o.items.slice();
  if (o instanceof PyTuple) return o.items.slice();
  if (o instanceof PyRange && o.longLength() > PyOps.MAX_LIST) throw PyOps.err(Types.MEMORY_ERROR, RANGE_TOO_LARGE);
  const r: unknown[] = [];
  const it = getIter(o);
  for (let x = it.next(); x !== undefined; x = it.next()) {
    r.push(x);
    if (r.length > PyOps.MAX_LIST) throw PyOps.err(Types.MEMORY_ERROR, SEQUENCE_TOO_LARGE);
  }
  return r;
}
