import { describe, it, expect } from 'vitest';
import { writeSteps } from '../../../../src/core/xdot/xdot-steps.js';
import { XdotValueError } from '../../../../src/core/xdot/xdot-text.js';
import { writeXdot } from '../../../../src/core/xdot/xdot-writer.js';
import type { XdotStep } from '../../../../src/core/xdot/xdot-types.js';
import {
  BLACK,
  PAGE_HEIGHT,
  PLAIN_FONT_STATE,
  THIN_PEN,
  THIN_PEN_STATE,
  WHITE,
  readBack,
  xdotCluster,
  xdotEdge,
  xdotGraph,
  xdotNode,
  xdotText,
} from '../../../helpers/xdot-graph.js';

const BACKGROUND: XdotStep = {
  op: 'polygon',
  points: [0, 0, 200, 0, 200, 100, 0, 100],
  pen: { ...THIN_PEN, color: WHITE },
  fill: WHITE,
};
const BACKGROUND_TEXT = 'S 15 -setlinewidth(1) S 5 -solid c 7 -#ffffff C 7 -#ffffff P 4 0 100 200 100 200 0 0 0 ';
const BOX: XdotStep = { op: 'polygon', points: [10, 10, 110, 10, 110, 70, 10, 70], pen: THIN_PEN };
const BOX_TEXT = `${THIN_PEN_STATE} p 4 10 90 110 90 110 30 10 30 `;
const ROUTE = [148, 28, 140, 40, 100, 45, 92, 48];
const ROUTE_POS = '148,72 140,60 100,55 92,52';
const LINE: XdotStep = { op: 'bezier', points: ROUTE, pen: THIN_PEN };
const LINE_TEXT = `${THIN_PEN_STATE} B 4 148 72 140 60 100 55 92 52 `;
const HEAD: XdotStep = { op: 'polygon', points: [92, 48, 96, 44, 97, 49], pen: THIN_PEN, fill: BLACK };
const HEAD_TEXT = `${THIN_PEN_STATE} C 7 -#000000 P 3 92 52 96 56 97 51 `;

/** A package with one component, a node outside it, and a labelled link between the two nodes. */
function sample() {
  const web = xdotCluster('cluster_web', {
    x: 10,
    y: 10,
    width: 100,
    height: 60,
    attributes: { label: 'Web' },
    draw: [BOX],
    label: [xdotText('Web', { x: 15, y: 25 })],
    nodes: [xdotNode('web.fe', { x: 20, y: 30, attributes: { shape: 'box', label: 'Front End' } })],
  });
  return xdotGraph({
    attributes: { compound: 'true' },
    draw: [BACKGROUND],
    clusters: [web],
    nodes: [xdotNode('u', { x: 130, y: 10, width: 36, height: 18 })],
    edges: [xdotEdge('u', 'web.fe', { route: ROUTE, attributes: { label: 'uses' }, draw: [LINE], headDraw: [HEAD] })],
  });
}

