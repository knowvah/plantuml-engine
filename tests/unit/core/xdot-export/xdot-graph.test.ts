import { describe, expect, it } from 'vitest';
import {
  ANCHOR_ATTRIBUTES,
  buildXdotGraph,
  elementNodeCount,
  type XdotGraphInput,
} from '../../../../src/core/xdot-export/xdot-graph.js';
import type { XdotLayer } from '../../../../src/core/klimt/drawing/xdot/xdot-graphics.js';
import { UGroupType } from '../../../../src/core/klimt/shape/UGroup.js';
import type { XdotCluster, XdotGraph, XdotStep } from '../../../../src/core/xdot/xdot-types.js';
import type { ReadBackTree } from '../../../helpers/xdot-graph.js';
import { curve, element, elementLayer, linkLayer, linksOf, pageLayer, shape } from '../../../helpers/xdot-export.js';
import { THIN_PEN, xdotText } from '../../../helpers/xdot-graph.js';

const PAGE = { width: 100, height: 60 };

/** The graph of a drawing whose link layers are the links of the diagram, in drawing order, unless `links` says. */
function graphOf(
  input: Omit<XdotGraphInput, 'width' | 'height' | 'links' | 'images'> & Partial<XdotGraphInput>,
): XdotGraph {
  return buildXdotGraph({ ...PAGE, links: linksOf(input.layers), images: new Map(), ...input });
}

/** The names of the nodes and the clusters of a graph, nested as they are. */
function namesOf({ clusters, nodes }: Pick<XdotCluster, 'clusters' | 'nodes'>): ReadBackTree {
  return {
    nodes: nodes.map((node) => node.name),
    clusters: Object.fromEntries(clusters.map((cluster) => [cluster.name, namesOf(cluster)])),
  };
}

describe('buildXdotGraph: nodes', () => {
  it('makes a node of each leaf, named by its path, with its box and the shapes of its group', () => {
    const fe = element('ent2', { path: 'web.fe', x: 5, y: 6, width: 30, height: 12 });
    const elements = [element('ent1', { path: 'web', width: 50, height: 40, children: [fe] })];
    const graph = graphOf({ layers: [elementLayer('ent2', [shape(1), shape(2)])], elements });
    expect(graph.clusters[0]!.nodes).toEqual([
      {
        name: 'web.fe',
        x: 5,
        y: 6,
        width: 30,
        height: 12,
        attributes: { shape: 'box' },
        draw: [shape(1), shape(2)],
        label: [],
      },
    ]);
    expect(graph).toMatchObject({ ...PAGE, attributes: {}, label: [], nodes: [], edges: [] });
  });

  it('puts the steps from the first text on in the label, so that the order of drawing stays', () => {
    const steps = [shape(1), xdotText('name'), shape(2), xdotText('more')];
    const graph = graphOf({ layers: [elementLayer('a', steps)], elements: [element('a')] });
    expect(graph.nodes[0]).toMatchObject({ draw: [shape(1)], label: [xdotText('name'), shape(2), xdotText('more')] });
  });

  it('keeps a leaf that drew nothing, and joins the layers of a leaf that was drawn twice', () => {
    const layers = [elementLayer('a', [shape(1)]), elementLayer('a', [shape(2)])];
    const graph = graphOf({ layers, elements: [element('a'), element('b')] });
    expect(graph.nodes.map((node) => [node.name, node.draw])).toEqual([
      ['a', [shape(1), shape(2)]],
      ['b', []],
    ]);
  });

  it('renames the elements of one path that were made later, a container with the leaves', () => {
    const inner = element('c2', { path: 'p.q', order: 5, children: [element('n3', { path: 'x', order: 1 })] });
    const elements = [
      element('n1', { path: 'x', order: 7 }),
      element('c1', { path: 'p', order: 3, children: [element('n2', { path: 'x', order: 4 }), inner] }),
      element('n4', { path: 'y', order: 2 }),
      element('c3', { path: 'x', order: 6, children: [element('n5', { path: 'p.q', order: 8 })] }),
    ];
    const graph = graphOf({ layers: [], elements });
    // n3 was made first, so it keeps the path wherever it is drawn.
    expect(namesOf(graph)).toEqual({
      nodes: ['x#4', 'y'],
      clusters: {
        cluster_p: { nodes: ['x#2'], clusters: { 'cluster_p.q': { nodes: ['x'], clusters: {} } } },
        'cluster_x#3': { nodes: ['p.q#2'], clusters: {} },
      },
    });
  });

  it('writes the attributes of a leaf before the hint for its outline', () => {
    const elements = [element('a', { attributes: { label: 'A', type: 'component' } })];
    const [node] = graphOf({ layers: [], elements }).nodes;
    expect(Object.entries(node!.attributes)).toEqual([
      ['label', 'A'],
      ['type', 'component'],
      ['shape', 'box'],
    ]);
  });
});

