import { describe, it, expect } from 'vitest';
import {
  XdotValueError,
  dotKey,
  dotString,
  escString,
  xdotCounted,
  xdotInches,
  xdotNumber,
} from '../../../../src/core/xdot/xdot-text.js';

describe('xdotNumber', () => {
  it.each([
    [0, '0'],
    [12, '12'],
    [1.5, '1.5'],
    [100, '100'],
    [10.25, '10.25'],
    [1.23456, '1.235'],
    [-7.1, '-7.1'],
    [0.0004, '0'],
  ])('writes %f as %s', (value, text) => {
    expect(xdotNumber(value)).toBe(text);
  });

  it('writes a value that rounds to minus zero as 0', () => {
    expect(xdotNumber(-0)).toBe('0');
    expect(xdotNumber(-0.0001)).toBe('0');
  });

  it.each([Number.NaN, Number.POSITIVE_INFINITY, Number.NEGATIVE_INFINITY])('rejects %f', (value) => {
    expect(() => xdotNumber(value)).toThrow(new XdotValueError(`${value} is not a finite number`));
  });
});

describe('xdotInches', () => {
  it('writes points as inches, fine enough to give the points back', () => {
    expect(xdotInches(72)).toBe('1');
    expect(xdotInches(36)).toBe('0.5');
    expect(xdotInches(97.5)).toBe('1.35417');
    expect(Number(xdotInches(97.5)) * 72).toBeCloseTo(97.5, 3);
  });

  it('rejects a size that is not finite', () => {
    expect(() => xdotInches(Number.NaN)).toThrow(XdotValueError);
  });
});

describe('xdotCounted', () => {
  it('counts ASCII text one byte a character', () => {
    expect(xdotCounted('Hello')).toBe('5 -Hello');
  });

  it('writes an empty text with a count of 0', () => {
    expect(xdotCounted('')).toBe('0 -');
  });

  it('counts UTF-8 bytes, not characters', () => {
    // é is 2 bytes, → 3, 日 3, 本 3.
    expect(xdotCounted('é→日本')).toBe('11 -é→日本');
    // One code point outside the basic plane: 2 UTF-16 units, 4 bytes.
    expect(xdotCounted('😀')).toBe('4 -😀');
  });

  it('doubles a backslash and counts it once', () => {
    expect(xdotCounted('a\\b')).toBe('3 -a\\\\b');
    expect(xdotCounted('\\\\')).toBe('2 -\\\\\\\\');
  });

  it('leaves a quote and a line feed alone: they belong to the DOT string around the steps', () => {
    expect(xdotCounted('a"b\nc')).toBe('5 -a"b\nc');
  });
});

describe('escString', () => {
  it.each([
    ['plain text', 'plain text'],
    ['one\ntwo\r\nthree', 'one\\ntwo\\nthree'],
    ['C:\\new', 'C:\\\\new'],
    ['ends in a backslash\\', 'ends in a backslash\\\\'],
    ['a "quote"', 'a "quote"'],
  ])('writes %j as %j', (text, written) => {
    expect(escString(text)).toBe(written);
  });

  it('gives a text that DOT can hold, whatever the text', () => {
    for (const text of ['\\', 'a\\"b', 'a\\\nb', '\\\\\\']) expect(() => dotString(escString(text))).not.toThrow();
    expect(dotString(escString('a\\"b'))).toBe('"a\\\\\\"b"');
  });
});

describe('dotString', () => {
  it.each([
    ['abc', '"abc"'],
    ['', '""'],
    ['a b;c', '"a b;c"'],
    ['node', '"node"'],
    ['é→日本', '"é→日本"'],
    ['a\nb', '"a\nb"'],
  ])('quotes %j', (text, written) => {
    expect(dotString(text)).toBe(written);
  });

  it('escapes a quote', () => {
    expect(dotString('say "hi"')).toBe('"say \\"hi\\""');
  });

  it('keeps a backslash that DOT reads back as itself', () => {
    expect(dotString('a\\b')).toBe('"a\\b"');
    expect(dotString('a\\\\')).toBe('"a\\\\"');
    expect(dotString('a\\\\"b')).toBe('"a\\\\\\"b"');
    expect(dotString('a\\\rb')).toBe('"a\\\rb"');
  });

  it.each([
    ['a\\', 'the end'],
    ['a\\\\\\', 'the end'],
    ['a\\"b', 'a quote'],
    ['a\\\nb', 'a line feed'],
  ])('rejects %j, where DOT would lose a backslash before %s', (text) => {
    expect(() => dotString(text)).toThrow(
      new XdotValueError(
        `${JSON.stringify(text)} cannot be written as a DOT string: ` +
          'double the backslash that stands before a quote, a line feed or the end',
      ),
    );
  });
});

describe('dotKey', () => {
  it('writes a plain identifier bare', () => {
    expect(dotKey('pos')).toBe('pos');
    expect(dotKey('_draw_')).toBe('_draw_');
    expect(dotKey('_image_0_')).toBe('_image_0_');
    expect(dotKey('URL')).toBe('URL');
  });

  it('quotes a DOT keyword in any case', () => {
    expect(dotKey('node')).toBe('"node"');
    expect(dotKey('Graph')).toBe('"Graph"');
    expect(dotKey('SUBGRAPH')).toBe('"SUBGRAPH"');
    expect(dotKey('strict')).toBe('"strict"');
    expect(dotKey('edge')).toBe('"edge"');
    expect(dotKey('digraph')).toBe('"digraph"');
  });

  it('quotes anything else', () => {
    expect(dotKey('')).toBe('""');
    expect(dotKey('a b')).toBe('"a b"');
    expect(dotKey('1st')).toBe('"1st"');
    expect(dotKey('é')).toBe('"é"');
  });
});
