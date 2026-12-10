import { describe, expect, it } from 'vitest';
import {
  javaArraysHashCode,
  javaBooleanHashCode,
  javaDoubleHashCode,
  javaIntegerHashCode,
  javaStringHashCode,
} from '../../../../src/core/sanskrit/java-hash.js';

// Expected values come from a JDK 21 program (String/Double/Arrays/Integer/
// Boolean.hashCode), not from this port's output.
describe('javaStringHashCode', () => {
  it.each([
    ['hello', 99162322],
    ['', 0],
    ['polygenelubricants', -2147483648],
    ['a', 97],
    ['héllo', 103094734],
    ['\u{1F600}x', 54959989],
    ['The quick brown fox jumps over the lazy dog', -609428141],
  ])('hashes %j to %i', (s, expected) => {
    expect(javaStringHashCode(s)).toBe(expected);
  });
});

describe('javaDoubleHashCode', () => {
  it.each([
    [1.5, 1073217536],
    [0, 0],
    [-0, -2147483648],
    [Number.NaN, 2146959360],
    [Number.POSITIVE_INFINITY, 2146435072],
    [Number.NEGATIVE_INFINITY, -1048576],
    [3.14159, -1340954729],
    [Number.MIN_VALUE, 1],
    [-2.5, -1073479680],
  ])('hashes %f to %i', (d, expected) => {
    expect(javaDoubleHashCode(d)).toBe(expected);
  });

  it('gives -0.0 and 0.0 different values', () => {
    expect(javaDoubleHashCode(-0)).not.toBe(javaDoubleHashCode(0));
  });
});

describe('javaIntegerHashCode / javaBooleanHashCode', () => {
  it('Integer.hashCode is the value', () => {
    expect(javaIntegerHashCode(-7)).toBe(-7);
    expect(javaIntegerHashCode(2147483647)).toBe(2147483647);
  });

  it('Boolean.hashCode is 1231 / 1237', () => {
    expect(javaBooleanHashCode(true)).toBe(1231);
    expect(javaBooleanHashCode(false)).toBe(1237);
  });
});

describe('javaArraysHashCode', () => {
  const ofNumber = (n: number): number => n;

  it('hashes the empty array to 1', () => {
    expect(javaArraysHashCode([], ofNumber)).toBe(1);
  });

  it('hashes [1, 2, 3] to 30817', () => {
    expect(javaArraysHashCode([1, 2, 3], ofNumber)).toBe(30817);
  });

  it('mixes element hashes: [1, "x"] is 1112', () => {
    const hashOf = (e: number | string): number =>
      typeof e === 'number' ? javaIntegerHashCode(e) : javaStringHashCode(e);
    expect(javaArraysHashCode([1, 'x'], hashOf)).toBe(1112);
  });

  it('hashes ["a", 1.5, null] to -1089871744, a null element counting 0', () => {
    const hashOf = (e: string | number): number =>
      typeof e === 'string' ? javaStringHashCode(e) : javaDoubleHashCode(e);
    expect(javaArraysHashCode(['a', 1.5, undefined], hashOf)).toBe(-1089871744);
  });
});
