import { javaDoubleToString } from '../java-number-format.js';
import { decomposeDouble, divideAndRound, type MathContext, type RoundingMode } from './BigDecimal-round.js';

export { MathContext, type RoundingMode } from './BigDecimal-round.js';

/**
 * The `java.math.BigDecimal` subset the timing engine reaches (timing-engine-port D3).
 * See `README.md` in this directory for the member list and its call sites.
 *
 * Representation as in the JDK: an unscaled integer (`bigint`) and an `int` scale,
 * value = unscaled * 10^-scale. Scale is observable (`toPlainString`, `toString`) and
 * ignored by `compareTo`.
 *
 * @see https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/math/BigDecimal.html
 */

const JAVA_NFE = 'java.lang.NumberFormatException';
const JAVA_AE = 'java.lang.ArithmeticException';
/**
 * `Integer.MAX_VALUE`, the bound of a scale. Declared here, not imported from `sanskrit/int-bounds.ts`: `decimal/`
 * sits below `sanskrit/` (the interpreter and the timing diagrams both use it), so it imports nothing from there.
 */
const MAX_INT = 2_147_483_647;
/** `Integer.MIN_VALUE`, the other bound of a scale. */
const MIN_INT = -MAX_INT - 1;
const MAX_LONG = (1n << 63n) - 1n;
const MIN_LONG = -(1n << 63n);
const LONG_BITS = 64;
const TEN = 10n;
const PLAIN_ADJUSTED_MIN = -6;
/** `longValueExact`'s first test: `precision() - scale > 19` digits cannot fit a long (`BigDecimal.java`). */
const LONG_DIGITS = 19;

/** `Character.isDigit` restricted to the ASCII digits the JDK's `BigDecimal(char[])` accepts for ASCII input. */
const DECIMAL_GRAMMAR = /^([+-]?)([0-9]*)(?:\.([0-9]*))?(?:[eE]([+-]?)([0-9]+))?$/;

/** `BigDecimal#precision()` of an unscaled value: its decimal digit count (1 for zero). */
function digitCount(unscaled: bigint): number {
  return (unscaled < 0n ? -unscaled : unscaled).toString().length;
}

// Code review: pow10 (10n ** scale difference) is unguarded, so a scale gap near 2^31 would spend seconds before a RangeError. Revisit if BigDecimal is given scales from untrusted input beyond the Fmt/round callers.
function pow10(n: number): bigint {
  return TEN ** BigInt(n);
}

/** `new NumberFormatException(msg)`'s `Throwable#toString`, as `ProtectedCommand` prints it (`ProtectedCommand.java:75`). */
function numberFormat(detail: string | null): Error {
  return new Error(detail === null ? JAVA_NFE : `${JAVA_NFE}: ${detail}`);
}

function arithmetic(detail: string): Error {
  return new Error(`${JAVA_AE}: ${detail}`);
}

/**
 * `BigDecimal.checkScaleNonZero(long)`: a scale outside the int range is an ArithmeticException, named by the sign
 * of the scale narrowed to an int as Java's `(int)` does (so a scale just below the range is "Underflow").
 *
 * @see java.math.BigDecimal#checkScaleNonZero(long) (JDK 21: java.base/java/math/BigDecimal.java:4789-4795)
 */
function checkScaleNonZero(val: number): number {
  const asInt = val | 0;
  if (asInt !== val) throw arithmetic(asInt > 0 ? 'Underflow' : 'Overflow');
  return asInt;
}

/**
 * Diagnose why `s` is not in `BigDecimal(char[])`'s grammar, with the JDK 21 message
 * (`BigDecimal.java` constructor `BigDecimal(char[], int, int, MathContext)`).
 */
function diagnose(s: string): Error {
  if (s.length === 0) return numberFormat(null);
  const body = s.replace(/^[+-]/, '');
  let sawPoint = false;
  let sawDigit = false;
  for (let i = 0; i < body.length; i++) {
    const c = body.charAt(i);
    if (c >= '0' && c <= '9') {
      sawDigit = true;
      continue;
    }
    if (c === '.') {
      if (sawPoint) return numberFormat('Character array contains more than one decimal point.');
      sawPoint = true;
    } else if (c === 'e' || c === 'E') {
      return sawDigit ? diagnoseExponent(body.slice(i + 1)) : numberFormat('No digits found.');
    } else {
      return numberFormat(
        `Character ${c} is neither a decimal digit number, decimal point, nor "e" notation exponential mark.`,
      );
    }
  }
  return numberFormat('No digits found.');
}

