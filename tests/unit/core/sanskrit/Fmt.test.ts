/**
 * `Fmt` called directly: the branches whose Java outcome is not a Python
 * error (a JDK exception ends the program), and the acceptance values of T16.
 * Expected values are what the upstream classes print (JDK 21, sanskrit at
 * b066ee08c, `tests/fixtures/python/java-driver/Run.java`); the programs in
 * Builtins.programs.test.ts cover the rest against the Java output.
 */
import { describe, expect, it } from 'vitest';
import { Fmt } from '../../../../src/core/sanskrit/Fmt.js';
import { hexEscape, printable } from '../../../../src/core/sanskrit/Fmt-repr.js';
import { percentOne } from '../../../../src/core/sanskrit/Fmt-percent.js';
import { Spec } from '../../../../src/core/sanskrit/Fmt-spec.js';
import { PyFloat } from '../../../../src/core/sanskrit/PyFloat.js';
import { PyStr } from '../../../../src/core/sanskrit/PyStr.js';
import { PyTuple } from '../../../../src/core/sanskrit/PyTuple.js';

describe('Fmt acceptance values', () => {
  it('repr of floats', () => {
    expect(Fmt.repr(0.1)).toBe('0.1');
    expect(Fmt.repr(1e16)).toBe('1e+16');
    expect(Fmt.repr(1 / 3)).toBe('0.3333333333333333');
  });
  it('format specs', () => {
    expect(Fmt.format(new PyFloat(2.675), '.2f')).toBe('2.67');
    expect(Fmt.format(1234567, ',')).toBe('1,234,567');
  });
  it('percent', () => {
    expect(Fmt.percent('%5.1f|%-4d|', new PyTuple([new PyFloat(3.14159), 7]))).toBe('  3.1|7   |');
  });
  it('a str receiver in either form', () => {
    expect(Fmt.format(PyStr.of('ab'), '>4')).toBe('  ab');
    expect(Fmt.format('ab', '>4')).toBe('  ab');
  });
});

describe('Fmt cases that end in a JDK exception', () => {
  it('a field number over Integer.MAX_VALUE is a NumberFormatException (Fmt.java:986)', () => {
    expect(() => Fmt.strFormat('{99999999999}', ['', 1], 1, undefined)).toThrow(
      'java.lang.NumberFormatException: For input string: "99999999999"',
    );
  });
  it('an index over Integer.MAX_VALUE in a subscript is one too (Fmt.java:1003)', () => {
    expect(() => Fmt.strFormat('{0[99999999999]}', ['', new PyTuple([1])], 1, undefined)).toThrow(
      'java.lang.NumberFormatException: For input string: "99999999999"',
    );
  });
  it('firstArg + 2147483647 wraps to a negative index (Fmt.java:986)', () => {
    expect(() => Fmt.strFormat('{2147483647}', ['', 1], 1, undefined)).toThrow(
      'java.lang.ArrayIndexOutOfBoundsException: Index -2147483648 out of bounds for length 2',
    );
  });
  it('percentOne refuses a type character the caller did not screen (Fmt.java:849-850)', () => {
    expect(() => percentOne('z', 1, new Spec())).toThrow('java.lang.IllegalStateException: format character z');
  });
});

describe('Fmt helpers', () => {
  it('hexEscape picks the width by the code point (Fmt.java:293-310)', () => {
    expect(hexEscape(0xff)).toBe('\\xff');
    expect(hexEscape(0x100)).toBe('\\u0100');
    expect(hexEscape(0x10000)).toBe('\\U00010000');
    expect(hexEscape(0x10ffff)).toBe('\\U0010ffff');
  });
  it('printable is the JDK category test (Fmt.java:312-326)', () => {
    expect(printable(0x20)).toBe(true);
    expect(printable(0xa0)).toBe(false);
    expect(printable(0xe9)).toBe(true);
    expect(printable(0x200b)).toBe(false);
    expect(printable(0xd800)).toBe(false);
  });
  it('parseFloat returns undefined for text that names no float', () => {
    expect(Fmt.parseFloat('1e')).toBeUndefined();
    expect(Fmt.parseFloat('')).toBeUndefined();
    expect(Fmt.parseFloat(' 2 ')?.v).toBe(2);
    expect(Fmt.parseFloat('-Infinity')?.v).toBe(-Infinity);
    expect(Fmt.parseFloat('1_0.0_1')?.v).toBe(10.01);
  });
});