describe('buildXdotGraph: edges', () => {
  const tail = element('t', { x: 0, y: 0 });
  const head = element('h', { x: 60, y: 40 });
  const elements = [tail, head];

  it('makes an edge of a link between two leaves, each part in its own drawing', () => {
    const layer = linkLayer('t', 'h', [
      ['line', [curve(10, 5, 70, 45)]],
      ['tail', [shape(1)]],
      ['head', [shape(2)]],
      ['line', [shape(3)]],
      ['label', [xdotText('uses')]],
      ['tailLabel', [xdotText('1')]],
      ['headLabel', [xdotText('many')]],
    ]);
    expect(graphOf({ layers: [layer], elements }).edges).toEqual([
      {
        tail: 't',
        head: 'h',
        route: [10, 5, 10, 5, 70, 45, 70, 45],
        attributes: {},
        draw: [curve(10, 5, 70, 45), shape(3)],
        tailDraw: [shape(1)],
        headDraw: [shape(2)],
        label: [xdotText('uses')],
        tailLabel: [xdotText('1')],
        headLabel: [xdotText('many')],
      },
    ]);
  });

  it('makes the route of a line that is drawn straight, as a handwritten one is', () => {
    const line = { op: 'polyline', points: [0, 0, 30, 0, 30, 60], pen: THIN_PEN } as const;
    const [edge] = graphOf({ layers: [linkLayer('t', 'h', [['line', [line]]])], elements }).edges;
    expect(edge!.route).toEqual([0, 0, 10, 0, 20, 0, 30, 0, 30, 20, 30, 40, 30, 60]);
  });

  it('takes a link that names no part as its line, and has no route when the line has no curve', () => {
    const layer = { ...linkLayer('t', 'h', []), steps: [shape(1)] };
    expect(graphOf({ layers: [layer], elements }).edges[0]).toMatchObject({
      draw: [shape(1)],
      route: [],
    });
  });

  it('draws what comes before the first named part as the line', () => {
    const layer = linkLayer('t', 'h', [['head', [shape(2)]]]);
    layer.steps.unshift(shape(1));
    layer.parts[0] = { part: 'head', from: 1 };
    expect(graphOf({ layers: [layer], elements }).edges[0]).toMatchObject({
      draw: [shape(1)],
      headDraw: [shape(2)],
    });
  });

  it('turns a route that was drawn from the head, as Graphviz writes one from the tail', () => {
    const layer = linkLayer('t', 'h', [
      ['line', [{ ...curve(70, 45, 10, 5), points: [70, 45, 60, 40, 20, 10, 10, 5] }]],
    ]);
    const [edge] = graphOf({ layers: [layer], elements }).edges;
    expect(edge!.route).toEqual([10, 5, 20, 10, 60, 40, 70, 45]);
    // The drawing is not turned: it is what was drawn.
    expect(edge!.draw[0]).toMatchObject({ points: [70, 45, 60, 40, 20, 10, 10, 5] });
  });

  it('keeps parallel links apart, and a loop as it is drawn', () => {
    const layers = [
      linkLayer('t', 'h', [['line', [curve(1, 1, 61, 41)]]], 'lnk1'),
      linkLayer('t', 'h', [['line', [curve(2, 2, 62, 42)]]], 'lnk2'),
      linkLayer('h', 'h', [['line', [curve(80, 45, 80, 55)]]], 'lnk3'),
    ];
    const { edges } = graphOf({ layers, elements });
    expect(edges.map((edge) => [edge.tail, edge.head, edge.route[0]])).toEqual([
      ['t', 'h', 1],
      ['t', 'h', 2],
      ['h', 'h', 80],
    ]);
  });

  it('lists the edges in the order of the links, not of the drawing, each with its attributes', () => {
    const layers = [
      linkLayer('t', 'h', [['line', [curve(3, 3, 63, 43)]]], 'lnk3'),
      linkLayer('t', 'h', [['line', [curve(1, 1, 61, 41)]]], 'lnk1'),
    ];
    const links = [
      { uid: 'lnk1', attributes: { label: 'first' } },
      { uid: 'lnk2', attributes: { label: 'hidden, so not drawn' } },
      { uid: 'lnk3', attributes: { label: 'third' } },
    ];
    const { edges } = graphOf({ layers, elements, links });
    expect(edges.map((edge) => [edge.attributes, edge.route[0]])).toEqual([
      [{ label: 'first' }, 1],
      [{ label: 'third' }, 3],
    ]);
  });
});

