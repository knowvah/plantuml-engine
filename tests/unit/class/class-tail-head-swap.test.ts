/**
 * The quantifier and the role of a class link stay with their own end when the link is inverted: `Link#getInv`
 * swaps both pairs with the entities (`abel/Link.java:145-146`, `LinkArg.java:115-117`), and `CommandLinkClass`
 * inverts a link once, for `-left-` and `-up-` (`CommandLinkClass.java:362-364`). The DOT reserves `taillabel` and
 * `headlabel` tables, so the test reads which end got which size.
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';
import { captureGraphs } from '../../helpers/capture-graphs.js';
import { parseClassLines } from '../../helpers/class-parse.js';
import { classGraphOf } from '../../helpers/class-solved.js';

/** `"0..*"` and `"1"` at the quantifier font, 13: the tables of givoli-70-rade072's DOT. */
const MANY = [19, 13];
const ONE = [7, 13];

/** The one link of `line`: its DOT ends and the tables on them. */
function endsOf(line: string): { from: string; to: string; tail: unknown; head: unknown } {
  const { from, to, attributes } = classGraphOf(parseClassLines('class A', 'class B', line)).edges[0]!;
  const { tailLabelWidth, tailLabelHeight, headLabelWidth, headLabelHeight } = attributes!;
  return { from, to, tail: [tailLabelWidth, tailLabelHeight], head: [headLabelWidth, headLabelHeight] };
}

describe('T11: each quantifier is reserved at its own end', () => {
  it.each(['<|--', '<..', '<|..', '<--*', '<--o', '--', '*--'])('A "0..*" %s "1" B: tail A, head B', (arrow) => {
    expect(endsOf(`A "0..*" ${arrow} "1" B`)).toEqual({ from: 'A', to: 'B', tail: MANY, head: ONE });
  });

  it.each(['<-left-', '<-up-'])('A "0..*" %s "1" B is inverted: tail B, head A', (arrow) => {
    expect(endsOf(`A "0..*" ${arrow} "1" B`)).toEqual({ from: 'B', to: 'A', tail: ONE, head: MANY });
  });

  it('givoli-70-rade072: taillabel 19x13, headlabel 7x13 on the link whose tail has a "0..*"', () => {
    const puml = readFileSync('test-results/dot-cache/class/givoli-70-rade072/in.puml', 'utf8');
    const graphs = captureGraphs(() => renderSync(puml, { measurer: new DeterministicMeasurer() }));
    const boxes = graphs
      .flatMap((g) => g.edges)
      .map(({ attributes: a }) => [a?.tailLabelWidth, a?.tailLabelHeight, a?.headLabelWidth, a?.headLabelHeight])
      .filter(([tail]) => tail === MANY[0]);
    expect(boxes).toEqual([[...MANY, ...ONE]]);
  });
});

describe('T17: a role that stands in for the quantifier follows the same swap', () => {
  const width = (text: string): number =>
    Math.trunc(new DeterministicMeasurer().measure(text, { family: 'SansSerif', size: 13 }).width);
  const OWNER = [width('owner'), 13];
  const CHILD = [width('child'), 13];

  it('inverted: the tail takes the role of B', () => {
    expect(OWNER).not.toEqual(CHILD);
    expect(endsOf('A /owner <-up- /child B')).toEqual({ from: 'B', to: 'A', tail: CHILD, head: OWNER });
  });

  it('not inverted: the tail takes the role of A', () => {
    expect(endsOf('A /owner -- /child B')).toEqual({ from: 'A', to: 'B', tail: OWNER, head: CHILD });
  });
});
