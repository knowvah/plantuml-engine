/**
 * The `together { }` blocks, the packed groups and the DOMAIN/REQUIREMENT groups of a core svek pass, read off the
 * `DotInputGraph` the driver lays description sources out with, and the subgraphs the seam prints from it.
 */
import { describe, expect, it } from 'vitest';
import { toSvekDot } from '../../../../src/core/svek-dot-emit.js';
import { coreDotOf } from '../../../helpers/description-core-dot.js';

const together = (id: string, parentId?: string) => (parentId === undefined ? { id } : { id, parentId });

describe('together blocks (Cluster.java:531-596)', () => {
  it('marks the leaves created in the block, and lists the block once', () => {
    const { graph, uid } = coreDotOf(['component A', 'together {', 'component B', 'component C', '}', 'component D']);
    expect(graph.togethers).toEqual([together('__together_0')]);
    expect(graph.nodes.map((n) => [n.id, n.together])).toEqual([
      [uid('A'), undefined],
      [uid('B'), '__together_0'],
      [uid('C'), '__together_0'],
      [uid('D'), undefined],
    ]);
  });

  it('marks a group opened in the block, not what the group holds', () => {
    const { graph, uid } = coreDotOf(['together {', 'node N {', 'component X', '}', 'component Y', '}']);
    expect(graph.togethers).toEqual([together('__together_0')]);
    expect(graph.clusters!.map((c) => c.together)).toEqual(['__together_0']);
    expect(graph.nodes.filter((n) => n.together !== undefined).map((n) => n.id)).toEqual([uid('Y')]);
  });

  it('lists a nested block after the one that holds it (addTogetherWithParents)', () => {
    const { graph, uid } = coreDotOf(['together {', 'together {', 'component X', '}', '}', 'component Z']);
    expect(graph.togethers).toEqual([together('__together_0'), together('__together_1', '__together_0')]);
    expect(graph.nodes.find((n) => n.id === uid('X'))!.together).toBe('__together_1');
  });

  it('has no togethers entry without a block', () => {
    const { graph } = coreDotOf(['component A', 'component B']);
    expect(graph.togethers).toBeUndefined();
    expect(graph.nodes.map((n) => 'together' in n)).toEqual([false, false]);
  });
});

describe('packed groups (ClusterDotString.java:82-88)', () => {
  const PACKED = [
    '!pragma useIntermediatePackages false',
    'package p1 {',
    'package p2 {',
    'component X',
    'component Y',
    '}',
    '}',
  ];

  it('prints the child under the packed group with no cluster around it', () => {
    const { graph, uid } = coreDotOf(PACKED);
    expect(graph.clusters!.map((c) => [c.label, c.nodeIds, c.parentId])).toEqual([
      ['[p1.p2]', [uid('X'), uid('Y')], undefined],
    ]);
  });

  it('hangs the child on the nearest printed ancestor', () => {
    const { graph } = coreDotOf([PACKED[0]!, 'package top {', 'component T', ...PACKED.slice(1), '}']);
    const [top, inner] = graph.clusters!;
    expect(graph.clusters).toHaveLength(2);
    expect([top!.label, top!.parentId]).toEqual(['[top]', undefined]);
    expect([inner!.label, inner!.parentId]).toEqual(['[p1.p2]', top!.id]);
  });

  it("keeps the child in the packed group's together: printTogether opened the subgraph around both", () => {
    const { graph } = coreDotOf([PACKED[0]!, 'together {', ...PACKED.slice(1), '}', 'component Z']);
    expect(graph.togethers).toEqual([together('__together_0')]);
    expect(graph.clusters!.map((c) => [c.label, c.together])).toEqual([['[p1.p2]', '__together_0']]);
    expect(toSvekDot(graph)).toContain('subgraph clusterroott0 {');
  });

  it('is printed under kermor, whose printer has no packed test (ClusterDotStringKermor.java:69-165)', () => {
    const { graph } = coreDotOf(['!pragma kermor on', ...PACKED]);
    expect(graph.clusters!.map((c) => c.label)).toEqual(['[p1]', '[p1.p2]']);
    expect(graph.clusters![1]!.parentId).toBe(graph.clusters![0]!.id);
  });
});

describe('printGroup takes every group type but CONCURRENT_STATE (GraphvizImageBuilder.java:434-436)', () => {
  it('opens a cluster for a domain and for a requirement with a body', () => {
    const { graph, uid } = coreDotOf([
      'domain "Ctrl" as D {',
      'component X',
      '}',
      'requirement "Need" as R {',
      'component Y',
      '}',
    ]);
    expect(graph.clusters!.map((c) => [c.label, c.nodeIds])).toEqual([
      ['[Ctrl]', [uid('X')]],
      ['[Need]', [uid('Y')]],
    ]);
  });
});