describe('buildXdotGraph: groups that name their owner another way (sequence, #444)', () => {
  /** A group that is one part of the element `owner`, with a uid of its own. */
  const partLayer = (uid: string, owner: string, steps: XdotStep[]): XdotLayer => ({
    group: new Map([
      [UGroupType.DATA_UID, uid],
      [UGroupType.DATA_ENTITY_UID, owner],
    ]),
    steps,
    parts: [],
  });
  /** A link's group that names no end as the graph reads them. */
  const messageLayer = (uid: string, steps: XdotStep[]): XdotLayer => ({
    group: new Map([[UGroupType.DATA_UID, uid]]),
    steps,
    parts: [],
  });
  const a = element('a', { x: 0, y: 0 });
  const b = element('b', { x: 60, y: 0 });

  it('draws each group that is a part of an element with that element, in drawing order', () => {
    const layers = [
      partLayer('a-lifeline', 'a', [shape(1)]),
      partLayer('a-head', 'a', [shape(2)]),
      pageLayer([shape(3)]),
    ];
    const graph = graphOf({ layers, elements: [a] });
    expect(graph.nodes.map((node) => [node.name, node.draw])).toEqual([['a', [shape(1), shape(2)]]]);
    expect(graph.draw).toEqual([shape(3)]);
  });

  it('draws a part on the page when the element it names is not drawn', () => {
    const graph = graphOf({ layers: [partLayer('z-head', 'z', [shape(1)])], elements: [a] });
    expect(graph.draw).toEqual([shape(1)]);
  });

  it('takes the ends that a link states, whatever its group names', () => {
    const line = curve(10, 5, 70, 5);
    const stated = { uid: 'm1', attributes: {}, ends: { tail: 'a', head: 'b' } };
    const graph = graphOf({ layers: [messageLayer('m1', [line])], elements: [a, b], links: [stated] });
    expect(graph.edges).toMatchObject([{ tail: 'a', head: 'b', route: line.points, draw: [line] }]);
    // The group of a message from the outside names its participant twice: the link says where it starts.
    const twice = linkLayer('b', 'b', [['line', [line]]], 'm2');
    const outside = element('out', { path: '[', x: 0, y: 0, width: 0, anchor: true });
    const links = [{ uid: 'm2', attributes: {}, ends: { tail: 'out', head: 'b' } }];
    const exo = graphOf({ layers: [twice], elements: [b, outside], links });
    expect(exo.edges).toMatchObject([{ tail: '[', head: 'b' }]);
    expect(exo.nodes.map((node) => [node.name, node.attributes])).toEqual([
      ['b', { shape: 'box' }],
      ['[', ANCHOR_ATTRIBUTES],
    ]);
  });

  it('files the scope of a link that is drawn in no group under that link (#446)', () => {
    const line = curve(10, 5, 70, 5);
    const scoped: XdotLayer = {
      group: undefined,
      element: 'e1',
      steps: [line, shape(2)],
      parts: [{ part: 'head', from: 1 }],
    };
    const stated = { uid: 'e1', attributes: {}, ends: { tail: 'a', head: 'b' } };
    const graph = graphOf({ layers: [scoped], elements: [a, b], links: [stated] });
    expect(graph.edges).toMatchObject([
      { tail: 'a', head: 'b', route: line.points, draw: [line], headDraw: [shape(2)] },
    ]);
    // Without ends it is no edge: a scope names its link and nothing else.
    const unnamed = graphOf({ layers: [scoped], elements: [a, b], links: [{ uid: 'e1', attributes: {} }] });
    expect(unnamed.edges).toEqual([]);
    expect(unnamed.draw).toEqual([line, shape(2)]);
  });

  describe('a link that shares pieces of its drawing with other links (#455)', () => {
    /** The scope of a link that is drawn in no group. */
    const scope = (uid: string, steps: XdotStep[], parts: XdotLayer['parts'] = []): XdotLayer => ({
      group: undefined,
      element: uid,
      steps,
      parts,
    });
    const c = element('c', { x: 60, y: 40 });
    const ROUTE = [10, 5, 20, 5, 30, 5, 40, 5, 50, 5, 60, 25, 70, 45];

    it('draws every scope that names a link with that link, in drawing order', () => {
      const [stub, trunk] = [curve(10, 5, 40, 5), curve(40, 5, 70, 45)];
      const layers = [
        scope('e1', [stub]),
        pageLayer([shape(9)]),
        scope('e1', [trunk, shape(2)], [{ part: 'head', from: 1 }]),
      ];
      const links = [{ uid: 'e1', attributes: {}, ends: { tail: 'a', head: 'c' } }];
      const graph = graphOf({ layers, elements: [a, c], links });
      expect(graph.edges).toMatchObject([{ tail: 'a', head: 'c', draw: [stub, trunk], headDraw: [shape(2)] }]);
      expect(graph.edges).toHaveLength(1);
      expect(graph.draw).toEqual([shape(9)]);
    });

    it('takes the route that a link states, as it is stated', () => {
      const stub = curve(10, 5, 40, 5);
      const links = [{ uid: 'e1', attributes: {}, ends: { tail: 'a', head: 'c' }, route: ROUTE }];
      const graph = graphOf({ layers: [scope('e1', [stub])], elements: [a, c], links });
      expect(graph.edges).toMatchObject([{ tail: 'a', head: 'c', route: ROUTE, draw: [stub] }]);
      // From the head to the tail by the boxes, and still as stated: the link knows its way.
      const back = [{ uid: 'e1', attributes: {}, ends: { tail: 'c', head: 'a' }, route: ROUTE }];
      expect(graphOf({ layers: [scope('e1', [stub])], elements: [a, c], links: back }).edges[0]!.route).toEqual(ROUTE);
    });

    it('reads the route of a link that states none from its first scope', () => {
      const [stub, trunk] = [curve(10, 5, 40, 5), curve(40, 5, 70, 45)];
      const links = [{ uid: 'e1', attributes: {}, ends: { tail: 'a', head: 'c' } }];
      const graph = graphOf({ layers: [scope('e1', [stub]), scope('e1', [trunk])], elements: [a, c], links });
      expect(graph.edges[0]!.route).toEqual(stub.points);
    });
  });

  it('draws a link on the page when an end it states is not drawn', () => {
    const line = curve(10, 5, 70, 5);
    const links = [{ uid: 'm1', attributes: {}, ends: { tail: 'a', head: 'gone' } }];
    const graph = graphOf({ layers: [messageLayer('m1', [line])], elements: [a, b], links });
    expect(graph.edges).toEqual([]);
    expect(graph.draw).toEqual([line]);
  });
});

