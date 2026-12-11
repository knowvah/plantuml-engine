/**
 * double-bits.ts — port-only leaf module: the raw IEEE-754 bits of a JS number, as Java reads them with
 * `Double.doubleToRawLongBits` and fdlibm's `__HI`/`__LO`. One shared scratch view replaces the per-module (and
 * per-call) `DataView`s the interpreter, the AST dump, `FdLibm` and `BigDecimal` used to keep.
 *
 * Module-scoped mutable state: {@link SCRATCH} is written and read inside each function, which is synchronous and
 * calls nothing that could reenter, so no caller ever sees another's bits.
 *
 * @see java.lang.Double#doubleToRawLongBits(double)
 */

/** The one scratch view; see the file comment. */
const SCRATCH = new DataView(new ArrayBuffer(8));
/** The byte offset of the low 32-bit word in the big-endian view. */
const LOW_WORD_OFFSET = 4;

/** `Double.doubleToRawLongBits(d)` as a signed 64-bit `bigint` (NaN payloads and the sign of -0 kept). */
export function doubleToRawLongBits(d: number): bigint {
  SCRATCH.setFloat64(0, d);
  return SCRATCH.getBigInt64(0);
}

/** The same 64 bits read unsigned (Java `Long.toHexString` / `>>>` over them). */
export function doubleToRawBitsUnsigned(d: number): bigint {
  SCRATCH.setFloat64(0, d);
  return SCRATCH.getBigUint64(0);
}

/** The high 32 bits of a double as a signed int (fdlibm `__HI`). */
export function highWord(d: number): number {
  SCRATCH.setFloat64(0, d);
  return SCRATCH.getInt32(0);
}

/** The low 32 bits of a double as a signed int (fdlibm `__LO`, FdLibm.java:85-88). */
export function lowWord(d: number): number {
  SCRATCH.setFloat64(0, d);
  return SCRATCH.getInt32(LOW_WORD_OFFSET);
}

/** `d` with its high word replaced by `h`, the low word kept (fdlibm `__HI(x, high)`, FdLibm.java:112-116). */
export function withHighWord(d: number, h: number): number {
  SCRATCH.setFloat64(0, d);
  SCRATCH.setInt32(0, h);
  return SCRATCH.getFloat64(0);
}

/** `d` with its low word replaced by `l`, the high word kept (fdlibm `__LO(x, low)`, FdLibm.java:94-98). */
export function withLowWord(d: number, l: number): number {
  SCRATCH.setFloat64(0, d);
  SCRATCH.setInt32(LOW_WORD_OFFSET, l);
  return SCRATCH.getFloat64(0);
}

/** The double whose high word is `h` and whose low word is 0 (fdlibm `__HI(x) = h` on a fresh `x`). */
export function fromHighWord(h: number): number {
  SCRATCH.setInt32(0, h);
  SCRATCH.setInt32(LOW_WORD_OFFSET, 0);
  return SCRATCH.getFloat64(0);
}

/** Whether the sign bit of `d` is set: true for -0 and for a NaN whose sign bit is set. */
export function signBit(d: number): boolean {
  return highWord(d) < 0;
}
