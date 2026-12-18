/**
 * `RegexComposed` refuses a line early when the line with its runs of blanks and dashes cut to eight characters does not
 * match (clst). That is only sound while no grammar can tell a run of eight from a longer one, so no pattern handed to
 * the composer may count past eight, look behind, or ask for one kind of blank.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

const SRC = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'src');
/** The cut length of `RegexComposed.ts#LONG_RUN`. */
const CUT_LENGTH = 8;
const STRING_LITERAL = /'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`/g;
const COUNTED = /\{(\d+)(?:,(\d*))?\}/g;

/** Why `pattern` could match a long run and not the cut one, or undefined. */
function runSensitive(pattern: string): string | undefined {
  for (const [whole, min, max] of pattern.matchAll(COUNTED))
    if (Number(min) > CUT_LENGTH || Number(max ?? 0) > CUT_LENGTH) return `counts ${whole}`;
  if (/\(\?<[=!]/.test(pattern)) return 'looks behind';
  if (/\\\\t/.test(pattern)) return 'asks for a tab';
  if (/\((?:\?:)?--+\)[+*]/.test(pattern)) return 'repeats a group of dashes';
  return undefined;
}

/** The string literals of the statements that build a `RegexLeaf`. */
function leafPatterns(source: string): string[] {
  return source
    .split('new RegexLeaf(')
    .slice(1)
    .flatMap(
      (rest) => rest.slice(0, rest.indexOf(';') === -1 ? undefined : rest.indexOf(';')).match(STRING_LITERAL) ?? [],
    );
}

describe('the patterns RegexComposed runs', () => {
  it('tell no run of blanks or dashes from a longer one', () => {
    const offenders = readdirSync(SRC, { recursive: true, encoding: 'utf8' })
      .filter((name) => name.endsWith('.ts'))
      .flatMap((name) =>
        leafPatterns(readFileSync(join(SRC, name), 'utf8')).flatMap((pattern) => {
          const why = runSensitive(pattern);
          return why === undefined ? [] : [`${name} ${pattern} ${why}`];
        }),
      );
    expect(offenders).toEqual([]);
  });

  it.each([
    ["new RegexLeaf('[%s]{9,}x');", 'counts {9,}'],
    ["new RegexLeaf(1, 'A', '(-{2,12})');", 'counts {2,12}'],
    ["new RegexLeaf('(?<=  )x');", 'looks behind'],
    [String.raw`new RegexLeaf('a\\tb');`, 'asks for a tab'],
    ["new RegexLeaf('(?:---)+');", 'repeats a group of dashes'],
    ["new RegexLeaf('[%s]{1,8}-+');", undefined],
  ])('the check reads %s', (source, why) => {
    expect(
      leafPatterns(source)
        .map(runSensitive)
        .find((found) => found !== undefined),
    ).toBe(why);
  });
});
