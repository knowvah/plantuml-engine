/**
 * cdd3-T18: `together { }` in the description engine goes through the same
 * `CucaDiagram` methods as class (`CommandTogether` is registered at
 * `DescriptionDiagramFactory.java:97`; membership per
 * `atmp/CucaDiagram.java:188-194,232,339-353`) and prints through the same
 * `Cluster#printCluster2` (`svek/Cluster.java:550-583`).
 * `jecici-56-bimu826`'s jar DOT holds two root `cluster2tK` subgraphs.
 */
import { describe, it, expect } from 'vitest';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { DescriptionDiagramAST } from '../../../src/diagrams/description/ast.js';
import type { DotInputGraph } from '../../../src/core/graph-layout.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { graphOf } from '../../helpers/description-layout.js';
import { descriptionAst } from './parse-description-ast.js';

function parse(source: string): DescriptionDiagramAST {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'description' };
  return descriptionAst(parseDescription(block));
}

const graph = (source: string): DotInputGraph => graphOf(parse(source), defaultTheme, new DeterministicMeasurer())!;

/** `[id, parent, its own nodes, the nodes of each of its own clusters]` of each block of the graph. */
const membersOf = (g: DotInputGraph): [string, string | undefined, string[], string[][]][] =>
  (g.togethers ?? []).map((t) => [
    t.id,
    t.parentId,
    g.nodes.filter((n) => n.together === t.id).map((n) => n.id),
    (g.clusters ?? []).filter((c) => c.together === t.id).map((c) => [...c.nodeIds]),
  ]);

describe('description together membership (CucaDiagram.java:188-194,232,339-353)', () => {
  it('entities created in the block join it; the block adds no node or container', () => {
    const source = 'component A\ntogether {\ncomponent B\ncomponent C\n}\ncomponent D';
    expect(membersOf(graph(source))).toEqual([['__together_0', undefined, ['B', 'C'], []]]);
    expect(parse(source).nodes.map((n) => n.id)).toEqual(['A', 'B', 'C', 'D']);
  });

  it('a container opened in the block joins it; its own children do not', () => {
    const source = 'together {\nnode N {\ncomponent X\n}\ncomponent Y\n}';
    expect(membersOf(graph(source))).toEqual([['__together_0', undefined, ['Y'], [['X']]]]);
  });

  it('a nested block takes the enclosing one as parent', () => {
    const source = 'together {\ntogether {\ncomponent X\n}\n}\ncomponent Y';
    expect(membersOf(graph(source))).toEqual([
      ['__together_0', undefined, [], []],
      ['__together_1', '__together_0', ['X'], []],
    ]);
  });

  it('a linked member keeps its block', () => {
    const source = 'component A\ntogether {\ncomponent B\n}\nA --> B';
    expect(membersOf(graph(source))).toEqual([['__together_0', undefined, ['B'], []]]);
  });
});
