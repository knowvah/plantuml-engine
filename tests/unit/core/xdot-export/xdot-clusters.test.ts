/**
 * Containers as clusters, and links that end at one (#423; ADR-004, decisions 2 and 3), read back from the text
 * that `renderXdotSync` writes.
 */
import { describe, expect, it } from 'vitest';
import { renderXdotSync } from '../../../../src/index.js';
import { askedOf, writtenOps } from '../../../helpers/xdot-export.js';
import { readBack, type ReadBack, type ReadBackTree } from '../../../helpers/xdot-graph.js';

function result(...body: string[]): Extract<ReturnType<typeof renderXdotSync>, { kind: 'graph' }> {
  const read = renderXdotSync(['@startuml', ...body, '@enduml'].join('\n'));
  if (read.kind !== 'graph') throw new Error(`expected a graph, got ${JSON.stringify(read)}`);
  return read;
}

function read(...body: string[]): ReadBack {
  return readBack(result(...body).xdot);
}

/** The attributes of the subgraph `name`. */
function clusterOf(graph: ReadBack, name: string): Record<string, string> {
  return graph.subgraphs.find((subgraph) => subgraph.name === name)!.attributes;
}

function nodeOf(graph: ReadBack, name: string): Record<string, string> {
  return graph.nodes.find((node) => node.name === name)!.attributes;
}

/** Each edge as `tail -> head`, with what a reader can ask of it. */
function edgesOf(graph: ReadBack): [string, Record<string, string>][] {
  return graph.edges.map((edge) => [`${edge.tail} -> ${edge.head}`, askedOf(edge.attributes)]);
}

/** The texts a drawing writes. */
function textsOf(drawing: string | undefined): string[] {
  return writtenOps(drawing ?? '').flatMap((op) => (op.op === 'T' ? [op.text!] : []));
}

/** `x,y` as two numbers. */
function pointOf(text: string): [number, number] {
  const [x, y] = text.split(',').map(Number);
  return [x!, y!];
}

/** `bb` as left, bottom, right, top. */
function boxOf(attributes: Record<string, string>): number[] {
  return attributes['bb']!.split(',').map(Number);
}

function isInside([x, y]: [number, number], [left, bottom, right, top]: number[], slack = 0): boolean {
  return x >= left! - slack && x <= right! + slack && y >= bottom! - slack && y <= top! + slack;
}

const NESTED = [
  'actor U',
  'package "Web tier" as web <<layer>> #LightYellow {',
  '  component fe',
  '  node inner {',
  '    database db',
  '    queue q',
  '  }',
  '}',
  'cloud other {',
  '  component x',
  '}',
  'package empty {',
  '}',
  'U --> fe',
];

