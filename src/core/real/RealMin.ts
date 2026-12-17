import { AbstractReal, UnsupportedOperationException } from './AbstractReal.js';
import type { Real } from './Real.js';
import { RealDelta } from './RealDelta.js';
import { RealMax } from './RealMax.js';

/**
 * `RealMin` — the minimum of several {@link Real}s, cached once computed.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/real/RealMin.java:42-91
 */
export class RealMin extends AbstractReal {
  private readonly all: Real[] = [];
  /** `RealMin.java:51` `cache = Double.MAX_VALUE` (the "not computed" sentinel). */
  private cache = Number.MAX_VALUE;

  /** `RealMin.java:46-49`. */
  constructor(reals: readonly Real[]) {
    super(RealMax.line(reals));
    this.all.push(...reals);
  }

  /** No counterpart at the pin: upstream `da5bc43bf00` removed the debug names. */
  getName(): string {
    return `min ${String(this.all.length)}`;
  }

  /** `RealMin.java:53-67`. */
  getCurrentValueInternal(): number {
    if (this.cache !== Number.MAX_VALUE) return this.cache;
    let result = (this.all[0] as Real).getCurrentValue();
    for (let i = 1; i < this.all.length; i++) {
      const v = (this.all[i] as Real).getCurrentValue();
      if (v < result) result = v;
    }
    this.cache = result;
    return result;
  }

  /** `RealMin.java:69-71`. */
  addFixed(delta: number): Real {
    return new RealDelta(this, delta);
  }

  /** `RealMin.java:73-75`. */
  addAtLeast(delta: number): Real {
    void delta;
    throw new UnsupportedOperationException();
  }

  /** `RealMin.java:77-81`. */
  ensureBiggerThan(other: Real): void {
    for (const r of this.all) r.ensureBiggerThan(other);
  }

  /** `RealMin.java:83-85`. */
  size(): number {
    return this.all.length;
  }

  /** `RealMin.java:87-89`. */
  printCreationStackTrace(): void {
    throw new UnsupportedOperationException();
  }
}
