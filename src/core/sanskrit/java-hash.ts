/**
 * java-hash.ts — the JDK `hashCode` functions the Python interpreter's dict
 * and set keys rely on (`PyDict.norm` keys are Java `String`, `Integer`,
 * `Double` and `PyTuple` values, hashed by their own `hashCode`,
 * `PyDict.java:29-75`, `PyTuple.java:20-23`, `PyStr.java:324-326`).
 *
 * Nothing here is used by Python's `hash()` builtin: `Builtins.java` never
 * calls `hashCode`.
 *
 * `javaDoubleHashCode` is the existing port in `../java-hash-set.ts`,
 * re-exported rather than duplicated.
 *
 * @see sanskrit/PyDict.java:29-75 at b066ee08c
 */
import { javaDoubleHashCode } from '../java-hash-set.js';

/**
 * `Double.hashCode(double)`: `(int)(bits ^ (bits >>> 32))` over
 * `doubleToLongBits`; `-0.0` and `0.0` differ, every NaN collapses.
 *
 * @see java.lang.Double#hashCode(double)
 */
export { javaDoubleHashCode };

/** `Boolean.hashCode(true)`. */
const BOOLEAN_TRUE_HASH = 1231;
/** `Boolean.hashCode(false)`. */
const BOOLEAN_FALSE_HASH = 1237;
/** The multiplier of `String.hashCode` and `Arrays.hashCode`. */
const HASH_MULTIPLIER = 31;

/** Strings at least this long have their hash memoised (shorter ones hash faster than a lookup costs). */
const MEMO_MIN_LENGTH = 1024;
/** The most strings the memo holds, so it retains at most this many long strings after a render. */
const MEMO_CAPACITY = 16;
/**
 * The JDK caches `String.hash` in each `String` object (`String.java` field `hash`), so rehashing a key is O(1)
 * there; a JS string has no field to cache it in, so long strings' hashes are memoised here, oldest evicted
 * first. Module-scoped mutable state: a pure memo of a pure function on a single thread, so every interleaving
 * of callers gets the value an uncached call would return; a `Map` lookup reuses the engine's own cached hash of
 * the string object.
 */
const STRING_HASH_MEMO = new Map<string, number>();

/**
 * `String.hashCode()`: `s[0]*31^(n-1) + s[1]*31^(n-2) + ... + s[n-1]` in
 * int32 arithmetic over the UTF-16 code units, as `charCodeAt` yields them.
 *
 * @see java.lang.String#hashCode()
 */
export function javaStringHashCode(s: string): number {
  if (s.length < MEMO_MIN_LENGTH) return stringHash(s);
  const memo = STRING_HASH_MEMO.get(s);
  if (memo !== undefined) return memo;
  const h = stringHash(s);
  if (STRING_HASH_MEMO.size >= MEMO_CAPACITY) {
    STRING_HASH_MEMO.delete(STRING_HASH_MEMO.keys().next().value as string);
  }
  STRING_HASH_MEMO.set(s, h);
  return h;
}

/** The hash loop of {@link javaStringHashCode}, uncached. */
function stringHash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = (Math.imul(HASH_MULTIPLIER, h) + s.charCodeAt(i)) | 0;
  }
  return h;
}

/**
 * `Integer.hashCode(int)`: the value itself.
 *
 * @see java.lang.Integer#hashCode(int)
 */
export function javaIntegerHashCode(value: number): number {
  return value | 0;
}

/**
 * `Boolean.hashCode(boolean)`: 1231 for true, 1237 for false.
 *
 * @see java.lang.Boolean#hashCode(boolean)
 */
export function javaBooleanHashCode(value: boolean): number {
  return value ? BOOLEAN_TRUE_HASH : BOOLEAN_FALSE_HASH;
}

/**
 * `Arrays.hashCode(Object[])`: `result = 1; result = 31 * result +
 * (e == null ? 0 : e.hashCode())` in int32 arithmetic. A Java `null`
 * element is `undefined` here and counts 0; `hashOf` is the element's own
 * `hashCode` and is never called for it.
 *
 * @see java.util.Arrays#hashCode(Object[])
 */
export function javaArraysHashCode<T>(items: readonly (T | undefined)[], hashOf: (item: T) => number): number {
  let result = 1;
  for (const item of items) {
    const h = item === undefined ? 0 : hashOf(item);
    result = (Math.imul(HASH_MULTIPLIER, result) + h) | 0;
  }
  return result;
}