describe('writeXdot', () => {
  it('writes the graph, a cluster with its node, a node and an edge', () => {
    expect(writeXdot(sample())).toBe(
      [
        'digraph {',
        `  graph [compound="true", bb="0,0,200,100", xdotversion="1.7", _draw_="${BACKGROUND_TEXT}"];`,
        '  subgraph "cluster_web" {',
        `    graph [label="Web", bb="10,30,110,90", _draw_="${BOX_TEXT}", ` +
          `_ldraw_="${PLAIN_FONT_STATE} T 15 75 -1 30 3 -Web "];`,
        '    "web.fe" [shape="box", label="Front End", pos="56,52", width="1", height="0.5"];',
        '  }',
        '  "u" [pos="148,81", width="0.5", height="0.25"];',
        `  "u" -> "web.fe" [label="uses", pos="${ROUTE_POS}", _draw_="${LINE_TEXT}", _hdraw_="${HEAD_TEXT}"];`,
        '}',
        '',
      ].join('\n'),
    );
  });

  it('writes an empty page', () => {
    expect(writeXdot(xdotGraph())).toBe('digraph {\n  graph [bb="0,0,200,100", xdotversion="1.7"];\n}\n');
  });

  it("gives a cluster both drawings even when empty, so that it does not take the page's", () => {
    const text = writeXdot(xdotGraph({ draw: [BACKGROUND], clusters: [xdotCluster('cluster_a')] }));
    expect(text).toContain('    graph [bb="0,50,100,100", _draw_="", _ldraw_=""];');
    expect(readBack(text).subgraphs).toEqual([
      { name: 'cluster_a', parent: null, attributes: { bb: '0,50,100,100', _draw_: '', _ldraw_: '' } },
    ]);
  });

  it('writes each part of an edge to its own attribute, and leaves out the empty ones', () => {
    const part = (text: string) => [xdotText(text)];
    const drawn = (text: string) => `${PLAIN_FONT_STATE} T 10 80 -1 30 1 -${text} `;
    const edge = xdotEdge('a', 'b', {
      draw: part('1'),
      headDraw: part('2'),
      tailDraw: part('3'),
      label: part('4'),
      headLabel: part('5'),
      tailLabel: part('6'),
    });
    const graph = xdotGraph({ nodes: [xdotNode('a'), xdotNode('b')], edges: [edge, xdotEdge('b', 'a')] });
    expect(readBack(writeXdot(graph)).edges).toEqual([
      {
        tail: 'a',
        head: 'b',
        attributes: {
          _draw_: drawn('1'),
          _hdraw_: drawn('2'),
          _tdraw_: drawn('3'),
          _ldraw_: drawn('4'),
          _hldraw_: drawn('5'),
          _tldraw_: drawn('6'),
        },
      },
      { tail: 'b', head: 'a', attributes: {} },
    ]);
  });

  it("replaces a caller's attribute that has the name of one of its own", () => {
    const node = xdotNode('a', { attributes: { pos: 'mine', width: 'mine', label: 'kept' } });
    const graph = xdotGraph({ attributes: { bb: 'mine', xdotversion: '1.2' }, nodes: [node] });
    const read = readBack(writeXdot(graph));
    expect(read.graph).toEqual({ bb: '0,0,200,100', xdotversion: '1.7' });
    expect(read.nodes[0]!.attributes).toEqual({ pos: '36,82', width: '1', height: '0.5', label: 'kept' });
  });

  it('quotes an attribute name that is a DOT keyword or not an identifier', () => {
    const node = xdotNode('a', { attributes: { node: 'n', 'two words': 'w', '': 'e' } });
    const text = writeXdot(xdotGraph({ nodes: [node] }));
    expect(text).toContain('"a" ["node"="n", "two words"="w", ""="e", pos=');
    expect(readBack(text).nodes[0]!.attributes).toMatchObject({ node: 'n', 'two words': 'w', '': 'e' });
  });
});

