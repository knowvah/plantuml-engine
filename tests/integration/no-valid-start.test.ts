/**
 * A source with no closed `@start…@end` block draws the jar's string-API error
 * image, not the Welcome panel (maintainer ruling on #263: mirror the library
 * string API, every diagram type, no divergence).
 *
 * `SourceStringReader#outputImage`: `if (blocks.size() == 0) {
 * noValidStartFound(os, fileFormatOption); return null; }`
 * (SourceStringReader.java:174-177). The CLI writes no SVG for these rows, so
 * every oracle beside its `.puml` is rendered by `NoValidStartProbe.java`
 * through that API. `chart__T07.05-error-missing-endchart` is upstream's
 * `src/test/resources/vega` fixture, its `---` front matter stripped as
 * `VegaInputFile.java:100-125` strips it.
 */
import { readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, it } from 'vitest';

import { render, renderAll, renderPages, renderPagesSync, renderSync } from '../../src/index.js';
import { DeterministicMeasurer } from '../../src/core/measurer-deterministic.js';
import { setErrorPageObserver } from '../../src/core/error/error-renderer.js';
import { compareSvg } from '../oracle/svg-conformance/compare.js';
import { expectNoErrorDiagram } from '../helpers/error-diagram.js';
import { NO_VALID_START_MESSAGE, WITHOUT_END_MARKER } from '../helpers/no-valid-start.js';

const FIXTURES = join(dirname(fileURLToPath(import.meta.url)), '../fixtures/no-valid-start');
const RE_TEXT = /<text[^>]*>([^<]*)<\/text>/g;
const MISSING_ENDCHART = 'chart__T07.05-error-missing-endchart';
const CLOSED_THEN_UNCLOSED = 'closed-then-unclosed';
const CRLF = 'crlf-uml-missing-enduml';
const NAMES = readdirSync(FIXTURES)
  .filter((f) => f.endsWith('.puml'))
  .map((f) => f.slice(0, -'.puml'.length));

const read = (name: string, ext: string): string => readFileSync(join(FIXTURES, `${name}.${ext}`), 'utf-8');
const options = (): { measurer: DeterministicMeasurer } => ({ measurer: new DeterministicMeasurer() });
const textsOf = (svg: string): string[] => [...svg.matchAll(RE_TEXT)].map((m) => m[1]!);
const diffsOf = (ours: string, name: string): unknown[] => compareSvg(ours, read(name, 'svg'), 'deterministic').diffs;

describe('no valid @start/@end: the string-API image (#263)', () => {
  afterEach(() => setErrorPageObserver(undefined));

  it.each(NAMES)('%s has its jar SVG', (name) => {
    expect(read(name, 'svg')).toMatch(/^<\?plantuml|^<svg/);
  });

  it.each(NAMES)('%s: renderSync draws what the jar draws', (name) => {
    expect(diffsOf(renderSync(read(name, 'puml'), options()), name)).toEqual([]);
  });

  it.each(NAMES)('%s: renderPagesSync draws one page, the jar one', (name) => {
    const pages = renderPagesSync(read(name, 'puml'), options());
    expect(pages).toHaveLength(1);
    expect(diffsOf(pages[0]!, name)).toEqual([]);
  });

  it.each(NAMES)('%s: render draws what the jar draws', async (name) => {
    expect(diffsOf(await render(read(name, 'puml'), options()), name)).toEqual([]);
  });

  it.each(NAMES)('%s: renderPages draws one page, the jar one', async (name) => {
    const pages = await renderPages(read(name, 'puml'), options());
    expect(pages).toHaveLength(1);
    expect(diffsOf(pages[0]!, name)).toEqual([]);
  });

  it('names the missing end line for upstream T07.05, and draws nothing else', () => {
    expect(textsOf(renderSync(read(MISSING_ENDCHART, 'puml'), options()))).toEqual(['@startchart without @endchart']);
  });

  it.each(['no-start', 'empty'])('%s reads the no-valid-start message', (name) => {
    expect(textsOf(renderSync(read(name, 'puml'), options()))).toEqual([NO_VALID_START_MESSAGE]);
  });

  it('reads a CRLF source as the jar does: the type is `uml`, not `uml\\r`', () => {
    expect(read(CRLF, 'puml')).toContain('\r\n');
    expect(textsOf(renderSync(read(CRLF, 'puml'), options()))).toEqual(['@startuml without @enduml']);
  });

  it('draws block 1 when a closed block precedes the open one', () => {
    expect(renderSync(read(CLOSED_THEN_UNCLOSED, 'puml'), options())).toContain('data-diagram-type="SEQUENCE"');
  });

  it('renderAll draws the one closed block and drops the open one', async () => {
    const pages = await renderAll(read(CLOSED_THEN_UNCLOSED, 'puml'), options());
    expect(pages).toHaveLength(1);
    expect(diffsOf(pages[0]!, CLOSED_THEN_UNCLOSED)).toEqual([]);
  });

  it.each(['no-start', MISSING_ENDCHART])('%s: renderAll returns no page (D4)', async (name) => {
    expect(await renderAll(read(name, 'puml'), options())).toEqual([]);
  });

  it.each([
    ['no-start', NO_VALID_START_MESSAGE],
    [MISSING_ENDCHART, WITHOUT_END_MARKER],
  ])('%s: expectNoErrorDiagram rejects the image on its own marker', (name, marker) => {
    const svg = renderSync(read(name, 'puml'), options());
    expect(() => expectNoErrorDiagram(svg, name)).toThrow(expect.objectContaining({ expected: marker }));
  });

  it.each(NAMES.filter((n) => n !== CLOSED_THEN_UNCLOSED))(
    '%s: the image never notifies the error-page observer (D5)',
    async (name) => {
      let calls = 0;
      setErrorPageObserver(() => {
        calls += 1;
      });
      const src = read(name, 'puml');
      renderSync(src, options());
      renderPagesSync(src, options());
      await render(src, options());
      await renderPages(src, options());
      expect(calls).toBe(0);
    },
  );
});