describe('a container is a cluster', () => {
  const graph = read(...NESTED);

  it('nests the clusters and the nodes as the source nests the elements', () => {
    const tree: ReadBackTree = {
      nodes: ['U', 'empty'],
      clusters: {
        cluster_web: {
          nodes: ['web.fe'],
          clusters: { 'cluster_web.inner': { nodes: ['web.inner.db', 'web.inner.q'], clusters: {} } },
        },
        cluster_other: { nodes: ['other.x'], clusters: {} },
      },
    };
    expect(graph.tree).toEqual(tree);
  });

  it('writes what a node has: the title as label, the kind, the alias, the stereotypes, the package, the line', () => {
    expect(askedOf(clusterOf(graph, 'cluster_web'))).toEqual({
      label: 'Web tier',
      type: 'package',
      alias: 'web',
      stereotype: 'layer',
      line: '3',
      fillcolor: '#ffffe0',
      bb: clusterOf(graph, 'cluster_web')['bb'],
    });
    expect(askedOf(clusterOf(graph, 'cluster_other'))).toMatchObject({ label: 'other', type: 'cloud', line: '10' });
  });

  it('empties in a cluster what the cluster around it has and it has not: a subgraph takes those over', () => {
    expect(askedOf(clusterOf(graph, 'cluster_web.inner'))).toEqual({
      label: 'inner',
      type: 'node',
      alias: 'inner',
      stereotype: '',
      package: 'web',
      line: '5',
      fillcolor: '',
      bb: clusterOf(graph, 'cluster_web.inner')['bb'],
    });
  });

  it('draws the box in the cluster and the title as its label, and nothing of it on the page', () => {
    const web = clusterOf(graph, 'cluster_web');
    expect(writtenOps(web['_draw_']!).some((op) => op.op === 'b' || op.op === 'B')).toBe(true);
    expect(textsOf(web['_draw_'])).toEqual([]);
    expect(textsOf(web['_ldraw_'])).toEqual(['Web tier', '«layer»']);
    expect(textsOf(clusterOf(graph, 'cluster_web.inner')['_ldraw_'])).toEqual(['inner']);
    // The page: its background, and no shape of a container.
    expect(writtenOps(graph.graph['_draw_']!).filter((op) => /^[PpBbLEeT]$/.test(op.op))).toHaveLength(1);
  });

  it('holds each cluster inside the one around it, and each node inside its cluster', () => {
    const [web, inner] = [boxOf(clusterOf(graph, 'cluster_web')), boxOf(clusterOf(graph, 'cluster_web.inner'))];
    expect(isInside([inner[0]!, inner[1]!], web) && isInside([inner[2]!, inner[3]!], web)).toBe(true);
    expect(isInside(pointOf(nodeOf(graph, 'web.inner.db')['pos']!), inner)).toBe(true);
    expect(isInside(pointOf(nodeOf(graph, 'web.fe')['pos']!), web)).toBe(true);
    expect(isInside(pointOf(nodeOf(graph, 'web.fe')['pos']!), inner)).toBe(false);
  });

  it('writes a package that holds nothing as a node: it is drawn as a leaf', () => {
    expect(askedOf(nodeOf(graph, 'empty'))).toEqual({ label: 'empty', type: 'package', alias: 'empty', line: '13' });
    expect(graph.subgraphs.map((subgraph) => subgraph.name)).not.toContain('cluster_empty');
  });

  it('has no anchor and no `compound` while no link ends at a container', () => {
    expect(graph.nodes.map((node) => node.name).sort()).toEqual(
      ['U', 'empty', 'other.x', 'web.fe', 'web.inner.db', 'web.inner.q'].sort(),
    );
    expect(graph.graph['compound']).toBeUndefined();
  });

  it('counts the elements that are nodes: a cluster is none', () => {
    expect(result(...NESTED)).toMatchObject({ nodes: 6, edges: 1 });
  });
});

const LINKED = [
  'actor U',
  'package web {',
  '  component fe',
  '}',
  'cloud other {',
  '  component x',
  '}',
  'U --> web : to package',
  'web --> other : package to package',
  'web --> fe : own child',
  'U --> web : again',
];