describe('writeXdot: a round trip through dot-engine', () => {
  const TRICKY_NAMES = ['', 'say "hi"', 'back\\slash', 'é→日本 😀', 'two\nlines', 'node', '<b>x</b>', 'a;b -> c'];
  const TRICKY_VALUES = {
    path: 'C:\\dir\\file',
    doubled: 'ends with two\\\\',
    quoted: '"all" of it',
    markup: '<b>not html</b>',
    empty: '',
    lines: 'one\ntwo\r\nthree',
    text: 'é→日本 😀',
    escape: 'kept as written\\n',
  };
  const TRICKY_TEXTS = ['a\\b"c', 'C:\\dir\\', '\\"', 'é→日本 😀', 'two\nlines', ''];

  it('gives back every node name, in order, with its attributes', () => {
    const nodes = TRICKY_NAMES.map((name, index) => xdotNode(name, { x: index * 10, attributes: TRICKY_VALUES }));
    const read = readBack(writeXdot(xdotGraph({ nodes })));
    expect(read.nodes).toEqual(
      TRICKY_NAMES.map((name, index) => ({
        name,
        attributes: { ...TRICKY_VALUES, pos: `${index * 10 + 36},82`, width: '1', height: '0.5' },
      })),
    );
  });

  it('gives back drawn text of any content', () => {
    const steps = TRICKY_TEXTS.map((text) => xdotText(text));
    const read = readBack(writeXdot(xdotGraph({ nodes: [xdotNode('a', { label: steps })] })));
    expect(read.nodes[0]!.attributes['_ldraw_']).toBe(writeSteps(steps, PAGE_HEIGHT));
    expect(read.nodes[0]!.attributes['_ldraw_']).toContain('T 10 80 -1 30 5 -a\\\\b"c ');
  });

  it('empties in a cluster each attribute that a cluster around it states and it does not', () => {
    const deep = xdotCluster('cluster_a.b.c', { attributes: { label: 'C', stereotype: 'own' } });
    const middle = xdotCluster('cluster_a.b', { attributes: { type: 'package' }, clusters: [deep] });
    const outer = xdotCluster('cluster_a', { attributes: { label: 'A', stereotype: 'layer' }, clusters: [middle] });
    const beside = xdotCluster('cluster_z', { attributes: { alias: 'z' } });
    const text = writeXdot(xdotGraph({ attributes: { compound: 'true' }, clusters: [outer, beside] }));

    // A subgraph takes over what the graph around it states: without the empty value, `a.b` would read as
    // labelled `A` by Graphviz. The page's attributes are for the whole graph, and are not emptied.
    expect(text).toContain('graph [type="package", label="", stereotype="", bb=');
    expect(text).toContain('graph [label="C", stereotype="own", type="", bb=');
    expect(text).toContain('graph [alias="z", bb=');
    const attributes = Object.fromEntries(readBack(text).subgraphs.map(({ name, attributes: own }) => [name, own]));
    expect(attributes['cluster_a.b']).toMatchObject({ type: 'package', label: '', stereotype: '' });
    expect(attributes['cluster_a.b.c']).toMatchObject({ label: 'C', stereotype: 'own', type: '' });
    expect(Object.keys(attributes['cluster_z']!).sort()).toEqual(['_draw_', '_ldraw_', 'alias', 'bb']);
  });

  it('gives back the graph, the clusters with their nesting, the nodes and the edges', () => {
    const inner = xdotCluster('cluster_web.edge', {
      x: 20,
      y: 20,
      width: 50,
      height: 30,
      attributes: { label: 'Edge' },
      nodes: [xdotNode('web.edge.cdn', { x: 25, y: 25, width: 36, height: 18 })],
    });
    const web = xdotCluster('cluster_web', {
      x: 10,
      y: 10,
      width: 100,
      height: 60,
      attributes: { label: 'Web "tier"' },
      draw: [BOX],
      clusters: [inner],
      nodes: [xdotNode('web', { x: 60, y: 40, width: 0, height: 0, attributes: { style: 'invis' } })],
    });
    const data = xdotCluster('cluster_data', { x: 120, y: 10, width: 60, height: 40 });
    const edges = [
      xdotEdge('u', 'web', { route: ROUTE, attributes: { lhead: 'cluster_web', type: 'dependency' }, draw: [LINE] }),
      xdotEdge('u', 'web', { attributes: { label: 'again' } }),
      xdotEdge('u', 'u'),
      xdotEdge('web.edge.cdn', 'u', { headDraw: [HEAD] }),
    ];
    const graph = xdotGraph({
      attributes: { compound: 'true', pad: '0', _image_0_: 'data:image/png;base64,AAAA' },
      draw: [BACKGROUND],
      clusters: [web, data],
      nodes: [xdotNode('u', { x: 130, y: 60, width: 36, height: 18 })],
      edges,
    });

    expect(readBack(writeXdot(graph))).toEqual({
      tree: {
        nodes: ['u'],
        clusters: {
          cluster_web: {
            nodes: ['web'],
            clusters: { 'cluster_web.edge': { nodes: ['web.edge.cdn'], clusters: {} } },
          },
          cluster_data: { nodes: [], clusters: {} },
        },
      },
      graph: {
        compound: 'true',
        pad: '0',
        _image_0_: 'data:image/png;base64,AAAA',
        bb: '0,0,200,100',
        xdotversion: '1.7',
        _draw_: BACKGROUND_TEXT,
      },
      subgraphs: [
        {
          name: 'cluster_web',
          parent: null,
          attributes: { label: 'Web "tier"', bb: '10,30,110,90', _draw_: BOX_TEXT, _ldraw_: '' },
        },
        {
          name: 'cluster_web.edge',
          parent: 'cluster_web',
          attributes: { label: 'Edge', bb: '20,50,70,80', _draw_: '', _ldraw_: '' },
        },
        { name: 'cluster_data', parent: null, attributes: { bb: '120,50,180,90', _draw_: '', _ldraw_: '' } },
      ],
      nodes: [
        { name: 'web.edge.cdn', attributes: { pos: '43,66', width: '0.5', height: '0.25' } },
        { name: 'web', attributes: { style: 'invis', pos: '60,60', width: '0', height: '0' } },
        { name: 'u', attributes: { pos: '148,31', width: '0.5', height: '0.25' } },
      ],
      edges: [
        {
          tail: 'u',
          head: 'web',
          attributes: { lhead: 'cluster_web', type: 'dependency', pos: ROUTE_POS, _draw_: LINE_TEXT },
        },
        { tail: 'u', head: 'web', attributes: { label: 'again' } },
        { tail: 'u', head: 'u', attributes: {} },
        { tail: 'web.edge.cdn', head: 'u', attributes: { _hdraw_: HEAD_TEXT } },
      ],
    });
  });
});

