/** @see src/core/svek/PortoutRanking.ts */
import { describe, expect, it } from 'vitest';
import { portoutRanking, type PortoutContentCluster } from '../../../../src/core/svek/PortoutRanking.js';

const OUT = { id: 'out', portout: true };
const EXIT = { id: 'exit', portout: false };
const EMPTY: PortoutContentCluster = { nodes: [], children: [] };

describe('portoutRanking (PortoutRanking.java:79-145)', () => {
  it('keeps the sink group without a portout or without content', () => {
    const content: PortoutContentCluster = { nodes: [{ id: 'n', normal: true }], children: [] };
    expect(portoutRanking([EXIT], content)).toBeUndefined();
    expect(portoutRanking([OUT], EMPTY)).toBeUndefined();
    expect(portoutRanking([OUT], { nodes: [{ id: 'out', normal: false }], children: [] })).toBeUndefined();
  });

  it('puts every output on one rank, the portouts below the content', () => {
    const cluster: PortoutContentCluster = {
      nodes: [
        { id: 'out', normal: false },
        { id: 'n', normal: true },
      ],
      children: [{ nodes: [{ id: 'inner-port', normal: false }], children: [] }],
    };
    expect(portoutRanking([EXIT, OUT], cluster)).toEqual({
      rank: 'same',
      nodeIds: ['exit', 'out'],
      below: { contentIds: ['n', 'inner-port'], portoutIds: ['out'] },
    });
  });
});