describe('buildXdotGraph: a link that its note draws', () => {
  const a = element('a', { x: 0, y: 0, attributes: { label: 'A' } });
  const note = element('n', { x: 60, y: 0, attributes: { type: 'note' } });
  const attributes = { type: 'association', dir: 'none' };
  const NO_DRAWING = { draw: [], headDraw: [], tailDraw: [], label: [], headLabel: [], tailLabel: [] };

  it('makes an edge with the route and no drawing, from the tail to the head', () => {
    // The layout solved the path from the note to the element; the link goes from the element to the note.
    const connector = { tail: 'a', head: 'n', points: [60, 5, 50, 5, 30, 5, 20, 5] };
    const layers = [elementLayer('a', [shape(1)]), elementLayer('n', [shape(2)])];
    const graph = graphOf({ layers, elements: [a, note], links: [{ uid: 'lnk1', attributes, connector }] });
    expect(graph.edges).toEqual([
      { tail: 'a', head: 'n', route: [20, 5, 30, 5, 50, 5, 60, 5], attributes, ...NO_DRAWING },
    ]);
    // The shapes of the note, its connector among them, stay with the note.
    expect(graph.nodes.map((node) => node.draw)).toEqual([[shape(1)], [shape(2)]]);
  });

  it('keeps its place among the links of the source', () => {
    const connector = { tail: 'n', head: 'a', points: [60, 5, 50, 5, 30, 5, 20, 5] };
    const drawn = linkLayer('a', 'n', [['line', [curve(10, 5, 70, 5)]]]);
    const links = [
      { uid: 'first', attributes: { line: '1' }, connector },
      { uid: 'lnk_a_n', attributes: { line: '2' } },
    ];
    const graph = graphOf({ layers: [drawn], elements: [a, note], links });
    expect(graph.edges.map((edge) => [edge.tail, edge.head, edge.attributes['line']])).toEqual([
      ['n', 'a', '1'],
      ['a', 'n', '2'],
    ]);
  });

  it('makes no edge when an end is not drawn, and takes the drawing of a link that has one', () => {
    const hidden = { tail: 'a', head: 'gone', points: [0, 0, 1, 1, 2, 2, 3, 3] };
    expect(
      graphOf({ layers: [], elements: [a, note], links: [{ uid: 'l', attributes, connector: hidden }] }).edges,
    ).toEqual([]);
    const drawn = linkLayer('a', 'n', [['line', [curve(10, 5, 70, 5)]]]);
    const connector = { tail: 'a', head: 'n', points: [0, 0, 1, 1, 2, 2, 3, 3] };
    const links = [{ uid: 'lnk_a_n', attributes, connector }];
    expect(graphOf({ layers: [drawn], elements: [a, note], links }).edges[0]!.route).toEqual([
      10, 5, 10, 5, 70, 5, 70, 5,
    ]);
  });
});

