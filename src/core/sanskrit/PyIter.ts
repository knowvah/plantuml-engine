/**
 * An iterator over a builtin value. {@link PyIter.next} returns `undefined`
 * (Java `null`) when it is exhausted.
 *
 * @see sanskrit/PyIter.java:6-109 at b066ee08c
 */
import { JavaIterator } from './JavaIterator.js';
import type { PyDict } from './PyDict.js';
import type { Entry } from './PyDict.js';
import type { PyList } from './PyList.js';
import { PyOps } from './PyOps.js';
import { PyStr } from './PyStr.js';
import type { PyRange } from './PyRange.js';
import { Types } from './Types.js';

export interface PyIter {
  next(): unknown;
}

/** @see sanskrit/PyIter.java:9-21 at b066ee08c */
export class ListIter implements PyIter {
  private i = 0;

  constructor(private readonly list: PyList) {}

  next(): unknown {
    return this.i < this.list.items.length ? this.list.items[this.i++] : undefined;
  }
}

/** @see sanskrit/PyIter.java:23-35 at b066ee08c */
export class ArrayIter implements PyIter {
  private i = 0;

  constructor(private readonly a: readonly unknown[]) {}

  next(): unknown {
    return this.i < this.a.length ? this.a[this.i++] : undefined;
  }
}

/** @see sanskrit/PyIter.java:37-62 at b066ee08c */
export class StrIter implements PyIter {
  private i = 0;

  /**
   * @param wrap true to give the characters as PyStr, for the iteration of a PyStr
   */
  constructor(
    private readonly s: string,
    private readonly wrap = false,
  ) {}

  next(): unknown {
    if (this.i >= this.s.length) return undefined;
    const cp = PyStr.cpAt(this.s, this.i);
    const n = PyStr.cpSize(cp);
    const r = this.s.substring(this.i, this.i + n);
    this.i += n;
    return this.wrap ? PyStr.of(r) : r;
  }
}

/**
 * `cur` is a Java `long`; it stays below 2^32 in magnitude (an int plus an
 * int step), exact in a `number`.
 *
 * @see sanskrit/PyIter.java:64-83 at b066ee08c
 */
export class RangeIter implements PyIter {
  private cur: number;
  private readonly stop: number;
  private readonly step: number;

  constructor(r: PyRange) {
    this.cur = r.start;
    this.stop = r.stop;
    this.step = r.step;
  }

  next(): unknown {
    if (this.step > 0 ? this.cur >= this.stop : this.cur <= this.stop) return undefined;
    const v = this.cur | 0;
    this.cur += this.step;
    return v;
  }
}

/** The error of a dict that changed under its iterator (PyIter.java:101,105; PyView.java:31,35). */
export const DICT_CHANGED = 'dictionary changed size during iteration';

/** @see sanskrit/PyIter.java:85-108 at b066ee08c */
export class DictIter implements PyIter {
  private readonly it: JavaIterator<Entry>;
  private readonly size: number;
  private readonly modCount: number;

  constructor(private readonly d: PyDict) {
    this.it = new JavaIterator(d.map.values());
    this.size = d.size();
    this.modCount = d.modCount;
  }

  next(): unknown {
    if (this.d.size() !== this.size) throw PyOps.err(Types.RUNTIME_ERROR, DICT_CHANGED);
    if (!this.it.hasNext()) return undefined;
    if (this.d.modCount !== this.modCount) throw PyOps.err(Types.RUNTIME_ERROR, DICT_CHANGED);
    return this.it.next().key;
  }
}
