/**
 * dsd T13: what core `svek-edge-input.ts` hands the drawing half for a link's own looks, the first engine to reach them
 * being description: any decor by its enum name, the middle decors, the supplementary colours, and both ends' borders.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:260-268, 947-967, 909-931, 1007-1013,
 *      1147-1151
 */
import { describe, expect, it } from 'vitest';

import { layoutGraph, type DotInputGraph } from '../../../../src/core/graph-layout.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { ColorSequence } from '../../../../src/core/svek/ColorSequence.js';
import { ClusterLayout } from '../../../../src/core/svek/cluster-layout.js';
import { lookupDecors1, lookupDecors2 } from '../../../../src/core/svek/extremity/link-decor.js';
import { labelTableOf } from '../../../../src/core/svek/svek-edge-dot-line.js';
import { lightPaintOf } from '../../../../src/core/svek/svek-edge-input.js';
import { defaultTheme } from '../../../../src/core/theme.js';
import { layOut } from '../../../helpers/description-layout.js';
import { descriptionDiagramOf } from '../../../helpers/description-core-dot.js';
import { parseDescriptionLines } from '../../../helpers/description-parse.js';

const measurer = new DeterministicMeasurer();

function inputsOf(...lines: string[]) {
  const ast = parseDescriptionLines('component A', 'component B', ...lines);
  return layOut(ast, defaultTheme, measurer).edges.map((e) => e.input);
}

describe('svek-edge-input: the decors of a LinkType', () => {
  it('every decor but the plain arrow travels by its name, which the drawing half resolves on either side', () => {
    const inputs = inputsOf('A *--> B', 'A #--o B', 'A ^-- B');
    expect(inputs.map((i) => [i.tailDecor, i.headDecor])).toEqual([
      ['COMPOSITION', '>'],
      ['SQUARE', 'AGGREGATION'],
      ['EXTENDS', undefined],
    ]);
    expect([lookupDecors1('SQUARE'), lookupDecors2(' AGGREGATION ')]).toEqual(['SQUARE', 'AGGREGATION']);
    expect([lookupDecors1('square'), lookupDecors2('aggregation')]).toEqual([undefined, undefined]);
  });

  // `0)` is CIRCLE_CIRCLED1 and `(0` CIRCLE_CIRCLED2 (`CommandLinkElement.java:165-173`).
  it('a middle decor is filled with the background, or with arrowLollipopColor', () => {
    const decorOf = (...lines: string[]) => inputsOf(...lines)[0]!.middleDecor;
    expect(decorOf('A -0- B')).toEqual({ decor: 'circle', backColor: '#FFFFFF', diagramBackColor: '#FFFFFF' });
    expect(decorOf('A -(0)- B')?.decor).toBe('circleCircled');
    expect(decorOf('A -0)- B')?.decor).toBe('circleCircled1');
    expect(decorOf('A -(0- B')?.decor).toBe('circleCircled2');
    expect(decorOf('skinparam arrowLollipopColor red', 'A -0- B')?.backColor).toBe('#FF0000');
    expect(decorOf('A -- B')).toBeUndefined();
  });
});

describe('svek-edge-input: colours and borders', () => {
  it('each colour after the first is a supplementary path', () => {
    const [twice, once] = inputsOf('A -[#red;#blue;#00FF00]-> B', 'A -[#red]-> B');
    expect(twice!.supplementaryColors!.map((c) => lightPaintOf(c as object))).toEqual(['#0000FF', '#00FF00']);
    expect(once!.supplementaryColors).toBeUndefined();
  });

  it('a usecase end is pulled to its ellipse, a component end has no border force', () => {
    const [input] = inputsOf('usecase U', 'U --> A');
    const at = { x: 0, y: 0 };
    expect(input!.magnet1).toBeDefined();
    expect(input!.magnet2!.getForceAt(at, undefined as never)).toEqual({ dx: 0, dy: 0 });
  });

  it('the label table grows by twice the shield, is halved for a HALF_* note, then truncated', () => {
    const dim = { width: 41.9, height: 13.6 };
    expect(labelTableOf(dim, { labelShield: 0, divideLabelWidthByTwo: false })).toEqual({ width: 41, height: 13 });
    expect(labelTableOf(dim, { labelShield: 7, divideLabelWidthByTwo: false })).toEqual({ width: 55, height: 27 });
    expect(labelTableOf(dim, { labelShield: 7, divideLabelWidthByTwo: true })).toEqual({ width: 27, height: 27 });
  });
});

describe('the frame of the solved pass', () => {
  const GRAPH: DotInputGraph = {
    nodes: [
      { id: 'a', width: 50, height: 30 },
      { id: 'b', width: 70, height: 30 },
    ],
    edges: [{ id: 'e', from: 'a', to: 'b' }],
    rankdir: 'TB',
  } as unknown as DotInputGraph;

  it('svekFrame leaves every position where it was read, originShift being the difference', () => {
    const shifted = layoutGraph(GRAPH);
    const shift = shifted.originShift!;
    const kept = layoutGraph(GRAPH, { svekFrame: true });
    expect(kept.originShift).toEqual({ x: 0, y: 0 });
    expect(shift).not.toEqual({ x: 0, y: 0 });
    for (const [i, node] of kept.nodes.entries()) {
      expect(node.x).toBeCloseTo(shifted.nodes[i]!.x + shift.x, 6);
      expect(node.y).toBeCloseTo(shifted.nodes[i]!.y + shift.y, 6);
    }
  });

  it('a cluster box moves by its two corners, its size their difference (RectangleArea.java:60-70)', () => {
    const diagram = descriptionDiagramOf('package P {', 'component A', '}');
    const group = [...diagram.groups()][0]!;
    const root = ClusterLayout.root(undefined, diagram, new ColorSequence(), group);
    root.setPosition(0.1, 0.2, 0.7, 10);
    root.moveDelta(0.2, 100);
    const area = root.getRectangleArea()!;
    expect(area.width).toBe(0.1 + 0.7 + 0.2 - (0.1 + 0.2));
    expect(area.height).toBe(0.2 + 10 + 100 - (0.2 + 100));
  });
});