describe('a link that ends at a container', () => {
  const written = result(...LINKED);
  const graph = readBack(written.xdot);

  it('is an edge that ends at the name of the container, and says which cluster with lhead or ltail', () => {
    expect(edgesOf(graph)).toEqual([
      ['U -> web', { label: 'to package', type: 'dependency', line: '9', lhead: 'cluster_web' }],
      [
        'web -> other',
        {
          label: 'package to package',
          type: 'dependency',
          line: '10',
          ltail: 'cluster_web',
          lhead: 'cluster_other',
        },
      ],
      ['web -> web.fe', { label: 'own child', type: 'dependency', line: '11', ltail: 'cluster_web' }],
      ['U -> web', { label: 'again', type: 'dependency', line: '12', lhead: 'cluster_web' }],
    ]);
    expect(graph.graph['compound']).toBe('true');
  });

  it('gives a linked container one anchor: a node of its name, inside its cluster, before what it holds', () => {
    expect(graph.tree).toEqual({
      nodes: ['U'],
      clusters: {
        cluster_web: { nodes: ['web', 'web.fe'], clusters: {} },
        cluster_other: { nodes: ['other', 'other.x'], clusters: {} },
      },
    });
  });

  it('writes an anchor with nothing to see and no text: a point at the middle of the box', () => {
    const [left, bottom, right, top] = boxOf(clusterOf(graph, 'cluster_web'));
    const anchor = nodeOf(graph, 'web');
    expect(anchor).toEqual({
      shape: 'none',
      style: 'invis',
      label: '',
      pos: anchor['pos'],
      width: '0',
      height: '0',
    });
    const [x, y] = pointOf(anchor['pos']!);
    expect(x).toBeCloseTo((left! + right!) / 2, 1);
    expect(y).toBeCloseTo((bottom! + top!) / 2, 1);
  });

  it('finds no helper by a text the author wrote, other than the name of the container itself', () => {
    const anchors = graph.nodes.filter((node) => node.attributes['style'] === 'invis');
    expect(anchors.map((node) => node.name)).toEqual(['web', 'other']);
    for (const anchor of anchors) {
      expect(
        Object.keys(anchor.attributes).filter((key) => /draw_$|^alias$|^type$|^line$|^tooltip$/.test(key)),
      ).toEqual([]);
    }
    expect(written).toMatchObject({ nodes: 3, edges: 4 });
  });

  it('routes each edge from its tail to its head, as the link is drawn: clipped at the box of the container', () => {
    const [web, other] = [boxOf(clusterOf(graph, 'cluster_web')), boxOf(clusterOf(graph, 'cluster_other'))];
    const ends = graph.edges.map((edge) => {
      const points = edge.attributes['pos']!.split(' ').map(pointOf);
      return [points[0]!, points.at(-1)!] as const;
    });
    const NEAR = 12; // an arrowhead is between the line and the box
    // U -> web: starts outside the package, ends at its border
    expect(isInside(ends[0]![0], web)).toBe(false);
    expect(isInside(ends[0]![1], web, NEAR)).toBe(true);
    // web -> other
    expect(isInside(ends[1]![0], web, 1)).toBe(true);
    expect(isInside(ends[1]![1], other, NEAR)).toBe(true);
    // web -> web.fe: ends at the child
    const fe = pointOf(nodeOf(graph, 'web.fe')['pos']!);
    const far = (point: [number, number]): number => Math.hypot(point[0] - fe[0], point[1] - fe[1]);
    expect(far(ends[2]![1])).toBeLessThan(far(ends[2]![0]));
  });

  it('keeps the drawing of the link in the edge: its line, its arrowhead and its label', () => {
    const edge = graph.edges[0]!.attributes;
    expect(writtenOps(edge['_draw_']!).some((op) => op.op === 'B')).toBe(true);
    expect(writtenOps(edge['_hdraw_']!).some((op) => op.op === 'P')).toBe(true);
    expect(textsOf(edge['_ldraw_'])).toEqual(['to package']);
    expect(textsOf(graph.graph['_draw_'])).toEqual([]);
  });
});

describe('containers: the cases around', () => {
  it('nests a port in the cluster of its component, and ends a link at it as at any node', () => {
    const graph = read('component C {', '  portin pin', '  component inside', '}', 'component out', 'out --> pin');
    expect(graph.tree).toEqual({
      nodes: ['out'],
      clusters: { cluster_C: { nodes: ['C.pin', 'C.inside'], clusters: {} } },
    });
    expect(edgesOf(graph)).toEqual([['out -> C.pin', { type: 'dependency', line: '7' }]]);
  });

  it('leaves out a hidden container with what it holds and the links that end at it', () => {
    const graph = read('component a', 'package hid {', '  component h', '}', 'a --> hid', 'a --> h', 'hide hid');
    expect(graph.tree).toEqual({ nodes: ['a'], clusters: {} });
    expect(graph.edges).toEqual([]);
    expect(graph.graph['compound']).toBeUndefined();
  });

  it('ends a link of a container to itself at its one anchor, twice', () => {
    const graph = read('frame F {', '  component c', '}', 'F --> F : self');
    expect(edgesOf(graph)).toEqual([
      ['F -> F', { label: 'self', type: 'dependency', line: '5', ltail: 'cluster_F', lhead: 'cluster_F' }],
    ]);
    expect(graph.tree).toEqual({ nodes: [], clusters: { cluster_F: { nodes: ['F', 'F.c'], clusters: {} } } });
  });

  it('links a container to one inside it, and a node to a container two levels down', () => {
    const graph = read(
      'package P1 {',
      '  package P2 {',
      '    component deep',
      '  }',
      '}',
      'component out',
      'P1 --> P2',
      'out --> P2',
    );
    expect(edgesOf(graph)).toEqual([
      ['P1 -> P1.P2', { type: 'dependency', line: '8', ltail: 'cluster_P1', lhead: 'cluster_P1.P2' }],
      ['out -> P1.P2', { type: 'dependency', line: '9', lhead: 'cluster_P1.P2' }],
    ]);
    expect(graph.tree).toEqual({
      nodes: ['out'],
      clusters: {
        cluster_P1: {
          nodes: ['P1'],
          clusters: { 'cluster_P1.P2': { nodes: ['P1.P2', 'P1.P2.deep'], clusters: {} } },
        },
      },
    });
  });
});
