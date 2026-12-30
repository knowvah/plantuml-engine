/**
 * An activity diagram as xdot (#446), read back from the text that `renderXdotSync` writes: a step is a node, an
 * arrow between two steps an edge, a partition and a swimlane a cluster, and the page shows what the SVG shows.
 */
import { describe, expect, it } from 'vitest';
import { renderXdotSync, type XdotResult } from '../../../../src/index.js';
import { capturePage, pageDifferences } from '../../../helpers/description-picture.js';
import { askedOf } from '../../../helpers/xdot-export.js';
import { readBack, type ReadBack } from '../../../helpers/xdot-graph.js';

type Graph = Extract<XdotResult, { kind: 'graph' }>;

function graphOf(source: string): Graph {
  const result = renderXdotSync(source);
  if (result.kind !== 'graph') throw new Error(`expected a graph, got ${JSON.stringify(result)}`);
  return result;
}

/** The body of a diagram between its start and end lines. */
function diagram(...body: string[]): string {
  return ['@startuml', ...body, '@enduml'].join('\n');
}

function read(...body: string[]): ReadBack {
  return readBack(graphOf(diagram(...body)).xdot);
}

/** Each edge as `tail -> head`, with its label where it has one, sorted: the layout draws arrows in its own order. */
function arrowsOf(graph: ReadBack): string[] {
  const texts = graph.edges.map((edge) => {
    const label = edge.attributes['label'];
    return `${edge.tail} -> ${edge.head}${label === undefined ? '' : ` : ${label}`}`;
  });
  return texts.sort();
}

/** Each node as its name and its kind. */
function kindsOf(graph: ReadBack): [string, string | undefined][] {
  return graph.nodes.map((node) => [node.name, node.attributes['type']]);
}

const ORDER = [
  'start',
  ':Check order;',
  'if (in stock?) then (yes)',
  ':Ship;',
  'else (no)',
  ':Refund;',
  'endif',
  'stop',
];

describe('renderXdotSync: the steps of an activity diagram', () => {
  it('writes each step, diamond and end as a node named by its text, or by what it is', () => {
    const graph = read(...ORDER);
    expect(graph.tree).toEqual({
      nodes: ['start', 'Check order', 'in stock?', 'Ship', 'Refund', 'merge', 'stop'],
      clusters: {},
    });
    expect(graph.nodes.map((node) => askedOf(node.attributes))).toEqual([
      { type: 'start' },
      { label: 'Check order', type: 'activity' },
      { label: 'in stock?', type: 'branch' },
      { label: 'Ship', type: 'activity' },
      { label: 'Refund', type: 'activity' },
      { type: 'merge' },
      { type: 'stop' },
    ]);
  });

  it('keeps two steps with the same text apart', () => {
    const graph = read('start', ':log;', ':work;', ':log;', 'end');
    expect(kindsOf(graph)).toEqual([
      ['start', 'start'],
      ['log', 'activity'],
      ['work', 'activity'],
      ['log#2', 'activity'],
      ['end', 'end'],
    ]);
    expect(arrowsOf(graph)).toEqual(['log -> work', 'log#2 -> end', 'start -> log', 'work -> log#2']);
  });

  it('gives the text of a step without its markup, line by line', () => {
    const [node] = read(':step **one**', 'and //two//;').nodes;
    expect(node!.name).toBe('step one\\nand two');
    expect(askedOf(node!.attributes)).toEqual({ label: 'step one\\nand two', type: 'activity' });
  });

  it('names the diamonds and the bars of a loop and of a fork', () => {
    const graph = read(
      'start',
      'while (more?) is (yes)',
      ':read;',
      'endwhile (no)',
      'repeat',
      ':try;',
      'repeat while (again?)',
      'fork',
      ':left;',
      'fork again',
      ':right;',
      'end fork',
      'stop',
    );
    expect(kindsOf(graph)).toEqual([
      ['start', 'start'],
      ['read', 'activity'],
      ['more?', 'branch'],
      ['try', 'activity'],
      ['repeat', 'merge'],
      ['again?', 'branch'],
      ['fork', 'bar'],
      ['left', 'activity'],
      ['right', 'activity'],
      ['join', 'bar'],
      ['stop', 'stop'],
    ]);
    expect(arrowsOf(graph)).toEqual([
      'again? -> fork',
      'again? -> repeat',
      'fork -> left',
      'fork -> right',
      'join -> stop',
      'left -> join',
      'more? -> read',
      'more? -> repeat',
      'read -> more?',
      'repeat -> try',
      'right -> join',
      'start -> more?',
      'try -> again?',
    ]);
  });

  it('draws the texts beside a diamond with its node', () => {
    const graph = read(...ORDER);
    const diamond = graph.nodes.find((node) => node.name === 'in stock?')!;
    const drawn = diamond.attributes['_ldraw_'] ?? '';
    expect(['in stock?', 'yes', 'no'].filter((text) => !drawn.includes(`-${text} `))).toEqual([]);
  });

  it('gives the link of a step as its URL and tooltip', () => {
    // A list item takes a link after its text (`CommandActivityList.java:100-111`).
    const [node] = read('- open [[http://a.example{tip}]]').nodes;
    expect(askedOf(node!.attributes)).toEqual({
      label: 'open',
      type: 'activity',
      URL: 'http://a.example',
      tooltip: 'tip',
    });
  });

  it('writes a note as a node of its own', () => {
    const graph = read('start', ':pack;', 'note right: with **care**', 'stop');
    expect(kindsOf(graph)).toEqual([
      ['start', 'start'],
      ['note', 'note'],
      ['pack', 'activity'],
      ['stop', 'stop'],
    ]);
    expect(askedOf(graph.nodes[1]!.attributes)).toEqual({ label: 'with care', type: 'note' });
  });

  it('links a note to the step its outline points at, with a route and no drawing of its own', () => {
    const graph = read('start', ':pack;', 'note right: with **care**', 'stop');
    const link = graph.edges.find((edge) => edge.head === 'note')!;
    expect([link.tail, askedOf(link.attributes)]).toEqual(['pack', { type: 'association', dir: 'none' }]);
    expect(Object.keys(link.attributes).filter((name) => name.endsWith('draw_'))).toEqual([]);
    const [from, to] = [link.attributes['pos']!.split(' ')[0]!, link.attributes['pos']!.split(' ').at(-1)!];
    // The note stands to the right of its step, level with it.
    expect(Number(from.split(',')[0])).toBeLessThan(Number(to.split(',')[0]));
    expect(from.split(',')[1]).toBe(to.split(',')[1]);
  });
});