describe('buildXdotGraph: clusters', () => {
  const BOX = { x: 10, y: 20, width: 60, height: 30 };

  it('makes a cluster of a container: its box, its attributes, its shapes and from the first text on its label', () => {
    const attributes = { label: 'Web', type: 'package' };
    const elements = [element('box', { path: 'web', ...BOX, attributes, children: [element('a')] })];
    const graph = graphOf({ layers: [elementLayer('box', [shape(1), xdotText('Web'), shape(2)])], elements });
    expect(graph.clusters).toEqual([
      {
        name: 'cluster_web',
        ...BOX,
        // No hint for an outline: a cluster has its box.
        attributes,
        draw: [shape(1)],
        label: [xdotText('Web'), shape(2)],
        clusters: [],
        nodes: [expect.objectContaining({ name: 'a' })],
      },
    ]);
    expect(graph.draw).toEqual([]);
    expect(graph.attributes).toEqual({});
  });

  it('nests clusters and nodes as the elements are nested, in the order of the tree', () => {
    const deep = element('c2', { path: 'p.q', children: [element('n2'), element('n3')] });
    const elements = [element('n0'), element('c1', { path: 'p', children: [element('n1'), deep] }), element('n4')];
    expect(namesOf(graphOf({ layers: [], elements }))).toEqual({
      nodes: ['n0', 'n4'],
      clusters: { cluster_p: { nodes: ['n1'], clusters: { 'cluster_p.q': { nodes: ['n2', 'n3'], clusters: {} } } } },
    });
  });

  it('ends a link to a container at its anchor: a point of its name in its cluster, before what it holds', () => {
    const elements = [element('box', { path: 'web', ...BOX, children: [element('a')] }), element('b')];
    const layers = [
      linkLayer('b', 'box', [['line', [curve(1, 1, 10, 25)]]]),
      linkLayer('box', 'a', [['line', [curve(10, 30, 5, 5)]]]),
      linkLayer('b', 'box', [['line', []]], 'second'),
    ];
    const graph = graphOf({ layers, elements });
    expect(graph.attributes).toEqual({ compound: 'true' });
    expect(graph.clusters[0]!.nodes).toEqual([
      { name: 'web', x: 40, y: 35, width: 0, height: 0, attributes: ANCHOR_ATTRIBUTES, draw: [], label: [] },
      expect.objectContaining({ name: 'a' }),
    ]);
    expect(ANCHOR_ATTRIBUTES).toEqual({ shape: 'none', style: 'invis', label: '' });
    expect(graph.edges.map(({ tail, head, attributes }) => [tail, head, attributes])).toEqual([
      ['b', 'web', { lhead: 'cluster_web' }],
      ['web', 'a', { ltail: 'cluster_web' }],
      ['b', 'web', { lhead: 'cluster_web' }],
    ]);
  });

  it('writes lhead and ltail after the attributes of the link, and both for a link between two containers', () => {
    const elements = [
      element('c1', { path: 'p', children: [element('a')] }),
      element('c2', { path: 'q#', children: [element('b')] }),
    ];
    const layers = [linkLayer('c1', 'c2', [['line', []]], 'l1'), linkLayer('c2', 'c2', [['line', []]], 'l2')];
    const links = [
      { uid: 'l1', attributes: { label: 'x', line: '4' } },
      { uid: 'l2', attributes: {} },
    ];
    const graph = graphOf({ layers, elements, links });
    expect(graph.edges.map((edge) => Object.entries(edge.attributes))).toEqual([
      [
        ['label', 'x'],
        ['line', '4'],
        ['ltail', 'cluster_p'],
        ['lhead', 'cluster_q#'],
      ],
      [
        ['ltail', 'cluster_q#'],
        ['lhead', 'cluster_q#'],
      ],
    ]);
    expect(namesOf(graph).clusters).toEqual({
      cluster_p: { nodes: ['p', 'a'], clusters: {} },
      'cluster_q#': { nodes: ['q#', 'b'], clusters: {} },
    });
  });

  it('counts the nodes that are elements, at any depth: an anchor is none', () => {
    const deep = element('c2', { path: 'p.q', children: [element('n2'), element('n3')] });
    const elements = [element('n0'), element('c1', { path: 'p', children: [element('n1'), deep] })];
    const layers = [linkLayer('n0', 'c1', [['line', []]]), linkLayer('n0', 'c2', [['line', []]])];
    const graph = graphOf({ layers, elements });
    expect(namesOf(graph).clusters['cluster_p']!.nodes).toEqual(['p', 'n1']);
    expect(elementNodeCount(graph)).toBe(4);
    expect(elementNodeCount(graphOf({ layers: [], elements: [] }))).toBe(0);
  });
});

