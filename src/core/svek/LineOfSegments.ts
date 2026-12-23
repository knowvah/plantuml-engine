/**
 * LineOfSegments: overlapping segments pushed right until they abut, then the whole set centred on its original mean.
 * `SvekNode#fixOverlap` spreads the qualifier boxes of one side of a node with it.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/LineOfSegments.java:42-126
 */
import { IllegalArgumentException } from '../real/AbstractReal.js';

/** Mutable by contract: `push` moves it. @see LineOfSegments.java:44-73 */
class Segment {
  readonly idx: number;
  middle: number;
  readonly halfSize: number;

  constructor(idx: number, x1: number, x2: number) {
    this.idx = idx;
    this.middle = (x1 + x2) / 2;
    this.halfSize = (x2 - x1) / 2;
  }

  /** @see LineOfSegments.java:60-68 */
  overlap(other: Segment): number {
    const distance = other.middle - this.middle;
    if (distance < 0) throw new IllegalArgumentException('IllegalArgumentException: Segment#overlap');
    const diff = distance - this.halfSize - other.halfSize;
    if (diff > 0) return 0;
    return -diff;
  }

  /** @see LineOfSegments.java:70-72 */
  push(delta: number): void {
    this.middle += delta;
  }
}

/** @see LineOfSegments.java:42 */
export class LineOfSegments {
  private readonly all: Segment[] = [];

  /** @see LineOfSegments.java:77-79 */
  addSegment(x1: number, x2: number): void {
    this.all.push(new Segment(this.all.length, x1, x2));
  }

  /** @see LineOfSegments.java:81-87 */
  getMean(): number {
    let sum = 0;
    for (const seg of this.all) sum += seg.middle;
    return sum / this.all.length;
  }

  /** `Collections.sort` is stable, as `Array#sort` is. @see LineOfSegments.java:89-96 */
  private solveOverlapsInternal(): void {
    if (this.all.length < 2) return;
    this.all.sort((a, b) => a.middle - b.middle);
    for (let i = 0; i < this.all.length; i++) if (!this.oneLoop()) return;
  }

  /** Fixes the right-most overlapping pair only. @see LineOfSegments.java:98-111 */
  private oneLoop(): boolean {
    for (let i = this.all.length - 2; i >= 0; i--) {
      const overlap = this.all[i]!.overlap(this.all[i + 1]!);
      if (overlap > 0) {
        for (let k = i + 1; k < this.all.length; k++) this.all[k]!.push(overlap);
        return true;
      }
    }
    return false;
  }

  /** Each segment's new left end, in the order they were added. @see LineOfSegments.java:113-126 */
  solveOverlaps(): number[] {
    const mean1 = this.getMean();
    this.solveOverlapsInternal();
    const mean2 = this.getMean();
    const diff = mean1 - mean2;
    if (diff !== 0) for (const seg of this.all) seg.push(diff);
    const result = new Array<number>(this.all.length).fill(0);
    for (const seg of this.all) result[seg.idx] = seg.middle - seg.halfSize;
    return result;
  }
}
