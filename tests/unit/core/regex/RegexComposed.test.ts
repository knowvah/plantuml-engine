/** The long-run pre-filter of the composer's root: it refuses early, and never changes a match. */
import { describe, expect, it } from 'vitest';

import { compileInternal } from '../../../../src/core/regex/Pattern2.js';
import { RegexConcat } from '../../../../src/core/regex/RegexConcat.js';
import { RegexLeaf } from '../../../../src/core/regex/RegexLeaf.js';
import { RegexOptional } from '../../../../src/core/regex/RegexOptional.js';

const BLANKS = ' '.repeat(50_000);
const NAMES = ['a', 'b', 'c', 'd', 'e', 'f'];

const GRAMMAR = RegexConcat.build(
  'test',
  RegexLeaf.start(),
  new RegexLeaf('note'),
  ...NAMES.flatMap((name) => [RegexLeaf.spaceZeroOrMore(), new RegexOptional(new RegexLeaf(1, name, `(#${name})`))]),
  new RegexLeaf(1, 'REST', '(:.*)?'),
  RegexLeaf.end(),
);

const ARROW = RegexConcat.build(
  'test',
  RegexLeaf.start(),
  new RegexLeaf(1, 'BODY1', '(-+)'),
  new RegexLeaf(1, 'DIRECTION', '(left|right)?'),
  new RegexLeaf(1, 'BODY2', '(-*)'),
  new RegexLeaf('>'),
  RegexLeaf.end(),
);

/** The groups of the pattern run as Java runs it, with no pre-filter. */
function unfiltered(grammar: RegexConcat, line: string): (string | undefined)[] | undefined {
  return compileInternal(grammar.getPatternAsString()).exec(line)?.slice(1);
}

describe('RegexComposed on a long run', () => {
  // Unfiltered, either line takes hours: the test ends at all only because the run is cut.
  it('refuses a stray character after a run of blanks', () => {
    expect(GRAMMAR.match(`note${BLANKS}x`)).toBe(false);
    expect(GRAMMAR.matcher(`note${BLANKS}x`)).toBeUndefined();
  });

  it('refuses a stray character after a run of dashes', () => {
    const dashes = '-'.repeat(200_000);
    expect(ARROW.match(`${dashes}x`)).toBe(false);
    expect(ARROW.matcher(`${dashes}x`)).toBeUndefined();
  });

  it('still matches, and reads the groups of the whole line', () => {
    const line = `note${BLANKS}#b${BLANKS}#e${BLANKS}: t${BLANKS}`;
    expect(GRAMMAR.match(line)).toBe(true);
    const result = GRAMMAR.matcher(line)!;
    expect(['a', 'b', 'e', 'REST'].map((name) => result.get(name, 0))).toEqual([undefined, '#b', '#e', `: t${BLANKS}`]);
  });

  it.each([
    ['no run', 'note #a : t'],
    ['a run of the longest uncut length', `note${' '.repeat(8)}#a`],
    ['a run one longer', `note${' '.repeat(9)}#a`],
    ['tabs', `note${'\t'.repeat(12)}#a`],
    ['blanks then a tab', `note${' '.repeat(12)}\t#a`],
    ['no-break spaces', `note${'\u00a0'.repeat(12)}#a`],
    ['a run at the end', `note #a${' '.repeat(12)}`],
    ['a run in the free text', `note : t${' '.repeat(12)}u`],
    ['a run at the start, which the grammar does not take', `${' '.repeat(12)}note`],
    ['a run before a stray character', `note${' '.repeat(12)}x`],
    ['only blanks', ' '.repeat(12)],
    ['an empty line', ''],
  ])('agrees with the unfiltered pattern on %s', (_what, line) => {
    const groups = unfiltered(GRAMMAR, line);
    const result = GRAMMAR.matcher(line);
    expect(GRAMMAR.match(line)).toBe(groups !== undefined);
    expect(result && [...NAMES, 'REST'].map((name) => result.get(name, 0))).toEqual(groups);
  });

  it.each(['->', '-------->', '--------->', '------------left------------>', '------------', '------------right'])(
    'agrees with the unfiltered pattern on the arrow %s',
    (line) => {
      const groups = unfiltered(ARROW, line);
      const result = ARROW.matcher(line);
      expect(ARROW.match(line)).toBe(groups !== undefined);
      expect(result && ['BODY1', 'DIRECTION', 'BODY2'].map((name) => result.get(name, 0))).toEqual(groups);
    },
  );

  it('reads each line anew when lines alternate', () => {
    const [good, bad] = [`note${BLANKS}#a`, `note${BLANKS}x`];
    expect([good, bad, good, bad].map((line) => GRAMMAR.match(line))).toEqual([true, false, true, false]);
  });
});
