/**
 * A state diagram as xdot (#429), read back from the text that `renderXdotSync` writes: which element is a node,
 * which a cluster, where a link ends, where each is on the page, and what a reader can search.
 */
import { describe, expect, it } from 'vitest';
import { MapIncludeStore } from '../../../../src/core/tim/IncludeStore.js';
import { renderSync, renderXdotSync, type RenderOptions, type XdotResult } from '../../../../src/index.js';
import { pageDifferences } from '../../../helpers/description-picture.js';
import { askedOf, placesOf, writtenOps } from '../../../helpers/xdot-export.js';
import { readBack, type ReadBack } from '../../../helpers/xdot-graph.js';

type Graph = Extract<XdotResult, { kind: 'graph' }>;
type Attributes = Readonly<Record<string, string>>;

function graphOf(source: string, options?: RenderOptions): Graph {
  const result = renderXdotSync(source, options);
  if (result.kind !== 'graph') throw new Error(`expected a graph, got ${JSON.stringify(result)}`);
  return result;
}

/** The body of a diagram between its start and end lines: the first line of `body` is line 2 of the source. */
function diagram(...body: string[]): string {
  return ['@startuml', ...body, '@enduml'].join('\n');
}

function read(...body: string[]): ReadBack {
  return readBack(graphOf(diagram(...body)).xdot);
}

/** Each edge as `tail -> head`, in the order of the file. */
function endsOf(graph: ReadBack): string[] {
  return graph.edges.map((edge) => `${edge.tail} -> ${edge.head}`);
}

/** The `type` of each node that is an element, by name. */
function typesOf(graph: ReadBack): Record<string, string | undefined> {
  return Object.fromEntries(graph.nodes.map((node) => [node.name, node.attributes['type']]));
}

/** The drawing attributes of a node, a cluster or an edge that hold a step, sorted. */
function drawingsOf(attributes: Attributes): string[] {
  return Object.keys(attributes)
    .filter((name) => /^_\w+_$/.test(name) && attributes[name] !== '')
    .sort();
}

/** Every step of every drawing of a node, a cluster or an edge. */
function opsOf(attributes: Attributes): ReturnType<typeof writtenOps> {
  return drawingsOf(attributes).flatMap((name) => writtenOps(attributes[name]!));
}

const textsOf = (attributes: Attributes): string[] =>
  opsOf(attributes).flatMap(({ op, text }) => (op === 'T' ? [text!] : []));

const subgraphOf = (graph: ReadBack, name: string): Attributes =>
  graph.subgraphs.find((subgraph) => subgraph.name === name)!.attributes;

const nodeOf = (graph: ReadBack, name: string): Attributes =>
  graph.nodes.find((node) => node.name === name)!.attributes;

const numbersOf = (list: string): number[] => list.split(',').map(Number);

/** The box that a node states, as `[x0, y0, x1, y1]` with y up. */
function statedBox(attributes: Attributes): number[] {
  const [cx, cy] = numbersOf(attributes['pos']!);
  const [w, h] = [Number(attributes['width']) * 72, Number(attributes['height']) * 72];
  return [cx! - w / 2, cy! - h / 2, cx! + w / 2, cy! + h / 2];
}

