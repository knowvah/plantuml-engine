/**
 * `java.util.Random`, reproduced bit-for-bit.
 *
 * @see https://docs.oracle.com/javase/8/docs/api/java/util/Random.html
 *
 * Not a general-purpose RNG and not a convenience wrapper around
 * `Math.random`: the handwritten renderer seeds a single
 * `new Random(424242L)` (`UGraphicHandwritten.java:54`) and every jiggled
 * point consumes one `nextDouble()` from it, so the jar's output is a pure
 * function of this sequence. An approximation reproduces nothing.
 *
 * The state is a 48-bit integer, which exceeds what a JS `number` holds
 * exactly, so it is kept in a `BigInt`. That is a deliberate correctness
 * choice over speed — the alternative (splitting into 24-bit halves) is
 * faster and far easier to get subtly wrong.
 *
 * Java's specification, transcribed:
 *
 *   seed        = (seed ^ 0x5DEECE66D) & ((1 << 48) - 1)
 *   next(bits)  : seed = (seed * 0x5DEECE66D + 0xB) & ((1 << 48) - 1)
 *                 return (int)(seed >>> (48 - bits))
 *   nextDouble(): (((long) next(26) << 27) + next(27)) * 2^-53
 */

const MULTIPLIER = 0x5deece66dn;
const ADDEND = 0xbn;
const MASK = (1n << 48n) - 1n;

/** `1.0 / (1L << 53)`, the scale `nextDouble` applies. */
const DOUBLE_UNIT = 2 ** -53;

export class JavaRandom {
  private seed: bigint;

  constructor(seed: number | bigint) {
    this.seed = (BigInt(seed) ^ MULTIPLIER) & MASK;
  }

  /** `protected int next(int bits)` — the shared step every method builds on. */
  private next(bits: number): number {
    this.seed = (this.seed * MULTIPLIER + ADDEND) & MASK;
    // `>>> (48 - bits)` then narrowed to a SIGNED 32-bit int, which is what
    // `(int)` does in Java. `next(26)`/`next(27)` never set the sign bit, so
    // the narrowing is invisible here — done anyway so this stays a faithful
    // `next`, usable by a future `nextInt`.
    return Number(BigInt.asIntN(32, this.seed >> BigInt(48 - bits)));
  }

  /** `public long nextLong()`: `((long) next(32) << 32) + next(32)`, wrapped
   *  to a signed 64-bit value as Java's `long` arithmetic does. */
  nextLong(): bigint {
    const high = BigInt(this.next(32));
    return BigInt.asIntN(64, (high << 32n) + BigInt(this.next(32)));
  }

  /** `public double nextDouble()`. */
  nextDouble(): number {
    return (this.next(26) * 2 ** 27 + this.next(27)) * DOUBLE_UNIT;
  }

  /**
   * `public int nextInt(int bound)`: the legacy algorithm of `java.util.Random` (JDK 17+ keeps it for `Random`
   * itself): a power-of-two bound takes the high bits, any other bound rejects the draws that would bias the
   * modulus (`u - r + m < 0` is the Java `int` overflow test, written here with the explicit int32 wrap).
   * Used by `%random` / `puml.random` under an injected seed (`RandomFunction.java:62,65-67`).
   *
   * Precondition: `bound` is a Java `int`, an integer from 1 to 2^31 - 1. A bound of 0 or less throws, as Java's
   * `IllegalArgumentException("bound must be positive")` does; a bound above 2^31 - 1 or a fraction is not an `int`
   * (`bound & m` wraps it to int32) and gives no meaningful draw.
   */
  nextInt(bound: number): number {
    if (bound <= 0) throw new Error('bound must be positive');
    let r = this.next(31);
    const m = bound - 1;
    // Java's (int) ((bound * (long) r) >> 31): bound is a power of two, so the division is exact in a double
    if ((bound & m) === 0) return Math.floor(r / (2 ** 31 / bound));
    for (let u = r; ((u - (r = u % bound) + m) | 0) < 0; u = this.next(31));
    return r;
  }
}
