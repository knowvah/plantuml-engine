/** The linear `GENDER` group against upstream's. @see CommandHideShowByGender.java:74-87 */
import { describe, expect, it } from 'vitest';

import {
  CommandHideShowByGender,
  genderOf,
} from '../../../../src/core/classdiagram/command/CommandHideShowByGender.js';
import { RegexConcat } from '../../../../src/core/regex/RegexConcat.js';
import { RegexLeaf } from '../../../../src/core/regex/RegexLeaf.js';
import { RegexOptional } from '../../../../src/core/regex/RegexOptional.js';

/** Upstream's pattern, as written. @see CommandHideShowByGender.java:74-87 */
const UPSTREAM = RegexConcat.build(
  'upstream',
  RegexLeaf.start(),
  new RegexLeaf(1, 'COMMAND', '(hide|show)'),
  RegexLeaf.spaceOneOrMore(),
  new RegexLeaf(
    1,
    'GENDER',
    '(?:(class|object|interface|enum|annotation|dataclass|record|abstract|[%pLN_.]+|[%g][^%g]+[%g]|\\<\\<.*\\>\\>)[%s]+)*?',
  ),
  new RegexOptional(new RegexConcat(new RegexLeaf(1, 'EMPTY', '(empty)'), RegexLeaf.spaceOneOrMore())),
  new RegexLeaf(1, 'PORTION', '(members?|attributes?|fields?|methods?|circles?|circled?|stereotypes?)'),
  RegexLeaf.end(),
);
const OURS = CommandHideShowByGender.getRegexConcat();
const TOKENS = ['class', 'a.b', '"q r"', '"', '<<x>>', '<<', '>>', 'empty', 'members', '!'];
const LONGEST = 4;

/** Every line of one to `length` tokens after `hide`. */
function linesOf(length: number): string[] {
  let tails = [''];
  const lines: string[] = [];
  for (let i = 0; i < length; i++) {
    tails = tails.flatMap((tail) => TOKENS.map((token) => `${tail} ${token}`));
    lines.push(...tails.map((tail) => `hide${tail}`));
  }
  return lines;
}

describe('CommandHideShowByGender', () => {
  it('takes the lines upstream takes, with the same groups', () => {
    const lines = linesOf(LONGEST);
    const read = lines.map((line) => {
      const upstream = UPSTREAM.matcher(line);
      const ours = OURS.matcher(line);
      return {
        line,
        upstream: upstream && [upstream.get('GENDER', 0), upstream.get('EMPTY', 0), upstream.get('PORTION', 0)],
        ours: ours && [genderOf(ours), ours.get('EMPTY', 0), ours.get('PORTION', 0)],
      };
    });
    expect(read.filter((r) => r.upstream !== undefined).length).toBeGreaterThan(LONGEST);
    expect(read.filter((r) => JSON.stringify(r.upstream) !== JSON.stringify(r.ours))).toEqual([]);
  });

  it.each([
    ['keywords', 'hide ' + 'class '.repeat(5_000) + '!'],
    ['stereotypes', 'hide ' + '<<a>> '.repeat(1_000) + '!'],
  ])('refuses a long line of %s, which upstream reads in 2^N ways', (_what, line) => {
    expect(OURS.match(line)).toBe(false);
  });
});
