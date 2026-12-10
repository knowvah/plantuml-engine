/**
 * `javaDigit` against JDK 21's `Character.digit` (review A1): its Nd values come from
 * `decimalDigitValue`, which assumes every BMP run of Nd units is ten units long and starts at a zero.
 */
import { describe, expect, it } from 'vitest';
import { javaDigit } from '../../../../src/core/sanskrit/PyLexer-chars.js';

/**
 * Every BMP unit `Character.digit(c, 36)` gives a value to, as runs [first, last, value of first] of values
 * rising by one: generated with JDK 21.0.1 (a loop over the 65536 units, `/tmp` driver, not kept).
 */
const JDK21_DIGIT_RUNS: readonly (readonly [number, number, number])[] = [
  [48, 57, 0],
  [65, 90, 10],
  [97, 122, 10],
  [1632, 1641, 0],
  [1776, 1785, 0],
  [1984, 1993, 0],
  [2406, 2415, 0],
  [2534, 2543, 0],
  [2662, 2671, 0],
  [2790, 2799, 0],
  [2918, 2927, 0],
  [3046, 3055, 0],
  [3174, 3183, 0],
  [3302, 3311, 0],
  [3430, 3439, 0],
  [3558, 3567, 0],
  [3664, 3673, 0],
  [3792, 3801, 0],
  [3872, 3881, 0],
  [4160, 4169, 0],
  [4240, 4249, 0],
  [6112, 6121, 0],
  [6160, 6169, 0],
  [6470, 6479, 0],
  [6608, 6617, 0],
  [6784, 6793, 0],
  [6800, 6809, 0],
  [6992, 7001, 0],
  [7088, 7097, 0],
  [7232, 7241, 0],
  [7248, 7257, 0],
  [42528, 42537, 0],
  [43216, 43225, 0],
  [43264, 43273, 0],
  [43472, 43481, 0],
  [43504, 43513, 0],
  [43600, 43609, 0],
  [44016, 44025, 0],
  [65296, 65305, 0],
  [65313, 65338, 10],
  [65345, 65370, 10],
];

/** The JDK value of a unit in radix 36, or -1. */
function jdkDigit(code: number): number {
  const run = JDK21_DIGIT_RUNS.find(([first, last]) => code >= first && code <= last);
  return run === undefined ? -1 : code - run[0] + run[2];
}

describe('javaDigit', () => {
  it('gives Character.digit(c, 36) for every BMP unit', () => {
    const mismatches: number[] = [];
    for (let code = 0; code < 0x10000; code++)
      if (javaDigit(String.fromCharCode(code), 36) !== jdkDigit(code)) mismatches.push(code);
    expect(mismatches).toEqual([]);
  });
  it.each([
    ['7', 8, 7],
    ['8', 8, -1],
    ['f', 16, 15],
    ['٩', 10, 9], // ARABIC-INDIC DIGIT NINE
    ['Ｚ', 36, 35], // FULLWIDTH LATIN CAPITAL LETTER Z
    ['Ｚ', 16, -1],
  ])('%j in radix %i is %i', (c, radix, expected) => {
    expect(javaDigit(c, radix)).toBe(expected);
  });
});
