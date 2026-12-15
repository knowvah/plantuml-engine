/**
 * ddd-T5e, D8: the names of `usecase/fepuvo-06` hold runs of dashes, which both sides escape until no comment holds
 * `--` (`XmlWriter.java`, upstream's fix of plantuml/plantuml#3098), so the two documents compare whole.
 */
import { readFileSync } from 'node:fs';

import { describe, expect, it } from 'vitest';

import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { compareSvg } from '../../oracle/svg-conformance/compare.js';

const STEM = 'tests/fixtures/ddd-T5e/fepuvo-06-rugi981';
const COMMENT = /<!--[\s\S]*?-->/g;

const jar = readFileSync(`${STEM}.svg`, 'utf8');
const renderOptions = { jarCompatibleStyleInput: true, measurer: new DeterministicMeasurer() };
const ours = renderSync(readFileSync(`${STEM}.puml`, 'utf8'), renderOptions);

describe('usecase/fepuvo-06 (D8)', () => {
  it('equals the jar, comments included', () => {
    expect(compareSvg(ours, jar, 'deterministic').diffs).toEqual([]);
  });

  it('no comment body holds --, in ours or in the jar', () => {
    for (const svg of [ours, jar]) {
      const bodies = (svg.match(COMMENT) ?? []).map((comment) => comment.slice('<!--'.length, -'-->'.length));
      expect(bodies.length).toBeGreaterThan(0);
      expect(bodies.filter((body) => body.includes('--'))).toEqual([]);
    }
  });
});
