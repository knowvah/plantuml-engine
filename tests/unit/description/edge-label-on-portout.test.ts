/**
 * An edge to a `portout` keeps its label: every port is a table with a `P` cell (`SvekNode#appendLabelHtmlSpecialForPort`),
 * so graphviz finds the port the edge names and places the label. With the plain-rect ports of older jars it answered
 * "port P unrecognized" and the label was dropped, which is what the fixture's text says. Fixture: component/cuxelu-66-zopu195 (jar `in.svg`).
 */
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderSync } from '../../../src/index.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { compareSvg } from '../../oracle/svg-conformance/compare.js';

const DIR = join(dirname(fileURLToPath(import.meta.url)), '..', '..', 'fixtures', 'description-edge-label');

describe('edge label on a portout', () => {
  it('draws the label of an edge to a portout, like the jar', () => {
    const puml = readFileSync(join(DIR, 'portout-label.puml'), 'utf8');
    const jar = readFileSync(join(DIR, 'portout-label.svg'), 'utf8');
    const ours = renderSync(puml, { measurer: new DeterministicMeasurer() });
    expect(ours).toContain('label not shown');
    expect(jar).toContain('label not shown');
    expect(compareSvg(ours, jar, 'deterministic').diffs).toEqual([]);
  });
});
