/**
 * int-bounds.ts — port-only leaf module (no imports, so any module may import it at load without a cycle): the
 * `Integer.MAX_VALUE` and `Character.MAX_CODE_POINT` that sanskrit modules used to declare under several names, and
 * the "takes N arguments" text the two argument-count checks share.
 */

/** `Integer.MAX_VALUE` (also the "no upper bound" of an argument count and the "no limit" count of `replace`). */
export const INT_MAX = 2147483647;

/** `Character.MAX_CODE_POINT` (Java's `0x10FFFF` in `chr`, `%c`, `{:c}` and the `\U` escape). */
export const MAX_CODE_POINT = 0x10ffff;

/**
 * The `exactly N` / `at least N` / `from N to M` part of a "takes ... arguments" TypeError.
 *
 * @see sanskrit/Methods.java:104-105 at b066ee08c
 * @see sanskrit/Builtins.java:93-94 at b066ee08c
 */
export function arityExpectation(min: number, max: number): string {
  if (min === max) return `exactly ${min}`;
  return max === INT_MAX ? `at least ${min}` : `from ${min} to ${max}`;
}