describe('buildXdotGraph: a link that is drawn in several groups', () => {
  const point = element('p', { path: '(a, b)', x: 40, y: 20, width: 4, height: 4, anchor: true });
  const elements = [element('a'), point, element('b', { x: 80, y: 40 }), element('c', { x: 40, y: 50 })];
  const first = linkLayer('a', 'p', [
    ['line', [curve(20, 5, 40, 22)]],
    ['tailLabel', [xdotText('1')]],
    ['label', [xdotText('owns')]],
  ]);
  const second = linkLayer('p', 'b', [
    ['line', [curve(44, 22, 80, 45)]],
    ['head', [shape(2)]],
    ['headLabel', [xdotText('*')]],
  ]);
  const cut = { uid: 'lnk_a_p', attributes: { label: 'owns' }, also: ['lnk_p_b'] };

  it('makes one edge from the tail of the first to the head of the last, with the drawings of each', () => {
    const graph = graphOf({ layers: [second, first], elements, links: [cut] });
    expect(graph.edges).toEqual([
      {
        tail: 'a',
        head: 'b',
        // The halves end at the two sides of the point: a straight segment joins them.
        route: [20, 5, 20, 5, 40, 22, 40, 22, 41 + 1 / 3, 22, 42 + 2 / 3, 22, 44, 22, 44, 22, 80, 45, 80, 45],
        attributes: { label: 'owns' },
        draw: [curve(20, 5, 40, 22), curve(44, 22, 80, 45)],
        tailDraw: [],
        headDraw: [shape(2)],
        label: [xdotText('owns')],
        tailLabel: [xdotText('1')],
        headLabel: [xdotText('*')],
      },
    ]);
    expect(graph.edges[0]!.route).toHaveLength(2 * (3 * 3 + 1));
  });

  it('writes the place they meet at as an anchor of its name, and draws its shapes on the page', () => {
    const toPoint = linkLayer('c', 'p', [['line', [curve(42, 50, 42, 24)]]]);
    const layers = [pageLayer([shape(0)]), first, elementLayer('p', [shape(9)]), second, toPoint];
    const graph = graphOf({ layers, elements, links: [cut, { uid: 'lnk_c_p', attributes: {} }] });
    expect(graph.nodes.map((node) => node.name)).toEqual(['a', '(a, b)', 'b', 'c']);
    expect(graph.nodes[1]).toEqual({
      name: '(a, b)',
      x: 42,
      y: 22,
      width: 0,
      height: 0,
      attributes: ANCHOR_ATTRIBUTES,
      draw: [],
      label: [],
    });
    expect(graph.draw).toEqual([shape(0), shape(9)]);
    expect(graph.edges.map(({ tail, head }) => [tail, head])).toEqual([
      ['a', 'b'],
      ['c', '(a, b)'],
    ]);
    expect(elementNodeCount(graph)).toBe(3);
    expect(graph.attributes).toEqual({});
  });

  it.each([
    ['a group of it is not drawn', [first]],
    ['an end of a group is not drawn', [first, linkLayer('p', 'gone', [['line', [shape(5)]]], 'lnk_p_b')]],
  ])('draws all of it on the page when %s', (_what, layers) => {
    const graph = graphOf({ layers: [pageLayer([shape(0)]), ...layers], elements, links: [cut] });
    expect(graph.edges).toEqual([]);
    expect(graph.draw).toEqual([shape(0), ...layers.flatMap((layer) => layer.steps)]);
  });
});

