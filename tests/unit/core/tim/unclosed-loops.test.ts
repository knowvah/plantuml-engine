/**
 * `!while` and `!foreach` left open (CodeIteratorWhile.java:57-58,72-76,88,98,112 and
 * CodeIteratorForeach.java:58-59,73-77,89,99,111 at b066ee08c, side hunks of 0537b558644, unchanged at the pin
 * 1b659af4e): the error is reported on the line left open, as the jar's error page does. The expectations are the
 * last line of the jar's page, rendered by `scripts/oracle-render.sh` into `tests/fixtures/python/probes/`.
 *
 * Issue #248 asks for nested and mixed cases too. In a mixed case the iterator that reports is decided by the chain
 * order (TContext.java:224-236, port `src/core/tim/iterator/buildCodeIterator.ts`): `CodeIteratorIf` (it70) reads
 * below `CodeIteratorWhile` (it90) and `CodeIteratorForeach` (it100), so each throws for its own `opened` stack when
 * its source runs dry (CodeIteratorIf.java:75-80). A lone closer closes the innermost loop, so the row named
 * `nested_inner_open` reports the OUTER `!foreach` (line 2), as the jar does. Where two blocks of one kind are both
 * left open, the one reported is the innermost (`opened.peekLast()`, CodeIteratorForeach.java:75-76,
 * CodeIteratorWhile.java:74-75, CodeIteratorIf.java:78-79). An `!include`d file runs through a
 * chain of its own (`executeIncludedLines` → `executeLines` → `buildCodeIterator`, TContext.java:1212-1217,242-246),
 * so a `!foreach` it leaves open is reported in that file, before the including file resumes.
 *
 * The drawing rows are a loop opened inside a block the jar skips: a false `!if` swallows the `!foreach` line before
 * the loop iterator sees it (`shouldSkipLine`, CodeIteratorIf.java:93-97), and a false `!while` skips every line up
 * to its `!endwhile` (`isSkipMe`, CodeIteratorWhile.java:80-94). Nothing is left open and the jar draws.
 *
 * `tests/fixtures/vega-preproc/` holds upstream's `vega/preproc/T03.*` fixtures at 1b659af4e (added in
 * 0537b558644, renamed to `T03.*` in e75b8a248), byte for byte, with the jar's SVG of the whole file. They are
 * checked as upstream's VegaTest checks them (`VegaInputFile#checkErrorExpectations`, VegaInputFile.java:615-647):
 * the first error of the page drawn from the front-matter-stripped source has the front matter's
 * `expected-error-line` (0-based `getPosition()`) and `expected-error-message`. The jar's page counts the whole
 * file, so its 1-based line is that position plus the front matter and its two `---` delimiters, plus one.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { preprocessOrError } from '../../../../src/core/preprocessor.js';
import type { EaterException } from '../../../../src/core/tim/EaterException.js';
import { MapIncludeStore } from '../../../../src/core/tim/IncludeStore.js';
import { renderSync } from '../../../../src/index.js';
import { errorPagesOf } from '../../../helpers/error-pages.js';
import { errorExpectations, splitFrontMatter } from '../../../helpers/python-fixtures.js';
import { compareSvg } from '../../../oracle/svg-conformance/compare.js';

const DIR = new URL('../../../fixtures/python/probes/', import.meta.url);
const read = (name: string): string => readFileSync(new URL(name, DIR), 'utf8');
/** The file `foreach_open_in_include.puml` includes: a `!foreach` it never closes. */
const INCLUDED = 'open_foreach.iuml';

const VEGA_PREPROC_DIR = new URL('../../../fixtures/vega-preproc/', import.meta.url);
const readVega = (name: string): string => readFileSync(new URL(name, VEGA_PREPROC_DIR), 'utf8');
const PUML = '.puml';
/** The `---` lines that open and close a vega fixture's front matter (`splitFrontMatter`). */
const FRONT_MATTER_DELIMITERS = 2;

/** The jar's messages for a block left open (CodeIteratorForeach.java:76, CodeIteratorWhile.java:75, CodeIteratorIf.java:79). */
const FOREACH_OPEN = '!foreach without !endfor';
const WHILE_OPEN = '!while without !endwhile';
const IF_OPEN = '!if without !endif';

/** The line the jar's page names, 1-based: its `[From <file> (line N) ]` text. */
function jarLine(svg: string): number {
  return Number(/\(line (\d+)\)/.exec(svg)![1]);
}