describe('renderXdotSync: the arrows of an activity diagram', () => {
  it('writes an arrow between two steps as an edge from the one to the other', () => {
    const graph = read(...ORDER);
    expect(arrowsOf(graph)).toEqual([
      'Check order -> in stock?',
      'Refund -> merge',
      'Ship -> merge',
      'in stock? -> Refund',
      'in stock? -> Ship',
      'merge -> stop',
      'start -> Check order',
    ]);
    expect(graph.edges.map((edge) => askedOf(edge.attributes))).toEqual(graph.edges.map(() => ({ type: 'flow' })));
  });

  it('gives the text of an arrow as the label of its edge', () => {
    const graph = read('start', ':bill;', '-> paid **now**;', 'stop');
    expect(arrowsOf(graph)).toEqual(['bill -> stop : paid now', 'start -> bill']);
  });

  it('gives each edge a route along its arrow, from its tail to its head', () => {
    const graph = read('start', ':one;', 'stop');
    const ys = graph.edges.map((edge) => {
      const points = edge.attributes['pos']!.split(' ').map((point) => Number(point.split(',')[1]));
      return [points[0]!, points.at(-1)!];
    });
    // The diagram runs down the page, and y grows upwards in xdot.
    expect(ys.map(([from, to]) => from! > to!)).toEqual([true, true]);
  });

  it('draws the head of an arrow apart from its line', () => {
    const [edge] = read('start', ':one;').edges;
    expect(Object.keys(edge!.attributes).filter((name) => name.endsWith('draw_'))).toEqual(['_draw_', '_hdraw_']);
  });

  it('leads each way out of an else-if chain to the step after it', () => {
    // They meet on a line, with no diamond: three arrows end at it and one leaves it.
    const source = diagram('start', 'if (A) then', ':AA;', 'elseif (B) then', ':BB;', 'else', ':EE;', 'endif', 'stop');
    const graph = readBack(graphOf(source).xdot);
    expect(arrowsOf(graph)).toEqual([
      'A -> AA',
      'A -> B',
      'AA -> stop',
      'B -> BB',
      'B -> EE',
      'BB -> stop',
      'EE -> stop',
      'start -> A',
    ]);
    expect(pageDifferences(source)).toEqual([]);
  });

  it.each([
    [
      'a `break` to the step after its loop',
      ['while (w) is (y)', ':in;', 'if (q) then (y)', ':out;', 'break', 'else (n)', 'endif', 'endwhile (n)', ':after;'],
      'out -> after',
    ],
    [
      'a `switch` to each of its cases',
      ['switch (s)', 'case (1)', ':one;', 'case (2)', ':two;', 'case (3)', ':three;', 'endswitch'],
      's -> two',
    ],
    [
      'a vertical `if` to the step after it',
      ['!pragma useVerticalIf on', 'if (A) then', ':AA;', 'elseif (B) then', ':BB;', 'else', ':EE;', 'endif'],
      'BB -> merge',
    ],
    [
      'a `goto` to the step its label is before',
      ['if (A) then (y)', 'label here', ':AA;', 'else', 'if (B) then (y)', ':BB;', 'goto here', 'endif', 'endif'],
      'BB -> AA',
    ],
  ])('leads %s', (_name, body, arrow) => {
    const source = diagram('start', ...body, 'stop');
    expect(arrowsOf(readBack(graphOf(source).xdot)).map((each) => each.split(' : ')[0])).toContain(arrow);
    expect(pageDifferences(source)).toEqual([]);
  });

  it('keeps on the page what leads to no step: an else-if chain that ends the diagram', () => {
    const source = diagram('start', 'if (A) then', ':AA;', 'elseif (B) then', ':BB;', 'else', ':EE;', 'endif');
    expect(arrowsOf(readBack(graphOf(source).xdot))).toEqual(['A -> AA', 'A -> B', 'B -> BB', 'B -> EE', 'start -> A']);
    expect(pageDifferences(source)).toEqual([]);
  });
});

