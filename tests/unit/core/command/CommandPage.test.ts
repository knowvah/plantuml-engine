/** The linear `page` grammar against upstream's. @see CommandPage.java:59-68 */
import { describe, expect, it } from 'vitest';

import { CommandPage } from '../../../../src/core/command/CommandPage.js';

const UPSTREAM = /^page\s+(\d+)\s*x*\s*(\d+)$/i;
const OURS = CommandPage.getRegexConcat();
const ALPHABET = ['1', '2', 'x', ' '];
const LONGEST = 6;

function linesOf(length: number): string[] {
  let tails = [''];
  const lines: string[] = [];
  for (let i = 0; i < length; i++) {
    tails = tails.flatMap((tail) => ALPHABET.map((c) => tail + c));
    lines.push(...tails.map((tail) => `page ${tail}`));
  }
  return lines;
}

describe('CommandPage', () => {
  it('takes the lines upstream takes, with the same numbers', () => {
    const read = linesOf(LONGEST).map((line) => {
      const upstream = UPSTREAM.exec(line);
      const ours = OURS.matcher(line);
      return {
        line,
        upstream: upstream === null ? undefined : [upstream[1], upstream[2]],
        ours: ours && [ours.get('NB1', 0), ours.get('NB2', 0)],
      };
    });
    expect(read.filter((r) => r.upstream !== undefined).length).toBeGreaterThan(LONGEST);
    expect(read.filter((r) => JSON.stringify(r.upstream) !== JSON.stringify(r.ours))).toEqual([]);
  });

  it('refuses a long number with a stray character after it', () => {
    expect(OURS.match(`page ${'1'.repeat(200_000)}z`)).toBe(false);
  });
});