/** The last `<text>` of the jar's page: its error message. */
function jarMessage(svg: string): string {
  const texts = [...svg.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map((m) => m[1]!);
  return texts.at(-1)!;
}

const render = (source: string): string => renderSync(source, { measurer: new DeterministicMeasurer() });

describe('a loop left open', () => {
  it.each([
    ['while_without_endwhile', WHILE_OPEN],
    ['while_false_without_endwhile', WHILE_OPEN],
    ['foreach_without_endfor', FOREACH_OPEN],
    ['foreach_empty_without_endfor', FOREACH_OPEN],
    ['nested_inner_open', FOREACH_OPEN],
    ['if_in_foreach_open_foreach', FOREACH_OPEN],
    ['foreach_in_if_open', FOREACH_OPEN],
    ['foreach_in_procedure_open', FOREACH_OPEN],
    ['foreach_in_while_open', FOREACH_OPEN],
    ['if_in_foreach_open_if', IF_OPEN],
    ['while_in_foreach_open', WHILE_OPEN],
    ['while_in_while_open', WHILE_OPEN],
    ['foreach_foreach_both_open', FOREACH_OPEN],
    ['while_while_both_open', WHILE_OPEN],
    ['if_if_both_open', IF_OPEN],
    ['while_in_if_open', WHILE_OPEN],
    ['if_in_while_open', IF_OPEN],
    ['if_else_open', IF_OPEN],
    ['if_elseif_open', IF_OPEN],
    ['three_level_middle_open', WHILE_OPEN],
  ])('%s: the jar answers "%s"', (name, message) => {
    const jar = read(`${name}.svg`);
    expect(jarMessage(jar)).toBe(message);
    const outcome = preprocessOrError(read(`${name}.puml`));
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.failure.cause).toMatchObject({ message });
      // a location's position is 0-based, the page's line 1-based
      const at = (outcome.failure.cause as EaterException).getLocation().getLocation();
      expect(at!.getPosition() + 1).toBe(jarLine(jar));
    }
  });

  it('foreach_open_in_include: the error is located in the included file, as the jar locates it', () => {
    const includeStore = new MapIncludeStore({ [INCLUDED]: read(INCLUDED) });
    const jar = read('foreach_open_in_include.svg');
    expect(jarMessage(jar)).toBe(FOREACH_OPEN);
    expect(jar).toContain(`[From ${INCLUDED} (line 1)`);
    const outcome = preprocessOrError(read('foreach_open_in_include.puml'), undefined, { includeStore });
    expect(outcome.ok).toBe(false);
    if (!outcome.ok) {
      expect(outcome.failure.cause).toMatchObject({ message: FOREACH_OPEN });
      const at = (outcome.failure.cause as EaterException).getLocation().getLocation();
      expect(at!.getDescription()).toBe(INCLUDED);
      expect(at!.getPosition() + 1).toBe(jarLine(jar));
    }
  });

  it('closed loops, nested, are not an error', () => {
    const outcome = preprocessOrError(read('nested_loops_closed.puml'));
    expect(outcome.ok).toBe(true);
    if (outcome.ok) expect(outcome.result.lines.at(-2)).toBe('Alice -> Bob : ok 2');
  });

  it.each(['foreach_in_false_if_open', 'foreach_in_false_while_open'])(
    '%s: a loop opened in a skipped block draws what the jar draws',
    (name) => {
      const source = read(`${name}.puml`);
      expect(preprocessOrError(source).ok).toBe(true);
      const ours = render(source);
      expect(compareSvg(ours, read(`${name}.svg`), 'deterministic').diffs).toEqual([]);
    },
  );
});

describe("upstream's vega/preproc unclosed blocks", () => {
  const names = readdirSync(VEGA_PREPROC_DIR)
    .filter((f) => f.endsWith(PUML))
    .map((f) => f.slice(0, -PUML.length))
    .sort();

  it('holds every T03 fixture', () => {
    expect(names).toEqual([
      'T03.01-unclosed-foreach',
      'T03.02-unclosed-if',
      'T03.03-unclosed-ifdef-in-procedure',
      'T03.04-unclosed-while',
    ]);
  });

  it.each(names)('%s: the first error is the front matter one, and the jar names it', (name) => {
    const { yaml, puml } = splitFrontMatter(readVega(`${name}${PUML}`));
    const { expectedErrorLine, expectedErrorMessage } = errorExpectations(yaml);
    expect(expectedErrorMessage).toBeDefined();
    expect(expectedErrorLine).toBeDefined();
    const first = errorPagesOf(() => render(puml.join('\n')))[0]?.getFirstError();
    expect(first?.getPosition()).toBe(expectedErrorLine);
    expect(first?.getError()).toBe(expectedErrorMessage);
    const jar = readVega(`${name}.svg`);
    expect(jarMessage(jar)).toBe(expectedErrorMessage);
    expect(jarLine(jar)).toBe(expectedErrorLine! + yaml.length + FRONT_MATTER_DELIMITERS + 1);
  });
});