describe('renderXdotSync: partitions and swimlanes', () => {
  it('writes a partition as a cluster around its steps, and a partition in a partition inside it', () => {
    const graph = read(
      'start',
      'partition Outer {',
      ':a;',
      'partition Inner {',
      ':b;',
      'note right: n',
      '}',
      '}',
      'stop',
    );
    expect(graph.tree).toEqual({
      nodes: ['start', 'stop'],
      clusters: {
        cluster_Outer: { nodes: ['a'], clusters: { cluster_Inner: { nodes: ['note', 'b'], clusters: {} } } },
      },
    });
    const types = graph.subgraphs.map(({ name, attributes }) => [name, attributes['label'], attributes['type']]);
    expect(types).toEqual([
      ['cluster_Outer', 'Outer', 'partition'],
      ['cluster_Inner', 'Inner', 'partition'],
    ]);
    expect(arrowsOf(graph)).toEqual(['a -> b', 'b -> note', 'b -> stop', 'start -> a']);
  });

  it('writes a swimlane as a cluster with its steps, whichever lane the diagram is in at the time', () => {
    const graph = read('|Sales|', 'start', ':quote;', '|Ops|', ':make;', '|Sales|', ':bill;', 'stop');
    expect(graph.tree).toEqual({
      nodes: [],
      clusters: {
        cluster_Sales: { nodes: ['start', 'quote', 'bill', 'stop'], clusters: {} },
        cluster_Ops: { nodes: ['make'], clusters: {} },
      },
    });
    const types = graph.subgraphs.map(({ name, attributes }) => [name, attributes['label'], attributes['type']]);
    expect(types).toEqual([
      ['cluster_Sales', 'Sales', 'swimlane'],
      ['cluster_Ops', 'Ops', 'swimlane'],
    ]);
    expect(arrowsOf(graph)).toEqual(['bill -> stop', 'make -> bill', 'quote -> make', 'start -> quote']);
  });

  it('draws the title of a swimlane with its cluster', () => {
    const graph = read('|Sales|', 'start', '|Ops|', ':make;');
    const drawn = graph.subgraphs.map(
      ({ attributes }) => `${attributes['_draw_'] ?? ''}${attributes['_ldraw_'] ?? ''}`,
    );
    expect(drawn.map((text, index) => text.includes(['-Sales ', '-Ops '][index]!))).toEqual([true, true]);
  });

  it('puts a partition of a swimlane inside it', () => {
    const graph = read('|Sales|', 'start', '|Ops|', 'partition Build {', ':make;', '}', '|Sales|', 'stop');
    expect(graph.tree).toEqual({
      nodes: [],
      clusters: {
        cluster_Sales: { nodes: ['start', 'stop'], clusters: {} },
        cluster_Ops: { nodes: [], clusters: { cluster_Build: { nodes: ['make'], clusters: {} } } },
      },
    });
  });
});

