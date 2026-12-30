import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { renderSync, renderXdotSync } from '../../../src/index.js';
import { jarMeasurer } from '../../../src/core/measurer-jar.js';
import { FormulaMeasurer } from '../../../src/core/measurer.js';

const GOLDENS = '../../../oracle/goldens/svg-activity';

function sourceOf(name: string): string {
  return readFileSync(fileURLToPath(new URL(`${GOLDENS}/${name}/in.puml`, import.meta.url)), 'utf8');
}

/** The ratchets render with `DeterministicMeasurer`, which rounds to float; these are the measurers that do not. */
describe('activity diagrams under a measurer with more precision than float (#456)', () => {
  const cases = [
    ['nafaxo-62-boso912', 'Clean up'],
    ['sutura-08-zeme419', undefined],
    ['xovigi-85-rufa987', undefined],
    ['fatuzu-07-cevu894', undefined],
  ] as const;

  it.each(cases)('draws %s with the default measurer', (name, text) => {
    const svg = renderSync(sourceOf(name));
    expect(svg).not.toContain('snake-merge');
    expect(svg).toContain('data-diagram-type="ACTIVITY"');
    if (text !== undefined) expect(svg).toContain(text);
  });

  it.each(cases)('exports %s as xdot', (name) => {
    expect(renderXdotSync(sourceOf(name)).kind).toBe('graph');
  });

  it.each([
    ['the jar metrics', jarMeasurer],
    ['the formula', new FormulaMeasurer()],
  ])('draws them all with %s', (_name, measurer) => {
    for (const [name] of cases) {
      expect(renderSync(sourceOf(name), { measurer })).toContain('data-diagram-type="ACTIVITY"');
    }
  });
});
