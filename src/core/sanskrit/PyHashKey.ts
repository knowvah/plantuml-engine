/**
 * The key of a dict for an instance of a native class that has `__hash__` and
 * `__eq__` (datetime.date...): two keys are the same if the hashes are and
 * the instances are equal, as in CPython. The entry of the dict keeps the
 * instance itself, so the keys and the items come back as they were given.
 *
 * @see sanskrit/PyHashKey.java:9-30 at b066ee08c
 */
import type { JavaObject } from './java-object.js';
import type { PyInstance } from './PyInstance.js';
import { PyOps } from './PyOps.js';
import { Types } from './Types.js';

export class PyHashKey implements JavaObject {
  private readonly hash: number;

  /** @see sanskrit/PyHashKey.java:13-19 at b066ee08c */
  constructor(readonly instance: PyInstance) {
    const h = PyOps.callNative(instance, '__hash__');
    if (typeof h !== 'number') throw PyOps.err(Types.TYPE_ERROR, '__hash__ method should return an integer');
    this.hash = h;
  }

  /** @see sanskrit/PyHashKey.java:21-24 at b066ee08c */
  hashCode(): number {
    return this.hash;
  }

  /** @see sanskrit/PyHashKey.java:26-29 at b066ee08c */
  equals(o: unknown): boolean {
    return o instanceof PyHashKey && PyOps.eq(this.instance, o.instance);
  }
}
