/**
 * A sequence diagram as xdot (#444), read back from the text that `renderXdotSync` writes: a participant is a
 * node, a message an edge in the order of the source, and the page shows what the SVG shows.
 */
import { describe, expect, it } from 'vitest';
import { renderXdotPagesSync, renderXdotSync, type XdotResult } from '../../../../src/index.js';
import { capturePage, pageDifferences } from '../../../helpers/description-picture.js';
import { askedOf } from '../../../helpers/xdot-export.js';
import { readBack, type ReadBack } from '../../../helpers/xdot-graph.js';

type Graph = Extract<XdotResult, { kind: 'graph' }>;

function graphOf(source: string): Graph {
  const result = renderXdotSync(source);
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

/** Each edge as `tail -> head`, with its label, in the order of the file. */
function messagesOf(graph: ReadBack): string[] {
  return graph.edges.map((edge) => `${edge.tail} -> ${edge.head} : ${edge.attributes['label'] ?? ''}`);
}

const TALK = ['participant Alice', 'actor Bob', 'Alice -> Bob : hello', 'Bob --> Alice : done'];

describe('renderXdotSync: the participants of a sequence diagram', () => {
  it('writes each participant as a node with its kind, and nothing else as one', () => {
    const graph = read(...TALK);
    expect(graph.tree).toEqual({ nodes: ['Alice', 'Bob'], clusters: {} });
    expect(graph.nodes.map((node) => askedOf(node.attributes))).toEqual([
      { label: 'Alice', type: 'participant', alias: 'Alice', line: '2' },
      { label: 'Bob', type: 'actor', alias: 'Bob', line: '3' },
    ]);
  });

  it('names a participant by its code, and keeps what it shows as its label', () => {
    const graph = read('participant "Order service" as OS <<core>>', 'database DB', 'OS -> DB : save');
    expect(graph.nodes.map((node) => askedOf(node.attributes))).toEqual([
      { label: 'Order service', type: 'participant', alias: 'OS', stereotype: 'core', line: '2' },
      { label: 'DB', type: 'database', alias: 'DB', line: '3' },
    ]);
    expect(messagesOf(graph)).toEqual(['OS -> DB : save']);
  });

  it('keeps the rows of a stereotype out of the name, over it or under it', () => {
    const declared = 'participant A <<svc>> <<core>>';
    const over = read(declared, 'A -> A : m').nodes[0]!;
    const under = read('skinparam stereotypePosition bottom', declared, 'A -> A : m').nodes[0]!;
    expect(askedOf(over.attributes)).toMatchObject({ label: 'A', stereotype: 'svc core' });
    expect(askedOf(under.attributes)).toMatchObject({ label: 'A', stereotype: 'svc core' });
  });

  it('gives the link of a participant as its URL and tooltip', () => {
    const [node] = read('participant A [[http://a.example{tip}]]', 'A -> A : m').nodes;
    expect(askedOf(node!.attributes)).toMatchObject({ URL: 'http://a.example', tooltip: 'tip' });
  });

  it('draws the head, the lifeline and the foot of a participant with its node', () => {
    const graph = read(...TALK);
    const alice = graph.nodes.find((node) => node.name === 'Alice')!;
    const texts = [...(alice.attributes['_ldraw_'] ?? '').matchAll(/ -Alice /g)];
    // The name is drawn in the head and in the foot.
    expect(texts).toHaveLength(2);
  });
});

describe('renderXdotSync: the messages of a sequence diagram', () => {
  it('writes each message as an edge from its sender to its receiver, in the order of the source', () => {
    const graph = read(...TALK);
    expect(graph.edges.map((edge) => [`${edge.tail} -> ${edge.head}`, askedOf(edge.attributes)])).toEqual([
      ['Alice -> Bob', { label: 'hello', type: 'message', line: '4' }],
      ['Bob -> Alice', { label: 'done', type: 'message', line: '5' }],
    ]);
  });

  it('keeps two messages between the same pair apart, and a message to itself as a loop', () => {
    const graph = read('Alice -> Bob : one', 'Alice -> Bob : two', 'Bob -> Bob : think');
    expect(messagesOf(graph)).toEqual(['Alice -> Bob : one', 'Alice -> Bob : two', 'Bob -> Bob : think']);
  });

  it('gives each edge a route along its arrow, from the sender to the receiver', () => {
    const graph = read(...TALK);
    const xs = graph.edges.map((edge) => {
      const points = edge.attributes['pos']!.split(' ').map((point) => Number(point.split(',')[0]));
      return [points[0]!, points.at(-1)!];
    });
    // Alice is on the left: the first message runs to the right and the answer to the left.
    expect(xs[0]![0]).toBeLessThan(xs[0]![1]!);
    expect(xs[1]![0]).toBeGreaterThan(xs[1]![1]!);
  });
});

describe('renderXdotSync: boxes and the outside of a sequence diagram', () => {
  it('writes a box as a cluster around its participants, and a box in a box inside it', () => {
    const graph = read(
      'box "Outer"',
      'box',
      'participant A',
      'end box',
      'participant B',
      'end box',
      'participant C',
      'A -> C : m',
    );
    expect(graph.tree).toEqual({
      nodes: ['C'],
      clusters: { cluster_Outer: { nodes: ['B'], clusters: { cluster_box: { nodes: ['A'], clusters: {} } } } },
    });
    const types = graph.subgraphs.map(({ name, attributes }) => [name, attributes['label'], attributes['type']]);
    // A box without a title is named `box`, and shows no text.
    expect(types).toEqual([
      ['cluster_Outer', 'Outer', 'box'],
      ['cluster_box', '', 'box'],
    ]);
  });

  it('ends a message from or to the outside at the anchor of that side, which has no drawing', () => {
    const graph = read('participant A', '[-> A : in', 'A ->] : out', '[<- A : back', '?-> A : short');
    expect(messagesOf(graph)).toEqual(['[ -> A : in', 'A -> ] : out', 'A -> [ : back', '[ -> A : short']);
    const anchors = graph.nodes.filter((node) => node.name !== 'A');
    expect(anchors.map((node) => [node.name, node.attributes['style'], node.attributes['_draw_']])).toEqual([
      ['[', 'invis', undefined],
      [']', 'invis', undefined],
    ]);
  });

  it('has an anchor only for a side that a message of the page ends at', () => {
    const graph = read('participant A', 'A ->] : out');
    expect(graph.nodes.map((node) => node.name)).toEqual(['A', ']']);
  });

  it('says where a message has a mark at both of its ends', () => {
    const graph = read('A <-> B : both', 'A -> B : one');
    expect(graph.edges.map((edge) => edge.attributes['dir'])).toEqual(['both', undefined]);
  });

  it('numbers a message as it is drawn', () => {
    const graph = read('autonumber', 'A -> B : one', 'B -> A : two');
    expect(messagesOf(graph)).toEqual(['A -> B : 1 one', 'B -> A : 2 two']);
  });
});

describe('renderXdotSync: the page of a sequence diagram', () => {
  it.each([
    ['plain messages', diagram(...TALK)],
    [
      'a note, a divider and a frame',
      diagram(
        ...TALK,
        'note right: aside',
        '== later ==',
        'alt ok',
        'Alice -> Bob : again',
        'else no',
        'Bob -> Alice : stop',
        'end',
      ),
    ],
    [
      'an activation and a box',
      diagram(
        'box "Back"',
        'participant S',
        'end box',
        'A -> S : call',
        'activate S',
        'S --> A : back',
        'deactivate S',
      ),
    ],
    ['a title', diagram('title Talk', ...TALK)],
    ['a mainframe and a legend', diagram('mainframe Frame', 'legend', 'key', 'end legend', ...TALK)],
    [
      'a box in a box',
      diagram('box "Outer"', 'box "Inner"', 'participant A', 'end box', 'participant B', 'end box', 'A -> B : m'),
    ],
    [
      'the outside, a created participant and several receivers',
      diagram('[-> A : in', 'create C', 'A -> C : new', 'A -> B & C : all', 'A ->] : out'),
    ],
    ['a warning', diagram('skinparam ParticipantPadding 10', ...TALK)],
    ['handwriting', diagram('skinparam handwritten true', ...TALK)],
    ['one colour', diagram('skinparam monochrome true', 'participant Alice #LightBlue', ...TALK)],
    ['a margin of its own', diagram('<style>', 'document { Margin 40 }', '</style>', ...TALK)],
  ])('shows what the SVG shows: %s', (_name, source) => {
    expect(pageDifferences(source)).toEqual([]);
  });

  it('puts the nodes under a warning banner, where the SVG draws the diagram', () => {
    const yOf = (source: string): number => capturePage(source).picture.elements[0]!.y;
    const pageOf = (source: string): number => capturePage(source).picture.height;
    const warned = diagram('skinparam ParticipantPadding 10', ...TALK);
    const plain = diagram("' no warning", ...TALK);
    const banner = pageOf(warned) - pageOf(plain);
    expect(banner).toBeGreaterThan(0);
    expect(yOf(warned) - yOf(plain)).toBeCloseTo(banner, 6);
  });

  it('gives one result for each page of `newpage`', () => {
    const pages = renderXdotPagesSync(diagram('Alice -> Bob : first', 'newpage', 'Bob -> Alice : second'));
    expect(pages.map((page) => page.kind)).toEqual(['graph', 'graph']);
    expect(pages.map((page) => messagesOf(readBack((page as Graph).xdot)))).toEqual([
      ['Alice -> Bob : first'],
      ['Bob -> Alice : second'],
    ]);
  });

  it('is the same whatever `scale` says: a viewer zooms', () => {
    expect(renderXdotSync(diagram('scale 2', ...TALK))).toEqual(renderXdotSync(diagram("' no scale", ...TALK)));
  });
});