/** The text after an `e` in {@link diagnose}: `BigDecimal.java#parseExp` messages (none for a missing digit). */
function diagnoseExponent(rest: string): Error {
  const digits = rest.replace(/^[+-]/, '');
  if (digits.length === 0) return numberFormat(null);
  return numberFormat(/^[0-9]+$/.test(digits) ? 'Too many nonzero exponent digits.' : 'Not a digit.');
}

/** An unscaled value and its scale. */
export interface Parts {
  readonly unscaled: bigint;
  readonly scale: number;
}

/** The exponent of a matched `[eE][+-]?digits`, or 0; `BigDecimal(char[])` rejects one outside the int range. */
function parseExponent(sign: string | undefined, digits: string | undefined): number {
  if (digits === undefined) return 0;
  const exponent = Number((sign === '-' ? '-' : '') + digits);
  if (!Number.isSafeInteger(exponent) || Math.abs(exponent) > MAX_INT) {
    throw numberFormat('Too many nonzero exponent digits.');
  }
  return exponent;
}

/** `BigDecimal(String)`'s grammar: `[+-]? digits [. digits]? ([eE] [+-]? digits)?` with at least one mantissa digit. */
function parseDecimal(s: string): Parts {
  const m = DECIMAL_GRAMMAR.exec(s);
  const whole = m?.[2] ?? '';
  const fraction = m?.[3] ?? '';
  if (m === null || whole.length + fraction.length === 0) throw diagnose(s);
  const digits = BigInt(whole + fraction);
  const scale = fraction.length - parseExponent(m[4], m[5]);
  if (scale > MAX_INT || scale < -MAX_INT - 1) throw numberFormat(null);
  return { unscaled: m[1] === '-' ? -digits : digits, scale };
}

export class BigDecimal {
  /** `BigDecimal.ZERO`. */
  public static readonly ZERO: BigDecimal = new BigDecimal('0');

  readonly #unscaled: bigint;
  readonly #scale: number;

  /**
   * `new BigDecimal(String)`: optional sign, digits with an optional point (`.5`, `5.`), optional exponent.
   * Throws an `Error` whose message starts `java.lang.NumberFormatException` otherwise. The parts form is
   * {@link BigDecimal.#of}'s, whose scale is already an int.
   *
   * @see java.math.BigDecimal#BigDecimal(String)
   */
  public constructor(s: string | Parts) {
    const parsed = typeof s === 'string' ? parseDecimal(s) : s;
    this.#unscaled = parsed.unscaled;
    this.#scale = parsed.scale;
  }

  /**
   * `BigDecimal.valueOf(long)` (also `new BigDecimal(long)` / `new BigDecimal(int)`): scale 0.
   * `n` must be an integer in the safe range (a JS `number` stands for the Java `long`).
   *
   * @see java.math.BigDecimal#valueOf(long)
   */
  public static valueOf(n: number): BigDecimal {
    if (!Number.isSafeInteger(n)) throw new RangeError(`BigDecimal.valueOf(long): ${n} is not a safe integer`);
    return BigDecimal.#of(BigInt(n), 0);
  }

  /**
   * `BigDecimal.valueOf(double)` = `new BigDecimal(Double.toString(d))`.
   *
   * @see java.math.BigDecimal#valueOf(double)
   */
  public static valueOfDouble(d: number): BigDecimal {
    if (!Number.isFinite(d)) throw numberFormat('Infinite or NaN');
    return new BigDecimal(javaDoubleToString(d));
  }

  /**
   * `new BigDecimal(double)`: the exact binary value (`0.1` has 55 fraction digits), from the IEEE-754 bits.
   * NaN and the infinities throw `NumberFormatException: Infinite or NaN`.
   *
   * @see java.math.BigDecimal#BigDecimal(double)
   * @see Fmt.java:25,76,98,125 and MathLib.java:134 (b066ee08c)
   */
  public static fromDouble(d: number): BigDecimal {
    if (!Number.isFinite(d)) throw numberFormat('Infinite or NaN');
    const parts = decomposeDouble(d);
    return BigDecimal.#of(parts.unscaled, parts.scale);
  }

