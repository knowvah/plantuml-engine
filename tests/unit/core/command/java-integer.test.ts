import { describe, expect, it } from 'vitest';

import { parseInteger } from '../../../../src/core/command/java-integer.js';

describe('parseInteger', () => {
  it.each([
    ['0', 0],
    ['2147483647', 2147483647],
    [`${'0'.repeat(30)}12`, 12],
  ])('reads %s', (digits, value) => {
    expect(parseInteger(digits)).toBe(value);
  });

  it.each(['2147483648', '99999999999', `${'0'.repeat(5)}2147483648`])('throws on %s, quoting the text', (digits) => {
    expect(() => parseInteger(digits)).toThrow(new Error(`NumberFormatException: For input string: "${digits}"`));
  });
});