describe('renderXdotSync: the page of an activity diagram', () => {
  const LOOPS = [
    'start',
    'while (more?) is (yes)',
    ':read;',
    'endwhile (no)',
    'repeat',
    ':try;',
    'backward :again;',
    'repeat while (retry?) is (yes) not (no)',
    'fork',
    ':left;',
    'fork again',
    ':right;',
    'end fork',
    'stop',
  ];

  it.each([
    ['steps and a branch', diagram(...ORDER)],
    ['loops and a fork', diagram(...LOOPS)],
    [
      'a note, a coloured step and a link',
      diagram('start', '#pink:**bold** [[http://a.example go]];', 'note left', 'two', 'lines', 'end note', 'stop'),
    ],
    [
      'arrows with a text, a colour and a style',
      diagram('start', '-[#red,dashed]-> first;', ':a;', '-[#blue;#green]-> two;', ':b;', '-[hidden]->', ':c;', 'stop'),
    ],
    [
      'partitions',
      diagram('start', 'partition Outer {', ':a;', 'partition #lightgreen Inner {', ':b;', '}', '}', 'stop'),
    ],
    [
      'swimlanes',
      diagram(
        '|#lightblue|Sales|',
        'start',
        ':quote;',
        '|Ops|',
        'partition Build {',
        ':make;',
        '}',
        '|Sales|',
        ':bill;',
        'stop',
      ),
    ],
    [
      'a switch, an else-if and an end',
      diagram(
        'start',
        'switch (kind?)',
        'case (a)',
        ':A;',
        'case (b)',
        ':B;',
        'endswitch',
        'if (x?) then (1)',
        ':one;',
        'elseif (y?) then (2)',
        ':two;',
        'else (3)',
        'end',
        'endif',
        'stop',
      ),
    ],
    ['a connector, a kill and a detach', diagram('start', ':a;', '(A)', 'detach', '(A)', ':b;', 'kill')],
    ['a goto', diagram('start', 'label again', ':a;', 'if (more?) then (yes)', 'goto again', 'endif', 'stop')],
    ['signal shapes', diagram('start', ':send>', ':receive<', ':store]', ':task|', ':input/', 'stop')],
    ['a title', diagram('title Order', ...ORDER)],
    ['a mainframe and a legend', diagram('mainframe Frame', 'legend', 'key', 'end legend', ...ORDER)],
    // The older way to colour a step is answered with a banner.
    ['a warning', diagram('start', '#pink:old;', 'stop')],
    ['one colour', diagram('skinparam monochrome true', 'start', ':tinted; <<#LightBlue>>', 'stop')],
    ['a margin of its own', diagram('<style>', 'document { Margin 40 }', '</style>', ...ORDER)],
    [
      'a margin of its own under a title',
      diagram('<style>', 'document { Margin 40 }', '</style>', 'title T', ...ORDER),
    ],
    ['a shadow', diagram('skinparam shadowing true', ...ORDER)],
  ])('shows what the SVG shows: %s', (_name, source) => {
    expect(pageDifferences(source)).toEqual([]);
  });

  it('puts the nodes under a warning banner, where the SVG draws the diagram', () => {
    const yOf = (source: string): number => capturePage(source).picture.elements[0]!.y;
    const pageOf = (source: string): number => capturePage(source).picture.height;
    const warned = diagram('start', '#pink:old;', 'stop');
    const plain = diagram('start', ':old; <<#pink>>', 'stop');
    const banner = pageOf(warned) - pageOf(plain);
    expect(banner).toBeGreaterThan(0);
    expect(yOf(warned) - yOf(plain)).toBeCloseTo(banner, 6);
  });

  it('is the same whatever `scale` says: a viewer zooms', () => {
    expect(renderXdotSync(diagram('scale 2', ...ORDER))).toEqual(renderXdotSync(diagram("' no scale", ...ORDER)));
  });

  it('draws a step that the SVG draws in two swimlanes as one node', () => {
    // A `switch` whose cases are in different lanes is drawn once in each (`in-switch.puml`).
    const source = diagram(
      'swimlane L1',
      'switch (x?)',
      'case (1)',
      ':a;',
      'case (2)',
      'swimlane L2',
      ':b;',
      'endswitch',
    );
    const graph = readBack(graphOf(source).xdot);
    const names = graph.nodes.map((node) => node.name).sort();
    // Each step is in the lane the layout drew it in first, so the other lane has none and is a node.
    expect(names).toEqual(['L2', 'a', 'b', 'merge', 'x?']);
    expect(pageDifferences(source)).toEqual([]);
  });
});
