import { describe, expect, it } from 'vitest';
import { buildXdotGraph, type XdotGraphInput } from '../../../../src/core/xdot-export/xdot-graph.js';
import type { XdotGraph } from '../../../../src/core/xdot/xdot-types.js';
import { curve, element, elementLayer, linkLayer, linksOf, pageLayer, shape } from '../../../helpers/xdot-export.js';
import { THIN_PEN, xdotText } from '../../../helpers/xdot-graph.js';

const PAGE = { width: 100, height: 60 };

/** The graph of a drawing whose link layers are the links of the diagram, in drawing order, unless `links` says. */
function graphOf(input: Omit<XdotGraphInput, 'width' | 'height' | 'links'> & Partial<XdotGraphInput>): XdotGraph {
  return buildXdotGraph({ ...PAGE, links: linksOf(input.layers), ...input });
}

describe('buildXdotGraph: nodes', () => {
  it('makes a node of each leaf, named by its path, with its box and the shapes of its group', () => {
    const fe = element('ent2', { path: 'web.fe', x: 5, y: 6, width: 30, height: 12 });
    const elements = [element('ent1', { path: 'web', width: 50, height: 40, children: [fe] })];
    const graph = graphOf({ layers: [elementLayer('ent2', [shape(1), shape(2)])], elements });
    expect(graph.nodes).toEqual([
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
    expect(graph).toMatchObject({ ...PAGE, attributes: {}, label: [], clusters: [], edges: [] });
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

  it('lists the leaves depth first, and renames those of one path that were made later', () => {
    const inner = element('c2', { path: 'p.q', children: [element('n3', { path: 'x', order: 1 })] });
    const elements = [
      element('n1', { path: 'x', order: 7 }),
      element('c1', { path: 'p', children: [element('n2', { path: 'x', order: 4 }), inner] }),
      element('n4', { path: 'y', order: 2 }),
    ];
    const graph = graphOf({ layers: [], elements });
    // n3 was made first, so it keeps the path wherever it is drawn.
    expect(graph.nodes.map((node) => node.name)).toEqual(['x#3', 'x#2', 'x', 'y']);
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

describe('buildXdotGraph: the page', () => {
  it('draws on the page what is in no group, a container, and a link that ends at one, in drawing order', () => {
    const elements = [element('box', { children: [element('a')] }), element('b')];
    const layers = [
      pageLayer([shape(0)]),
      elementLayer('box', [shape(1), xdotText('box')]),
      elementLayer('a', [shape(2)]),
      linkLayer('b', 'box', [['line', [curve(1, 1, 5, 5)]]]),
      linkLayer('nowhere', 'b', [['line', [shape(4)]]]),
      pageLayer([shape(5)]),
      linkLayer('a', 'b', [['line', [shape(6)]]], 'not a link of the diagram'),
    ];
    const graph = graphOf({ layers, elements, links: linksOf(layers.slice(0, -1)) });
    expect(graph.draw).toEqual([shape(0), shape(1), xdotText('box'), curve(1, 1, 5, 5), shape(4), shape(5), shape(6)]);
    expect(graph.nodes.map((node) => node.name)).toEqual(['a', 'b']);
    expect(graph.edges).toEqual([]);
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