  /**
   * `BigDecimal#round(MathContext)`: drops digits beyond `mc.precision` (0 means unlimited) with
   * `mc.roundingMode`, repeating when a carry adds a digit (`9.99` to 2 digits is `10`, scale 0).
   *
   * @see java.math.BigDecimal#round(MathContext)
   * @see java.math.BigDecimal#doRound(BigDecimal, MathContext) (JDK 21: java.base/java/math/BigDecimal.java:4843,4858)
   * @see Fmt.java:30,33,98,125 (b066ee08c)
   */
  public round(mc: MathContext): BigDecimal {
    let unscaled = this.#unscaled;
    let scale = this.#scale;
    for (;;) {
      const drop = digitCount(unscaled) - mc.precision;
      if (mc.precision === 0 || drop <= 0) break;
      scale = checkScaleNonZero(scale - drop);
      unscaled = divideAndRound(unscaled, pow10(drop), mc.roundingMode);
    }
    return BigDecimal.#of(unscaled, scale);
  }

  /**
   * `BigDecimal#setScale(int, RoundingMode)`: a larger scale appends zeros, a smaller one rounds.
   *
   * @see java.math.BigDecimal#setScale(int, RoundingMode)
   * @see Fmt.java:78 and Builtins.java:259,275 (b066ee08c)
   */
  public setScale(newScale: number, mode: RoundingMode): BigDecimal {
    if (newScale >= this.#scale) return BigDecimal.#of(this.#rescaled(newScale), newScale);
    return BigDecimal.#of(divideAndRound(this.#unscaled, pow10(this.#scale - newScale), mode), newScale);
  }

  /** `BigDecimal#unscaledValue()` (a `BigInteger`, here a `bigint`). @see Fmt.java:39,99,126 (b066ee08c) */
  public unscaledValue(): bigint {
    return this.#unscaled;
  }

  /** `BigDecimal#scale()`. @see Fmt.java:40,77,99,126 (b066ee08c) */
  public scale(): number {
    return this.#scale;
  }

  /**
   * Build from parts. Every caller hands an int scale: `multiply` and `round` check theirs as the JDK does
   * ({@link BigDecimal.#checkScale}, {@link checkScaleNonZero}), `add` takes the larger of two scales, `setScale`'s
   * is an `int` parameter, `valueOf` and `fromDouble` give 0 and at most 1074.
   */
  static #of(unscaled: bigint, scale: number): BigDecimal {
    return new BigDecimal({ unscaled, scale });
  }

  /**
   * `BigDecimal#checkScale(long)`: a scale outside the int range saturates when this value is zero and is an
   * ArithmeticException otherwise, "Underflow" above the range and "Overflow" below it.
   *
   * @see java.math.BigDecimal#checkScale(long) (JDK 21: java.base/java/math/BigDecimal.java:4683-4693)
   */
  #checkScale(val: number): number {
    if ((val | 0) === val) return val;
    const asInt = val > MAX_INT ? MAX_INT : MIN_INT;
    if (this.#unscaled !== 0n) throw arithmetic(asInt > 0 ? 'Underflow' : 'Overflow');
    return asInt;
  }

