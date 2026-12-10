/**
 * PyOps part 5: the sort of `list.sort` and `sorted`. A stable sort of
 * indices by the order of their keys, written out (not left to `Array.sort`)
 * so that the comparisons are made in the same sequence as upstream, which
 * is CPython's: the error for two incomparable values names their types as
 * CPython does, and a `__lt__` of the program is called in the same order.
 *
 * @see sanskrit/PyOps.java:1004-1112 at b066ee08c
 */
import { order } from './PyOps-compare.js';
import type { Interp } from './Interp.js';
import { PyNone } from './PyNone.js';

/** Below this length a list is sorted by binary insertion, as CPython and the Java library do (PyOps.java:1021). */
const MIN_MERGE = 32;

/** Java `32 - Integer.numberOfLeadingZeros(n)`: the bits of `n`. */
function bitLength(n: number): number {
  return 32 - Math.clz32(n);
}

/**
 * Sorts `items` in place by `key` (or by themselves when it is `None`);
 * `reverse` keeps equal elements in order.
 *
 * @see sanskrit/PyOps.java:1004-1019 at b066ee08c
 */
export function sortList(items: unknown[], interp: Interp, key: unknown, reverse: boolean): void {
  const n = items.length;
  interp.work(n * bitLength(n));
  const values = items.slice();
  const keys: unknown[] = new Array<unknown>(n);
  for (let i = 0; i < n; i++) keys[i] = key === PyNone.NONE ? values[i] : interp.call(key, values[i]);
  // reverse=True sorts the reversed list and reverses the result, so that equal elements keep their order
  const idx: number[] = new Array<number>(n);
  for (let i = 0; i < n; i++) idx[i] = reverse ? n - 1 - i : i;
  sortIndices(idx, keys);
  items.length = 0;
  for (let i = 0; i < n; i++) items.push(values[idx[reverse ? n - 1 - i : i] as number]);
}

/**
 * Stable sort of the indices `idx[0..n)` by the order of their keys. `order`
 * may raise a Python exception, which ends the sort.
 *
 * @see sanskrit/PyOps.java:1036-1046 at b066ee08c
 */
function sortIndices(idx: number[], keys: readonly unknown[]): void {
  const n = idx.length;
  if (n < 2) return;
  if (n < MIN_MERGE) {
    const run = countRunAndMakeAscending(idx, keys, 0, n);
    binaryInsertionSort(idx, keys, 0, n, run);
    return;
  }
  mergeSort(idx, new Array<number>(n).fill(0), keys, 0, n);
}

/** Key of the index at position `i`. */
function keyAt(idx: readonly number[], keys: readonly unknown[], i: number): unknown {
  return keys[idx[i] as number];
}

/**
 * Length of the run at `lo` (ascending, or strictly descending and then
 * reversed in place).
 *
 * @see sanskrit/PyOps.java:1049-1066 at b066ee08c
 */
function countRunAndMakeAscending(idx: number[], keys: readonly unknown[], lo: number, hi: number): number {
  let runHi = lo + 1;
  if (runHi === hi) return 1;
  if (order(keyAt(idx, keys, runHi++), keyAt(idx, keys, lo)) < 0) {
    while (runHi < hi && order(keyAt(idx, keys, runHi), keyAt(idx, keys, runHi - 1)) < 0) runHi++;
    for (let i = lo, j = runHi - 1; i < j; i++, j--) {
      const t = idx[i] as number;
      idx[i] = idx[j] as number;
      idx[j] = t;
    }
  } else {
    while (runHi < hi && order(keyAt(idx, keys, runHi), keyAt(idx, keys, runHi - 1)) >= 0) runHi++;
  }
  return runHi - lo;
}

/**
 * Sorts `idx[lo..hi)` knowing that `idx[lo..start)` is sorted: each element is
 * inserted at the place a binary search finds.
 *
 * @see sanskrit/PyOps.java:1069-1086 at b066ee08c
 */
function binaryInsertionSort(idx: number[], keys: readonly unknown[], lo: number, hi: number, first: number): void {
  let start = first;
  if (start === lo) start++;
  for (; start < hi; start++) {
    const pivot = idx[start] as number;
    let left = lo;
    let right = start;
    while (left < right) {
      const mid = (left + right) >>> 1;
      if (order(keys[pivot], keyAt(idx, keys, mid)) < 0) right = mid;
      else left = mid + 1;
    }
    // System.arraycopy(idx, left, idx, left + 1, start - left): an overlapping move to the right
    for (let k = start; k > left; k--) idx[k] = idx[k - 1] as number;
    idx[left] = pivot;
  }
}

/**
 * Stable merge sort of `idx[lo..hi)`.
 *
 * @see sanskrit/PyOps.java:1089-1110 at b066ee08c
 */
function mergeSort(idx: number[], tmp: number[], keys: readonly unknown[], lo: number, hi: number): void {
  if (hi - lo < 2) return;
  const mid = (lo + hi) >>> 1;
  mergeSort(idx, tmp, keys, lo, mid);
  mergeSort(idx, tmp, keys, mid, hi);
  if (order(keyAt(idx, keys, mid), keyAt(idx, keys, mid - 1)) >= 0) return; // the two halves are already in order
  let i = lo;
  let j = mid;
  let k = lo;
  while (i < mid && j < hi) {
    // an element of the right half goes first only if it is strictly smaller: that keeps the sort stable
    if (order(keyAt(idx, keys, j), keyAt(idx, keys, i)) < 0) tmp[k++] = idx[j++] as number;
    else tmp[k++] = idx[i++] as number;
  }
  while (i < mid) tmp[k++] = idx[i++] as number;
  while (j < hi) tmp[k++] = idx[j++] as number;
  for (let x = lo; x < hi; x++) idx[x] = tmp[x] as number;
}
