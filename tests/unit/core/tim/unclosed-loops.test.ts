/**
 * `!while` and `!foreach` left open (CodeIteratorWhile.java:57-58,72-76,88,98,112 and
 * CodeIteratorForeach.java:58-59,73-77,89,99,111 at b066ee08c, side hunks of 0537b558644): the error is reported on
 * the line left open, as the jar's error page does. The expectations are the last line of the jar's page, rendered
 * by `scripts/oracle-render.sh` into `tests/fixtures/python/probes/`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { preprocessOrError } from '../../../../src/core/preprocessor.js';
import type { EaterException } from '../../../../src/core/tim/EaterException.js';

const DIR = new URL('../../../fixtures/python/probes/', import.meta.url);
const read = (name: string): string => readFileSync(new URL(name, DIR), 'utf8');

/** The line the jar's page names, 1-based: its `[From <file> (line N) ]` text. */
function jarLine(svg: string): number {
  return Number(/\(line (\d+)\)/.exec(svg)![1]);
}

/** The last `<text>` of the jar's page: its error message. */
function jarMessage(svg: string): string {
  const texts = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]!);
  return texts.at(-1)!;
}

describe('a loop left open', () => {
  it.each([
    ['while_without_endwhile', '!while without !endwhile'],
    ['while_false_without_endwhile', '!while without !endwhile'],
    ['foreach_without_endfor', '!foreach without !endfor'],
    ['foreach_empty_without_endfor', '!foreach without !endfor'],
  ])('%s: the jar answers "%s"', (name, message) => {
    expect(jarMessage(read(`${name}.svg`))).toBe(message);
    const outcome = preprocessOrError(read(`${name}.puml`));
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.failure.cause).toMatchObject({ message });
      // a location's position is 0-based, the page's line 1-based
      const at = (outcome.failure.cause as EaterException).getLocation().getLocation();
      expect(at!.getPosition() + 1).toBe(jarLine(read(`${name}.svg`)));
    }
  });

  it('closed loops, nested, are not an error', () => {
    const outcome = preprocessOrError(read('nested_loops_closed.puml'));
    expect(outcome.ok).toBe(true);
    if (outcome.ok) expect(outcome.result.lines.at(-2)).toBe('Alice -> Bob : ok 2');
  });
});
