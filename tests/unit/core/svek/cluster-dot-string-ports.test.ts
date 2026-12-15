/**
 * `ClusterDotString` for a cluster that holds ports (`hasPort`), and the port leaf's own node
 * (`SvekNode#appendLabelHtmlSpecialForPort`), printed by the core driver from description sources.
 */
import { describe, expect, it } from 'vitest';
import { renderSync } from '../../../../src/index.js';
import { captureGraphs } from '../../../helpers/capture-graphs.js';
import { coreDotOf } from '../../../helpers/description-core-dot.js';

const BOTH = ['component Box {', 'portin pin', 'portout pout', 'component X', '}', 'pin --> X', 'X --> pout'];

describe('ClusterDotString with ports (ClusterDotString.java:133-139, 174-183)', () => {
  it('ranks the inputs source and the outputs below the content, and hangs the title on empty()', () => {
    const { graph, uid } = coreDotOf(BOTH);
    const [box] = graph.clusters!;
    const empty = `za${uid('Box')}`;
    expect(box!.portRanks).toEqual([
      { rank: 'source', nodeIds: [uid('pin')] },
      { rank: 'same', nodeIds: [uid('pout')], below: { contentIds: [uid('X')], portoutIds: [uid('pout')] } },
    ]);
    expect(box!.portAnchorId).toBe(empty);
    expect(box!.portRanksLabelOnEe).toBeUndefined();
    expect(box!.borderPointAncestorWrap).toBeUndefined();
    expect(box!.innerMarginLevels).toBeUndefined();
    expect(box!.label).toBe('[Box]');
    expect(box!.titleTableWidth).toBeUndefined();
    expect(box!.nodeIds).toContain(empty);
    const anchor = graph.nodes.find((n) => n.id === empty)!;
    expect(anchor.shape).toBe('rect');
    expect(anchor.width).toBeCloseTo(0.72, 10);
    expect(anchor.groupAnchorAlsoPoint).toBeUndefined();
    expect(anchor.titleLabelWidth).toBeGreaterThan(0);
  });

  it('declares empty() as the special point first, inside "a"/"i", when a line names the group', () => {
    const { graph, uid } = coreDotOf([...BOTH, 'component Y', 'Y --> Box']);
    const [box] = graph.clusters!;
    const anchors = graph.nodes.filter((n) => n.id === `za${uid('Box')}`);
    expect(box!.borderPointAncestorWrap).toBe(true);
    expect(anchors).toHaveLength(1);
    expect(anchors[0]!.shape).toBe('rect');
    expect(anchors[0]!.groupAnchorAlsoPoint).toBe(true);
  });

  it('writes no table on empty() for a group without a title', () => {
    const { graph, uid } = coreDotOf(['component " " as Box {', 'portin pin', 'component X', '}', 'pin --> X']);
    const anchor = graph.nodes.find((n) => n.id === `za${uid('Box')}`)!;
    expect(anchor.shape).toBe('rect');
    expect(graph.clusters![0]!.portRanks).toEqual([{ rank: 'source', nodeIds: [uid('pin')] }]);
  });
});

describe('ClusterDotStringKermor with ports (ClusterDotStringKermor.java:123, 154, 231-245)', () => {
  it('prints the two ranks only: no chain, so no empty() node', () => {
    const { graph, uid } = coreDotOf(['!pragma kermor on', ...BOTH]);
    const [box] = graph.clusters!;
    expect(box!.portRanks).toEqual([
      { rank: 'source', nodeIds: [uid('pin')] },
      { rank: 'same', nodeIds: [uid('pout')], below: { contentIds: [uid('X')], portoutIds: [uid('pout')] } },
    ]);
    expect(box!.portAnchorId).toBeUndefined();
    expect(box!.titleTableWidth).toBeGreaterThan(0);
    expect(graph.nodes.some((n) => n.id === `za${uid('Box')}`)).toBe(false);
  });
});

describe('ClusterDotStringKermor with entry and exit points only (ClusterDotStringKermor.java:123, 154)', () => {
  const STATE = [
    '@startuml',
    '!pragma kermor on',
    'state Box {',
    'state pin <<entrypoint>>',
    'state pout <<exitpoint>>',
    'state X',
    'pin --> X',
    'X --> pout',
    '}',
    '@enduml',
  ].join('\n');

  it('prints the two ranks and the title in gamma, with no ee label and no empty() node', () => {
    const graph = captureGraphs(() => void renderSync(STATE)).at(-1)!;
    const [box] = graph.clusters!;
    const ports = graph.nodes.filter((n) => n.isPort === true).map((n) => n.id);
    expect(ports).toHaveLength(2);
    expect(box!.portRanks).toEqual([
      { rank: 'source', nodeIds: [ports[0]] },
      { rank: 'sink', nodeIds: [ports[1]] },
    ]);
    expect(box!.portAnchorId).toBeUndefined();
    expect(box!.portRanksLabelOnEe).toBeUndefined();
    expect(box!.titleTableWidth).toBeGreaterThan(0);
    expect(box!.nodeIds).toHaveLength(3);
  });
});

describe('a port leaf (SvekNode.java:168-250)', () => {
  it('is a plaintext PORT table padded by 10 when its label is 40 wide or less', () => {
    const { graph, uid } = coreDotOf(BOTH, { portLabelWidth: 40 });
    const pin = graph.nodes.find((n) => n.id === uid('pin'))!;
    expect([pin.shape, pin.isPort, pin.portPad, pin.width, pin.height]).toEqual(['plaintext', true, 10, 12, 12]);
  });

  it('is a plaintext PORT table padded by the label less 40, 10 at least, when wider', () => {
    const padOf = (labelWidth: number) => {
      const { graph, uid } = coreDotOf(BOTH, { portLabelWidth: labelWidth });
      const pin = graph.nodes.find((n) => n.id === uid('pin'))!;
      return [pin.shape, pin.isPort, pin.portPad];
    };
    expect(padOf(41)).toEqual(['plaintext', true, 10]);
    expect(padOf(75)).toEqual(['plaintext', true, 35]);
  });
});
