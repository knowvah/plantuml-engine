/**
 * `extends`/`implements` naming an existing non-leaf entity: `manageExtends` takes `cl2 = quark.getData()` and creates
 * a leaf only when the quark holds none, so the parent may be a package or a note
 * (`CommandCreateClassMultilines.java:356-370`). Each case against its jar oracle in
 * `tests/fixtures/class-extends-entity/` (`scripts/oracle-render.sh`).
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { compareSvg } from '../../oracle/svg-conformance/compare.js';

const DIR = new URL('../../fixtures/class-extends-entity/', import.meta.url);

const read = (name: string, ext: string): string => readFileSync(new URL(`${name}.${ext}`, DIR), 'utf8');

describe('extends/implements an existing group or note (manageExtends)', () => {
  for (const name of ['extends-package', 'implements-note']) {
    it(`${name} equals the jar oracle`, () => {
      const ours = renderSync(read(name, 'puml'), { measurer: new DeterministicMeasurer() });
      expect(compareSvg(ours, read(name, 'svg'), 'deterministic').diffs).toEqual([]);
    });
  }

  it('links the package itself as the parent', () => {
    const ours = renderSync(read('extends-package', 'puml'), { measurer: new DeterministicMeasurer() });
    expect(ours).toContain('<!--reverse link p to A-->');
    expect(ours).toContain('<!--reverse link p to I-->');
  });
});