  /** `BigDecimal#add(BigDecimal)`: result scale is `max(this.scale, o.scale)`. */
  public add(o: BigDecimal): BigDecimal {
    const scale = Math.max(this.#scale, o.#scale);
    return BigDecimal.#of(this.#rescaled(scale) + o.#rescaled(scale), scale);
  }

  /**
   * `BigDecimal#multiply(BigDecimal)`: result scale is the sum of the scales, checked against this value (not the
   * product: `1E-2147483647 * 0.0` is an ArithmeticException).
   *
   * @see java.math.BigDecimal#multiply(BigDecimal) (JDK 21: java.base/java/math/BigDecimal.java:1574-1575)
   */
  public multiply(o: BigDecimal): BigDecimal {
    const productScale = this.#checkScale(this.#scale + o.#scale);
    return BigDecimal.#of(this.#unscaled * o.#unscaled, productScale);
  }

  /** `BigDecimal#compareTo(BigDecimal)`: numeric, ignoring scale (`1` and `1.0` compare 0). */
  public compareTo(o: BigDecimal): number {
    const scale = Math.max(this.#scale, o.#scale);
    const a = this.#rescaled(scale);
    const b = o.#rescaled(scale);
    if (a === b) return 0;
    return a < b ? -1 : 1;
  }

  /** `BigDecimal#signum()`. */
  public signum(): -1 | 0 | 1 {
    if (this.#unscaled === 0n) return 0;
    return this.#unscaled < 0n ? -1 : 1;
  }

  /** `BigDecimal#doubleValue()`: the correctly rounded double. */
  public doubleValue(): number {
    return Number(`${this.#unscaled}e${-this.#scale}`);
  }

  /**
   * `BigDecimal#longValue()`: truncates toward zero, keeping the low 64 bits as Java's narrowing does.
   * The result is a JS `number`, exact up to 2^53.
   */
  // Code review: longValue() returns a JS number, imprecise above 2^53 although Java returns a long. Revisit if a caller passes a BigDecimal whose long value can exceed 2^53.
  public longValue(): number {
    return Number(BigInt.asIntN(LONG_BITS, this.#truncated()));
  }

  /**
   * `BigDecimal#longValueExact()`: throws `java.lang.ArithmeticException` ("Rounding necessary" on a
   * fraction, "Overflow" outside the long range).
   */
  public longValueExact(): number {
    if (this.#unscaled === 0n) return 0;
    if (this.#precision() - this.#scale > LONG_DIGITS) throw arithmetic('Overflow');
    if (this.#scale > 0 && this.#unscaled % pow10(this.#scale) !== 0n) throw arithmetic('Rounding necessary');
    const value = this.#truncated();
    if (value > MAX_LONG || value < MIN_LONG) throw arithmetic('Overflow');
    return Number(value);
  }

  /** `BigDecimal#toPlainString()`: never an exponent; keeps the scale (`2.50`). */
  public toPlainString(): string {
    if (this.#scale === 0) return this.#unscaled.toString();
    if (this.#scale < 0) {
      return this.signum() === 0 ? '0' : this.#unscaled.toString() + '0'.repeat(-this.#scale);
    }
    return this.#plainWithPoint();
  }

  /**
   * `BigDecimal#toString()` (`layoutChars(true)`): plain when `scale >= 0` and the adjusted exponent is
   * at least -6, otherwise computerized scientific notation (`1E+3`, `1.5E-7`).
   */
  public toString(): string {
    if (this.#scale === 0) return this.#unscaled.toString();
    const negative = this.#unscaled < 0n;
    const coeff = (negative ? -this.#unscaled : this.#unscaled).toString();
    const adjusted = -this.#scale + (coeff.length - 1);
    const sign = negative ? '-' : '';
    if (this.#scale >= 0 && adjusted >= PLAIN_ADJUSTED_MIN) return sign + BigDecimal.#plain(coeff, this.#scale);
    let out = sign + coeff.charAt(0);
    if (coeff.length > 1) out += '.' + coeff.slice(1);
    if (adjusted !== 0) out += 'E' + (adjusted > 0 ? '+' : '') + adjusted;
    return out;
  }

  /** `BigDecimal#precision()`: the number of digits of the unscaled value. */
  #precision(): number {
    return digitCount(this.#unscaled);
  }

  #rescaled(scale: number): bigint {
    return this.#unscaled * pow10(scale - this.#scale);
  }

  #truncated(): bigint {
    if (this.#scale <= 0) return this.#unscaled * pow10(-this.#scale);
    return this.#unscaled / pow10(this.#scale);
  }

  #plainWithPoint(): string {
    const negative = this.#unscaled < 0n;
    const coeff = (negative ? -this.#unscaled : this.#unscaled).toString();
    return (negative ? '-' : '') + BigDecimal.#plain(coeff, this.#scale);
  }

  /** Insert the decimal point `scale` digits from the right of `coeff` (`BigDecimal.java#layoutChars`). */
  static #plain(coeff: string, scale: number): string {
    const pad = scale - coeff.length;
    if (pad >= 0) return '0.' + '0'.repeat(pad) + coeff;
    return coeff.slice(0, -pad) + '.' + coeff.slice(-pad);
  }
}
