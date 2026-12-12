/**
 * utf16.ts — port-only leaf module: the UTF-16 surrogate tests of `java.lang.Character`, written once for the
 * Python interpreter (`PyStr`, `PyOps-compare`, `JsonLib-parse`) and the Python line scanner (`PythonLine`).
 *
 * @see java.lang.Character#isSurrogate(char)
 */

/** `Character.MIN_SURROGATE` (= `MIN_HIGH_SURROGATE`). */
export const MIN_SURROGATE = 0xd800;
/** `Character.MAX_HIGH_SURROGATE`. */
export const MAX_HIGH_SURROGATE = 0xdbff;
/** `Character.MIN_LOW_SURROGATE`. */
export const MIN_LOW_SURROGATE = 0xdc00;
/** `Character.MAX_SURROGATE` (= `MAX_LOW_SURROGATE`). */
export const MAX_SURROGATE = 0xdfff;
/** `Character.MIN_SUPPLEMENTARY_CODE_POINT`: the first code point outside the BMP. */
export const MIN_SUPPLEMENTARY_CODE_POINT = 0x10000;

/** `Character.isSurrogate`: true for a UTF-16 unit (or a code point) in U+D800..U+DFFF. */
export function isSurrogate(c: number): boolean {
  return c >= MIN_SURROGATE && c <= MAX_SURROGATE;
}

/** `Character.isHighSurrogate`. */
export function isHighSurrogate(c: number): boolean {
  return c >= MIN_SURROGATE && c <= MAX_HIGH_SURROGATE;
}

/** `Character.isLowSurrogate`. */
export function isLowSurrogate(c: number): boolean {
  return c >= MIN_LOW_SURROGATE && c <= MAX_SURROGATE;
}

/** `Character.toCodePoint(high, low)`. */
export function toCodePoint(high: number, low: number): number {
  return ((high - MIN_SURROGATE) << 10) + (low - MIN_LOW_SURROGATE) + MIN_SUPPLEMENTARY_CODE_POINT;
}