/** The box of the places that the drawings of a node or a cluster name. */
function drawnBox(attributes: Attributes): number[] {
  const points = drawingsOf(attributes).flatMap((name) => placesOf(attributes[name]!));
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

function expectInside(inner: readonly number[], outer: readonly number[]): void {
  expect(inner[0]).toBeGreaterThanOrEqual(outer[0]!);
  expect(inner[1]).toBeGreaterThanOrEqual(outer[1]!);
  expect(inner[2]).toBeLessThanOrEqual(outer[2]!);
  expect(inner[3]).toBeLessThanOrEqual(outer[3]!);
}

describe('renderXdotSync: the states of a state diagram', () => {
  it('writes a state, a start and an end as nodes, and a transition as an edge with its label', () => {
    const graph = read('[*] --> Idle', 'Idle --> Done : go', 'Done --> [*]');
    expect(graph.tree).toEqual({ nodes: ['*start*', 'Idle', 'Done', '*end*'], clusters: {} });
    expect(graph.nodes.map((node) => askedOf(node.attributes))).toEqual([
      { type: 'start', alias: '*start*', line: '2' },
      { label: 'Idle', type: 'state', alias: 'Idle', line: '2' },
      { label: 'Done', type: 'state', alias: 'Done', line: '3' },
      { type: 'end', alias: '*end*', line: '4' },
    ]);
    expect(graph.edges.map((edge) => [`${edge.tail} -> ${edge.head}`, askedOf(edge.attributes)])).toEqual([
      ['*start* -> Idle', { type: 'dependency', line: '2' }],
      ['Idle -> Done', { label: 'go', type: 'dependency', line: '3' }],
      ['Done -> *end*', { type: 'dependency', line: '4' }],
    ]);
    expect(graph.edges.map((edge) => drawingsOf(edge.attributes))).toEqual([
      ['_draw_', '_hdraw_'],
      ['_draw_', '_hdraw_', '_ldraw_'],
      ['_draw_', '_hdraw_'],
    ]);
  });

  it("names a choice, a fork, a join and both histories by the author's word, each with its own drawing", () => {
    const graph = read(
      'state c <<choice>>',
      'state f <<fork>>',
      'state j <<join>>',
      'state Comp {',
      '  [*] --> [H]',
      '  [H*] --> In',
      '}',
      'c --> f',
      'f --> j',
      'j --> Comp',
    );
    expect(typesOf(graph)).toEqual({
      c: 'choice',
      f: 'fork',
      j: 'join',
      Comp: undefined,
      'Comp.*start*Comp': 'start',
      'Comp.*historical*Comp': 'history',
      'Comp.*deephistory*Comp': 'history*',
      'Comp.In': 'state',
    });
    // A fork, a join and a history draw in no group: the pass that draws them says whose the shapes are.
    for (const name of ['c', 'f', 'j', 'Comp.*start*Comp']) expect(drawingsOf(nodeOf(graph, name))).toEqual(['_draw_']);
    expect(textsOf(nodeOf(graph, 'Comp.*historical*Comp'))).toEqual(['H']);
    expect(textsOf(nodeOf(graph, 'Comp.*deephistory*Comp'))).toEqual(['H*']);
    expect(askedOf(nodeOf(graph, 'f'))).toEqual({
      label: 'f',
      type: 'fork',
      alias: 'f',
      stereotype: 'fork',
      line: '3',
    });
  });

  it('keeps what a state shows under its name as its description, and the name as its label', () => {
    const graph = read(
      'state "Long name" as L #pink;line:blue : first line',
      'L : second **bold** line',
      'state Plain',
      'L --> Plain : [[http://example.org{tip} go]]',
    );
    expect(askedOf(nodeOf(graph, 'L'))).toEqual({
      label: 'Long name',
      description: 'first line\\nsecond bold line',
      type: 'state',
      alias: 'L',
      line: '2',
      fillcolor: '#ffc0cb',
      color: '#0000ff',
    });
    expect(askedOf(nodeOf(graph, 'Plain'))).toEqual({ label: 'Plain', type: 'state', alias: 'Plain', line: '4' });
    expect(textsOf(nodeOf(graph, 'L'))).toEqual(['Long name', 'first line', 'second', 'bold', 'line']);
    expect(askedOf(graph.edges[0]!.attributes)).toMatchObject({ label: 'go', line: '5' });
  });

  it('gives a state that a procedure adds the line that called for it', () => {
    const graph = read('!procedure $made($name)', 'state $name', '!endprocedure', 'state First', '$made(Second)');
    expect(graph.nodes.map((node) => [node.name, node.attributes['line']])).toEqual([
      ['First', '5'],
      ['Second', '6'],
    ]);
  });

  it('gives what a library of procedures adds the line that calls the procedure, not a line of the library', () => {
    const includeStore = new MapIncludeStore();
    includeStore.set(
      'lib.puml',
      [
        '!procedure Step($name)',
        '  state $name',
        '!endprocedure',
        '!procedure Go($from, $to)',
        '  $from --> $to',
        '!endprocedure',
      ].join('\n'),
    );
    const source = diagram('!include lib.puml', 'Step(First)', 'Step(Second)', '', 'Go(First, Second)');
    const graph = readBack(graphOf(source, { includeStore }).xdot);
    expect(graph.nodes.map((node) => [node.name, node.attributes['line']])).toEqual([
      ['First', '3'],
      ['Second', '4'],
    ]);
    expect(graph.edges.map((edge) => edge.attributes['line'])).toEqual(['6']);
  });

  it('leaves out a state that is hidden or removed, with its transitions', () => {
    for (const word of ['hide', 'remove']) {
      const graph = read('state A', 'state B', 'A -> B', `${word} B`);
      expect(graph.tree).toEqual({ nodes: ['A'], clusters: {} });
      expect(graph.edges).toEqual([]);
    }
  });

  it('writes a note as a node, and the line to its state as an edge', () => {
    const graph = read(
      'state A',
      'note right of A : beside A',
      'note "floating" as N',
      'A --> B',
      'note on link : on it',
    );
    expect(typesOf(graph)).toEqual({ A: 'state', N: 'note', B: 'state', GMN5: 'note' });
    expect(nodeOf(graph, 'GMN5')['label']).toBe('beside A');
    expect(endsOf(graph)).toEqual(['A -> B', 'A -> GMN5']);
    // The note of a link is drawn with the label of that link.
    expect(textsOf(graph.edges[0]!.attributes)).toEqual(['on it']);
  });
});

describe('renderXdotSync: a composite state', () => {
  it('is a cluster, and a link to it ends at its anchor, cut at its border', () => {
    const graph = read('state Comp {', '  A1 --> B1', '}', 'Before --> Comp : enter', 'Comp --> After');
    expect(graph.tree).toEqual({
      nodes: ['Before', 'After'],
      clusters: { cluster_Comp: { nodes: ['Comp', 'Comp.A1', 'Comp.B1'], clusters: {} } },
    });
    expect(askedOf(subgraphOf(graph, 'cluster_Comp'))).toEqual({
      label: 'Comp',
      type: 'state',
      alias: 'Comp',
      line: '2',
      bb: subgraphOf(graph, 'cluster_Comp')['bb'],
    });
    expect(graph.graph['compound']).toBe('true');
    expect(
      graph.edges.map((edge) => [edge.tail, edge.head, edge.attributes['lhead'], edge.attributes['ltail']]),
    ).toEqual([
      ['Comp.A1', 'Comp.B1', undefined, undefined],
      ['Before', 'Comp', 'cluster_Comp', undefined],
      ['Comp', 'After', undefined, 'cluster_Comp'],
    ]);
  });

  it('ends the line of a note at its anchor too, though the note draws that line itself', () => {
    // No link crosses the composite, so svek lays it out as one leaf and the note draws its line to it.
    const graph = read('state Comp {', '  [*] --> In', '}', 'note left of Comp : beside');
    expect(graph.tree).toEqual({
      nodes: ['GMN5'],
      clusters: { cluster_Comp: { nodes: ['Comp', 'Comp.*start*Comp', 'Comp.In'], clusters: {} } },
    });
    const line = graph.edges.find((edge) => edge.tail === 'GMN5')!;
    expect([line.head, line.attributes['lhead'], drawingsOf(line.attributes)]).toEqual(['Comp', 'cluster_Comp', []]);
    expect(graph.graph['compound']).toBe('true');
    expect(askedOf(nodeOf(graph, 'Comp'))).toEqual({ style: 'invis', label: '' });
    expectInside(statedBox(nodeOf(graph, 'Comp')), numbersOf(subgraphOf(graph, 'cluster_Comp')['bb']!));
  });

  it('keeps the links inside a composite that no link crosses: the layout takes them out of the diagram', () => {
    // `Entity#overrideImage` removes them from the diagram's list once the composite is an image of its own.
    const graph = read('state Outer {', '  A1 --> B1 : inner', '  B1 --> C1', '}');
    expect(graph.tree).toEqual({
      nodes: [],
      clusters: { cluster_Outer: { nodes: ['Outer.A1', 'Outer.B1', 'Outer.C1'], clusters: {} } },
    });
    expect(endsOf(graph)).toEqual(['Outer.A1 -> Outer.B1', 'Outer.B1 -> Outer.C1']);
    expect(askedOf(graph.edges[0]!.attributes)).toEqual({ label: 'inner', type: 'dependency', line: '3' });
  });

  it('holds a composite inside it, each state where its own pass draws it', () => {
    const graph = read('state Outer {', '  state Inner {', '    Deep --> Deeper', '  }', '  Beside --> Inner', '}');
    expect(graph.tree).toEqual({
      nodes: [],
      clusters: {
        cluster_Outer: {
          nodes: ['Outer.Beside'],
          clusters: {
            'cluster_Outer.Inner': { nodes: ['Outer.Inner', 'Outer.Inner.Deep', 'Outer.Inner.Deeper'], clusters: {} },
          },
        },
      },
    });
    const outer = numbersOf(subgraphOf(graph, 'cluster_Outer')['bb']!);
    const inner = numbersOf(subgraphOf(graph, 'cluster_Outer.Inner')['bb']!);
    expectInside(inner, outer);
    for (const name of ['Outer.Inner.Deep', 'Outer.Inner.Deeper']) {
      const node = nodeOf(graph, name);
      expectInside(statedBox(node), inner);
      // A state is a rounded rectangle as large as its box.
      drawnBox({ _draw_: node['_draw_']! }).forEach((value, index) =>
        expect(value).toBeCloseTo(statedBox(node)[index]!, 2),
      );
    }
    expectInside(statedBox(nodeOf(graph, 'Outer.Beside')), outer);
  });

  it('puts an entry and an exit point on its border, and a link through one ends at that point', () => {
    const graph = read(
      'state Comp {',
      '  state in1 <<entryPoint>>',
      '  state out1 <<exitPoint>>',
      '  in1 --> Work',
      '  Work --> out1',
      '}',
      '[*] --> in1',
      'out1 --> Done',
    );
    expect(graph.tree).toEqual({
      nodes: ['*start*', 'Done'],
      clusters: { cluster_Comp: { nodes: ['Comp.in1', 'Comp.out1', 'Comp.Work'], clusters: {} } },
    });
    expect(typesOf(graph)).toMatchObject({ 'Comp.in1': 'entrypoint', 'Comp.out1': 'exitpoint' });
    expect(endsOf(graph)).toEqual([
      'Comp.in1 -> Comp.Work',
      'Comp.Work -> Comp.out1',
      '*start* -> Comp.in1',
      'Comp.out1 -> Done',
    ]);
    // Each point is drawn in no group, and its centre is on the border of the composite: top and bottom here.
    const [, bottom, , top] = numbersOf(subgraphOf(graph, 'cluster_Comp')['bb']!);
    expect(numbersOf(nodeOf(graph, 'Comp.in1')['pos']!)[1]).toBeCloseTo(top!, 2);
    expect(numbersOf(nodeOf(graph, 'Comp.out1')['pos']!)[1]).toBeCloseTo(bottom!, 2);
    for (const name of ['Comp.in1', 'Comp.out1']) {
      const node = nodeOf(graph, name);
      const circle = opsOf(node).find(({ op }) => op === 'E' || op === 'e')!;
      expect(circle.numbers.slice(0, 2)).toEqual(numbersOf(node['pos']!));
    }
  });
});

describe('renderXdotSync: concurrent regions', () => {
  const REGIONS = ['state Outer {', '  A1 --> B1', '  --', '  C1 --> D1', '  ||', '  state E1', '}'];

  it('writes each region after the first as a cluster of its own, with its states and links', () => {
    const graph = read(...REGIONS);
    expect(graph.tree).toEqual({
      nodes: [],
      clusters: {
        cluster_Outer: {
          nodes: ['Outer.A1', 'Outer.B1'],
          clusters: {
            'cluster_Outer.CONC1': { nodes: ['Outer.CONC1.C1', 'Outer.CONC1.D1'], clusters: {} },
            'cluster_Outer.CONC2': { nodes: ['Outer.CONC2.E1'], clusters: {} },
          },
        },
      },
    });
    expect(askedOf(subgraphOf(graph, 'cluster_Outer.CONC1'))).toMatchObject({
      type: 'concurrent',
      alias: 'CONC1',
      package: 'Outer',
      line: '4',
      label: '',
    });
    expect(endsOf(graph)).toEqual(['Outer.A1 -> Outer.B1', 'Outer.CONC1.C1 -> Outer.CONC1.D1']);
  });

  it('keeps the dividers in the drawing of the composite, and gives a region none of its own', () => {
    const graph = read(...REGIONS);
    const composite = subgraphOf(graph, 'cluster_Outer');
    const ops = opsOf(composite);
    const dashed = ops.findIndex(({ op, text }) => op === 'S' && text === 'dashed');
    expect(dashed).toBeGreaterThan(0);
    // The line under the name of the composite is solid; the two after the dashed style are the dividers.
    expect(ops.slice(0, dashed).filter(({ op }) => op === 'L')).toHaveLength(1);
    const dividers = ops.slice(dashed).filter(({ op }) => op === 'L');
    expect(dividers).toHaveLength(2);
    const [left, , right] = numbersOf(composite['bb']!);
    for (const { points } of dividers) {
      expect(points![1]).toBe(points![3]);
      expect(points![0]).toBeGreaterThanOrEqual(left!);
      expect(points![2]).toBeLessThanOrEqual(right!);
    }
    for (const name of ['cluster_Outer.CONC1', 'cluster_Outer.CONC2'])
      expect(drawingsOf(subgraphOf(graph, name))).toEqual([]);
  });

  it('places each region inside the composite, and each state inside its region', () => {
    const graph = read(...REGIONS);
    const outer = numbersOf(subgraphOf(graph, 'cluster_Outer')['bb']!);
    const first = numbersOf(subgraphOf(graph, 'cluster_Outer.CONC1')['bb']!);
    const second = numbersOf(subgraphOf(graph, 'cluster_Outer.CONC2')['bb']!);
    expectInside(first, outer);
    expectInside(second, outer);
    // `--` stacks the second region under the first; `||` here is a region of the same stack.
    expect(second[3]).toBeLessThanOrEqual(first[1]!);
    for (const name of ['Outer.CONC1.C1', 'Outer.CONC1.D1']) expectInside(statedBox(nodeOf(graph, name)), first);
    expectInside(statedBox(nodeOf(graph, 'Outer.CONC2.E1')), second);
    for (const name of ['Outer.A1', 'Outer.B1']) {
      expectInside(statedBox(nodeOf(graph, name)), outer);
      expect(statedBox(nodeOf(graph, name))[1]).toBeGreaterThanOrEqual(first[3]!);
    }
  });
});

describe('renderXdotSync: the page of a state diagram', () => {
  const BODY = [
    'state Comp {',
    '  state out1 <<exitPoint>>',
    '  Work --> out1',
    '  --',
    '  Other --> More',
    '}',
    '[*] --> Comp',
    'out1 --> Done : left',
  ];
  const PARTS: readonly { name: string; lines: string[]; texts: string[] }[] = [
    { name: 'no part', lines: [], texts: [] },
    { name: 'a title', lines: ['title The **bold** title'], texts: ['The', 'bold', 'title'] },
    { name: 'a legend', lines: ['legend', 'A legend', 'end legend'], texts: ['A legend'] },
    { name: 'a mainframe', lines: ['mainframe The frame'], texts: ['The frame'] },
    {
      name: 'every part',
      lines: [
        'header Page header',
        'footer Page footer',
        'title The title',
        'caption A caption',
        'mainframe The frame',
      ],
      texts: ['Page header', 'The title', 'The frame', 'A caption', 'Page footer'],
    },
    { name: 'a handwritten drawing', lines: ['!option handwritten true'], texts: [] },
    { name: 'a shadow', lines: ['skinparam shadowing true'], texts: [] },
  ];

  it.each(PARTS)('$name: the page shows what the SVG shows, and the parts are no nodes', ({ lines, texts }) => {
    const source = diagram(...lines, ...BODY);
    expect(pageDifferences(source)).toEqual([]);
    const graph = readBack(graphOf(source).xdot);
    expect(textsOf({ _draw_: graph.graph['_draw_']! })).toEqual(texts);
    expect(graph.nodes.map((node) => node.name)).toEqual([
      'Comp.CONC1.Other',
      'Comp.CONC1.More',
      'Comp',
      'Comp.out1',
      'Comp.Work',
      '*start*',
      'Done',
    ]);
    expect(graph.edges).toHaveLength(4);
  });

  it('is the same whatever `scale` says: a viewer zooms', () => {
    const scaled = (scale: string): string => diagram(scale, 'title The title', ...BODY);
    const plain = graphOf(scaled("' no scale"));
    for (const scale of ['scale 2', 'scale 300 width', 'scale 0.5', 'scale max 50 height']) {
      expect(renderSync(scaled(scale))).not.toBe(renderSync(scaled("' no scale")));
      expect(graphOf(scaled(scale))).toEqual(plain);
    }
  });

  it('draws the banner of a warning on the page, above the diagram', () => {
    const source = diagram('skinparam handwritten true', ...BODY);
    const warning = "'skinparam handwritten' is deprecated: write '!option handwritten true' instead";
    expect(renderSync(source)).toContain('deprecated');
    expect(pageDifferences(source)).toEqual([]);
    const graph = readBack(graphOf(source).xdot);
    // The banner writes its spaces as no-break spaces.
    expect(textsOf({ _draw_: graph.graph['_draw_']! }).map((text) => text.replaceAll('\u00a0', ' '))).toEqual([
      warning,
    ]);
    // The banner pushes the diagram down: the page is taller than the same diagram without it.
    const plain = readBack(graphOf(diagram('!option handwritten true', ...BODY)).xdot);
    expect(numbersOf(graph.graph['bb']!)[3]).toBeGreaterThan(numbersOf(plain.graph['bb']!)[3]!);
  });
});