describe('buildXdotGraph: images', () => {
  it('holds each image as an attribute of the graph, after compound, in the order of first use', () => {
    const images = new Map([
      ['_image_0_', 'data:image/png;base64,AAAA'],
      ['_image_1_', 'data:image/svg+xml;base64,BBBB'],
    ]);
    const elements = [element('box', { path: 'web', children: [element('a')] }), element('b')];
    const linked = graphOf({ layers: [linkLayer('b', 'box', [['line', []]])], elements, images });
    expect(Object.entries(linked.attributes)).toEqual([['compound', 'true'], ...images]);
    expect(graphOf({ layers: [], elements, images }).attributes).toEqual(Object.fromEntries(images));
    // The data is on the graph alone.
    expect(linked.clusters[0]!.attributes).toEqual({});
  });
});

describe('buildXdotGraph: the page', () => {
  it('draws on the page what is in no group and a link with an end that is not drawn, in drawing order', () => {
    const elements = [element('box', { children: [element('a')] }), element('b')];
    const layers = [
      pageLayer([shape(0)]),
      elementLayer('box', [shape(1), xdotText('box')]),
      elementLayer('a', [shape(2)]),
      linkLayer('nowhere', 'b', [['line', [shape(4)]]]),
      linkLayer('box', 'nowhere', [['line', [shape(7)]]]),
      pageLayer([shape(5)]),
      linkLayer('a', 'b', [['line', [shape(6)]]], 'not a link of the diagram'),
    ];
    const graph = graphOf({ layers, elements, links: linksOf(layers.slice(0, -1)) });
    expect(graph.draw).toEqual([shape(0), shape(4), shape(7), shape(5), shape(6)]);
    expect(graph.nodes.map((node) => node.name)).toEqual(['b']);
    expect(graph.edges).toEqual([]);
    // A link that is not drawn as an edge asks for no anchor.
    expect(graph.clusters[0]!.nodes.map((node) => node.name)).toEqual(['a']);
    expect(graph.attributes).toEqual({});
  });

  it('loses no step: each one is on the page, in a node or in an edge', () => {
    const layers = [
      pageLayer([shape(0)]),
      elementLayer('a', [shape(1), xdotText('a')]),
      elementLayer('gone', [shape(2)]),
      linkLayer('a', 'b', [
        ['line', [curve(0, 0, 9, 9)]],
        ['head', [shape(3)]],
      ]),
    ];
    const graph = graphOf({ layers, elements: [element('a'), element('b')] });
    const inNodes = graph.nodes.flatMap((node) => [...node.draw, ...node.label]);
    const inEdges = graph.edges.flatMap((edge) => [...edge.draw, ...edge.headDraw]);
    expect([...graph.draw, ...inNodes, ...inEdges]).toHaveLength(6);
  });
});
