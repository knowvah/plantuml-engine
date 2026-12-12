/**
 * `range(start, stop, step)`, all 32-bit.
 *
 * @see sanskrit/PyRange.java:4-33 at b066ee08c
 */
import { PyInt } from './PyInt.js';
import { INT_MAX } from './int-bounds.js';

export class PyRange {
  constructor(
    readonly start: number,
    readonly stop: number,
    readonly step: number,
  ) {}

  /**
   * The length as an int: `OverflowError` if it does not fit (CPython has no
   * such limit).
   *
   * @see sanskrit/PyRange.java:13-19 at b066ee08c
   */
  length(): number {
    const n = this.longLength();
    if (n > INT_MAX) throw PyInt.overflow();
    return n;
  }

  /**
   * The length as a Java `long`. Every term is below 2^33 (int32 operands),
   * so double arithmetic is exact (D5), and Java's `long` division of two
   * non-negative values is `Math.trunc`.
   *
   * @see sanskrit/PyRange.java:21-28 at b066ee08c
   */
  longLength(): number {
    if (this.step > 0) {
      return this.stop > this.start ? Math.trunc((this.stop - this.start + this.step - 1) / this.step) : 0;
    }
    return this.start > this.stop ? Math.trunc((this.start - this.stop + -this.step - 1) / -this.step) : 0;
  }

  /**
   * Element `i` (a Java `long` index): `(int)(start + i * step)`. Exact while
   * `i * step` stays below 2^53, which holds for every `i` below the length
   * (the product is at most the span of the range plus one step, below 2^33);
   * a larger `i` goes through `bigint` so the 32-bit wrap matches Java's.
   *
   * @see sanskrit/PyRange.java:30-32 at b066ee08c
   */
  get(i: number): number {
    const v = this.start + i * this.step;
    if (Number.isSafeInteger(v) && Number.isSafeInteger(i * this.step)) return v | 0;
    return Number(BigInt.asIntN(32, BigInt(this.start) + BigInt(i) * BigInt(this.step)));
  }
}