describe('writeXdot: what it rejects', () => {
  const failure = (message: string) => new XdotValueError(`xdot writer: ${message}`);

  it('names the node whose number is not finite', () => {
    expect(() => writeXdot(xdotGraph({ nodes: [xdotNode('a', { x: Number.NaN })] }))).toThrow(
      failure('node "a": NaN is not a finite number'),
    );
    expect(() => writeXdot(xdotGraph({ nodes: [xdotNode('a', { height: Number.POSITIVE_INFINITY })] }))).toThrow(
      failure('node "a": Infinity is not a finite number'),
    );
  });

  it('names a node inside a cluster once', () => {
    const cluster = xdotCluster('cluster_a', { nodes: [xdotNode('inner', { width: Number.NaN })] });
    expect(() => writeXdot(xdotGraph({ clusters: [cluster] }))).toThrow(
      failure('node "inner": NaN is not a finite number'),
    );
  });

  it('names the cluster, the edge or the graph', () => {
    expect(() => writeXdot(xdotGraph({ clusters: [xdotCluster('cluster_a', { y: Number.NaN })] }))).toThrow(
      failure('cluster "cluster_a": NaN is not a finite number'),
    );
    const edge = xdotEdge('a', 'b', { route: [0, 0, 1, Number.NEGATIVE_INFINITY] });
    expect(() => writeXdot(xdotGraph({ edges: [edge] }))).toThrow(
      failure('edge "a" -> "b": -Infinity is not a finite number'),
    );
    expect(() => writeXdot(xdotGraph({ height: Number.NaN }))).toThrow(failure('graph: NaN is not a finite number'));
    expect(() => writeXdot(xdotGraph({ width: Number.NaN }))).toThrow(failure('graph: NaN is not a finite number'));
  });

  it('rejects a drawing step with a number that is not finite', () => {
    const step: XdotStep = { op: 'polyline', points: [0, 0, Number.NaN, 1], pen: THIN_PEN };
    expect(() => writeXdot(xdotGraph({ nodes: [xdotNode('a', { draw: [step] })] }))).toThrow(
      failure('node "a": NaN is not a finite number'),
    );
  });

  it('rejects a route with an odd number of values', () => {
    expect(() => writeXdot(xdotGraph({ edges: [xdotEdge('a', 'b', { route: [0, 0, 1] })] }))).toThrow(
      failure('edge "a" -> "b": a point list has an odd number of values: 3'),
    );
  });

  it('rejects a name or a value that DOT cannot hold', () => {
    const cannot = (text: string) =>
      `${JSON.stringify(text)} cannot be written as a DOT string: ` +
      'double the backslash that stands before a quote, a line feed or the end';
    expect(() => writeXdot(xdotGraph({ nodes: [xdotNode('a\\')] }))).toThrow(failure(`node "a\\\\": ${cannot('a\\')}`));
    expect(() => writeXdot(xdotGraph({ nodes: [xdotNode('a', { attributes: { label: 'C:\\' } })] }))).toThrow(
      failure(`node "a": ${cannot('C:\\')}`),
    );
    expect(() => writeXdot(xdotGraph({ edges: [xdotEdge('a', 'b\\"c')] }))).toThrow(
      failure(`edge "a" -> "b\\\\\\"c": ${cannot('b\\"c')}`),
    );
    expect(() => writeXdot(xdotGraph({ clusters: [xdotCluster('cluster\\')] }))).toThrow(
      failure(`cluster "cluster\\\\": ${cannot('cluster\\')}`),
    );
    expect(() => writeXdot(xdotGraph({ attributes: { k: 'v\\' } }))).toThrow(failure(`graph: ${cannot('v\\')}`));
  });

  it('lets an error that is not about a value pass as it is', () => {
    const broken = xdotNode('a', { draw: undefined as unknown as XdotStep[] });
    expect(() => writeXdot(xdotGraph({ nodes: [broken] }))).toThrow(TypeError);
  });
});
