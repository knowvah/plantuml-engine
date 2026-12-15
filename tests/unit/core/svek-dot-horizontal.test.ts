/** Horizontal links inside a container (upstream #1825). @see src/core/svek-dot-horizontal.ts */
import { describe, expect, it } from 'vitest';
import type { DotInputGraph } from '../../../src/core/graph-layout.types.js';
import { printedClusters } from '../../../src/core/svek-dot-horizontal.js';

const node = (id: string): DotInputGraph['nodes'][number] => ({ id, width: 10, height: 10 });
const flat = (from: string, to: string): DotInputGraph['edges'][number] => ({
  id: `${from}-${to}`,
  from,
  to,
  attributes: { minLen: 0 },
});

function graph(edges: DotInputGraph['edges'], extra: Partial<DotInputGraph> = {}): DotInputGraph {
  return {
    nodes: ['X', 'Y', 'A', 'B'].map(node),
    edges,
    clusters: [
      { id: 'p', nodeIds: ['X', 'Y'] },
      { id: 'q', nodeIds: ['A'], parentId: 'p' },
      { id: 'r', nodeIds: ['B'], parentId: 'p' },
    ],
    ...extra,
  };
}

const ids = (input: DotInputGraph): string[] => printedClusters(input).map((c) => c.id);

describe('printedClusters', () => {
  it('changes nothing when no horizontal link reaches a sub-cluster', () => {
    const input = graph([flat('X', 'Y'), { id: 'e', from: 'A', to: 'X' }]);
    expect(printedClusters(input)).toEqual(input.clusters);
  });

  it('wraps the plain end and declares the tail first', () => {
    const printed = printedClusters(graph([flat('A', 'X')]));
    expect(printed).toEqual([
      { id: 'p', nodeIds: ['Y'], hasMovedNodes: true },
      { id: 'q', nodeIds: ['A'], parentId: 'p' },
      { id: 'ph0', nodeIds: ['X'], isTogether: true, parentId: 'p' },
      { id: 'r', nodeIds: ['B'], parentId: 'p' },
    ]);
  });

  it('reorders two sub-clusters without wrapping anything', () => {
    expect(ids(graph([flat('B', 'A')]))).toEqual(['p', 'r', 'q']);
  });

  it('wraps a plain node joined to a wrapped one as well', () => {
    expect(ids(graph([flat('X', 'A'), flat('Y', 'X')]))).toEqual(['p', 'ph0', 'ph1', 'q', 'r']);
  });

  it('falls back to the declaration order on a cycle', () => {
    expect(ids(graph([flat('A', 'B'), flat('B', 'A')]))).toEqual(['p', 'q', 'r']);
  });

  it.each([{ rankDir: 'LR' as const }, { kermor: true as const }])('does nothing for %j', (extra) => {
    expect(ids(graph([flat('B', 'A')], extra))).toEqual(['p', 'q', 'r']);
  });
});
