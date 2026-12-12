/**
 * Rounding half of the `java.math.BigDecimal` subset: `MathContext`, the rounding modes `sanskrit` uses, the
 * exact `double` decomposition and `divideAndRound` (split from `BigDecimal.ts` for the 500-line limit).
 */
import { doubleToRawBitsUnsigned } from '../double-bits.js';

/**
 * The `java.math.RoundingMode` constants `sanskrit` reaches: `HALF_EVEN` (`Fmt.java:30,78,98,125`,
 * `Builtins.java:259,275`), `UP` and `DOWN` (`Fmt.java:33`), at the pin b066ee08c.
 */
export type RoundingMode = 'UP' | 'DOWN' | 'HALF_EVEN';

const IAE = 'java.lang.IllegalArgumentException';

/**
 * `java.math.MathContext(int, RoundingMode)`: a precision (0 is unlimited) and a rounding mode. Immutable.
 *
 * @see java.math.MathContext#MathContext(int, RoundingMode)
 * @see Fmt.java:30,33,98,125 (b066ee08c)
 */
export class MathContext {
  public readonly precision: number;
  public readonly roundingMode: RoundingMode;

  /** Throws `IllegalArgumentException: Digits < 0` for a negative precision, as the JDK does. */
  public constructor(precision: number, roundingMode: RoundingMode) {
    if (precision < 0) throw new Error(`${IAE}: Digits < 0`);
    this.precision = precision;
    this.roundingMode = roundingMode;
  }
}

/**
 * The `BigDecimal.divideAndRound(long, long, int, ...)` rule on `bigint`s: the quotient truncated toward zero,
 * moved one step away from zero when `mode` and the remainder say so.
 *
 * @see java.math.BigDecimal#divideAndRound
 */
export function divideAndRound(dividend: bigint, divisor: bigint, mode: RoundingMode): bigint {
  const quotient = dividend / divisor;
  const remainder = dividend % divisor;
  if (remainder === 0n) return quotient;
  const away = dividend < 0n ? quotient - 1n : quotient + 1n;
  if (mode === 'DOWN') return quotient;
  if (mode === 'UP') return away;
  const twice = 2n * (remainder < 0n ? -remainder : remainder);
  if (twice !== divisor) return twice > divisor ? away : quotient;
  return quotient % 2n === 0n ? quotient : away;
}

const SIGNIFICAND_BITS = 52;
const EXPONENT_MASK = 0x7ffn;
const EXPONENT_BIAS_SHIFT = 1075;
const SIGNIFICAND_BITS_BIG = BigInt(SIGNIFICAND_BITS);
const SIGNIFICAND_MASK = (1n << SIGNIFICAND_BITS_BIG) - 1n;
const IMPLICIT_BIT = 1n << SIGNIFICAND_BITS_BIG;
const SIGN_SHIFT = 63n;

/**
 * `BigDecimal(double, MathContext)`'s decomposition: sign, exponent and significand from the IEEE-754 bits
 * (subnormals have no implicit bit), trailing zero bits stripped, then `significand * 5^-e` at scale `-e`
 * for a negative binary exponent `e`, or `significand * 2^e` at scale 0.
 *
 * @see java.math.BigDecimal#BigDecimal(double, MathContext)
 */
export function decomposeDouble(d: number): { readonly unscaled: bigint; readonly scale: number } {
  const bits = doubleToRawBitsUnsigned(d);
  const biased = (bits >> SIGNIFICAND_BITS_BIG) & EXPONENT_MASK;
  let significand = bits & SIGNIFICAND_MASK;
  significand = biased === 0n ? significand << 1n : significand | IMPLICIT_BIT;
  const sign = bits >> SIGN_SHIFT === 1n ? -1n : 1n;
  if (significand === 0n) return { unscaled: 0n, scale: 0 };
  let exponent = Number(biased) - EXPONENT_BIAS_SHIFT;
  while ((significand & 1n) === 0n) {
    significand >>= 1n;
    exponent++;
  }
  if (exponent >= 0) return { unscaled: sign * significand * (1n << BigInt(exponent)), scale: 0 };
  return { unscaled: sign * significand * 5n ** BigInt(-exponent), scale: -exponent };
}
