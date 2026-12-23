/** `parseJavaDouble`: what `Double.parseDouble` takes, in time linear in its input (diagram text reaches it). */
import { describe, expect, it } from 'vitest';
import { parseJavaDouble } from '../../../../../../src/core/klimt/sprite/sax/sax-gradient.js';

describe('parseJavaDouble', () => {
  it.each([
    ['10', 10],
    [' \t10.\n', 10],
    ['.5', 0.5],
    ['-1.5e2f', -150],
    ['2D', 2],
    ['Infinity', Infinity],
    ['', undefined],
    ['.', undefined],
    ['1 2', undefined],
    ['10px', undefined],
    ['1e', undefined],
  ])('%j', (text, expected) => {
    expect(parseJavaDouble(text)).toBe(expected);
  });

  // Quadratic, either of these takes minutes at this length; the test's own timeout is the bound.
  it.each([
    ['a long run of digits', `${'1'.repeat(1_000_000)}x`],
    ['a long run of spaces inside', `1${' '.repeat(1_000_000)}x`],
  ])('refuses %s without backtracking', (_title, text) => {
    expect(parseJavaDouble(text)).toBeUndefined();
  });
});
