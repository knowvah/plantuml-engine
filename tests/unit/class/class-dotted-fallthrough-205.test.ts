/**
 * #205: `2.13.0` then `0.2.0`. After line 1, `0` is a leaf class (`2.13` resolves under namespace `2`); line 2 names
 * `0.2`, whose parent `0` holds a leaf, so `quarkInContextSafe` refuses with "Not a package: 0"
 * (`net/atmp/CucaDiagram.java:280-282`), the class factory's parse fails, and `PSystemBuilder` tries the next factory:
 * the jar draws a description diagram (`entity 2.13`, `entity 0`, `entity 0.2`). Since cmc T4 the class commands
 * resolve through core `quarkInContextSafe`, so the port falls through the same way.
 *
 * The jar side is `tests/fixtures/class-205/second-dotted-line.svg`, rendered by `scripts/oracle-render.sh`.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { compareSvg } from '../../oracle/svg-conformance/compare.js';

const DIR = new URL('../../fixtures/class-205/', import.meta.url);
const NAME = 'second-dotted-line';

const render = (): string =>
  renderSync(readFileSync(new URL(`${NAME}.puml`, DIR), 'utf8'), { measurer: new DeterministicMeasurer() });

describe('#205 a second dotted line falls through to description', () => {
  it('draws the description diagram the jar draws', () => {
    const ours = render();
    expect(ours).toContain('data-diagram-type="DESCRIPTION"');
    expect(ours.match(/<!--[^>]*-->/g)).toEqual([
      '<!--entity 2.13-->',
      '<!--entity 0-->',
      '<!--entity 0.2-->',
      '<!--link 2.13 to 0-->',
      '<!--link 0.2 to 0-->',
    ]);
  });

  it('equals the jar oracle', () => {
    const jar = readFileSync(new URL(`${NAME}.svg`, DIR), 'utf8');
    expect(compareSvg(render(), jar, 'deterministic').diffs).toEqual([]);
  });
});
