/**
 * A legacy activity diagram (`(*) --> "step"`) as xdot (#443), read back from the text that `renderXdotSync`
 * writes: which element is a node, which a cluster, what each is called, and that the page shows what the SVG shows.
 */
import { describe, expect, it } from 'vitest';
import { renderXdotSync, type XdotResult } from '../../../../src/index.js';
import { pageDifferences } from '../../../helpers/description-picture.js';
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

/** Each edge as `tail -> head`, in the order of the file. */
function endsOf(graph: ReadBack): string[] {
  return graph.edges.map((edge) => `${edge.tail} -> ${edge.head}`);
}

/** The `type` of each node, by name. */
function typesOf(graph: ReadBack): Record<string, string | undefined> {
  return Object.fromEntries(graph.nodes.map((node) => [node.name, node.attributes['type']]));
}

/** The `label` of each node that has one, by name. */
function labelsOf(graph: ReadBack): Record<string, string> {
  return Object.fromEntries(
    graph.nodes.flatMap((node) => {
      const label = node.attributes['label'];
      return label === undefined || label === '' ? [] : [[node.name, label]];
    }),
  );
}

const STEPS = ['(*) --> "First step"', '-->[then] "Second step" as S2', 'S2 --> (*)'];

describe('renderXdotSync: the steps of a legacy activity diagram', () => {
  it('writes the start, each activity and the end as nodes, and each arrow as an edge with its label', () => {
    const graph = read(...STEPS);
    expect(typesOf(graph)).toEqual({
      start: 'start',
      'First step': 'activity',
      S2: 'activity',
      end: 'end',
    });
    // The start and the end carry the display upstream gives them, which no drawing shows
    // (`activitydiagram/ActivityDiagram.java:82-95`, `getStart` and `getEnd`); an activity carries the text in its box.
    expect(labelsOf(graph)).toEqual({ start: 'start', 'First step': 'First step', S2: 'Second step', end: 'end' });
    expect(graph.edges.map((edge) => [`${edge.tail} -> ${edge.head}`, askedOf(edge.attributes)])).toEqual([
      ['start -> First step', { type: 'dependency', line: '2' }],
      ['First step -> S2', { label: 'then', type: 'dependency', line: '3' }],
      ['S2 -> end', { type: 'dependency', line: '4' }],
    ]);
  });

  it("names a branch and a synchronisation bar by the author's word", () => {
    const graph = read(
      '(*) --> "Check"',
      'if "ok?" then',
      '  -->[yes] "Go on"',
      'else',
      '  -->[no] "Stop"',
      'endif',
      '"Go on" --> ===B1===',
      '===B1=== --> "Left"',
      '===B1=== --> "Right"',
    );
    // The branch has no name of the author's: upstream numbers it (`#4`).
    expect(typesOf(graph)).toEqual({
      start: 'start',
      Check: 'activity',
      '#4': 'branch',
      'Go on': 'activity',
      Stop: 'activity',
      B1: 'bar',
      Left: 'activity',
      Right: 'activity',
    });
    // The condition is drawn at the head of the arrow into the branch, and each way out carries its own label.
    expect(
      graph.edges.map((edge) => [
        `${edge.tail} -> ${edge.head}`,
        edge.attributes['label'],
        edge.attributes['headlabel'],
      ]),
    ).toEqual([
      ['start -> Check', undefined, undefined],
      ['Check -> #4', undefined, 'ok?'],
      ['#4 -> Go on', 'yes', undefined],
      ['#4 -> Stop', 'no', undefined],
      ['Go on -> B1', undefined, undefined],
      ['B1 -> Left', undefined, undefined],
      ['B1 -> Right', undefined, undefined],
    ]);
  });

  it('writes a note as a node, and the line to its activity as an edge', () => {
    const graph = read('(*) --> "Work"', 'note right: beside Work', '"Work" --> (*)');
    const notes = graph.nodes.filter((node) => node.attributes['type'] === 'note');
    expect(notes.map((node) => node.attributes['label'])).toEqual(['beside Work']);
    expect(endsOf(graph)).toContain(`Work -> ${notes[0]!.name}`);
  });
});

describe('renderXdotSync: a partition of a legacy activity diagram', () => {
  it('is a cluster that holds its activities, and a link into it ends at the activity', () => {
    const graph = read('(*) --> "Outside"', 'partition Team {', '  "Outside" --> "Inside"', '}', '"Inside" --> (*)');
    expect(graph.tree).toEqual({
      nodes: ['start', 'Outside', 'end'],
      clusters: { cluster_Team: { nodes: ['Team.Inside'], clusters: {} } },
    });
    const partition = graph.subgraphs.find((subgraph) => subgraph.name === 'cluster_Team')!;
    expect(askedOf(partition.attributes)).toMatchObject({ label: 'Team', type: 'partition' });
    expect(endsOf(graph)).toEqual(['start -> Outside', 'Outside -> Team.Inside', 'Team.Inside -> end']);
  });
});

describe('renderXdotSync: the page of a legacy activity diagram', () => {
  it.each([
    ['plain steps', diagram(...STEPS)],
    ['a title and a partition', diagram('title Flow', '(*) --> "A"', 'partition P {', '  "A" --> "B"', '}')],
    ['a note', diagram('(*) --> "Work"', 'note right: beside Work', '"Work" --> (*)')],
  ])('shows what the SVG shows: %s', (_name, source) => {
    expect(pageDifferences(source)).toEqual([]);
  });

  it('is the same whatever `scale` says: a viewer zooms', () => {
    expect(renderXdotSync(diagram('scale 2', ...STEPS))).toEqual({
      ...renderXdotSync(diagram("' no scale", ...STEPS)),
    });
  });

  it('has no xdot under `!pragma layout elk`: the result says the type is unsupported', () => {
    expect(renderXdotSync(diagram('!pragma layout elk', ...STEPS))).toEqual({
      kind: 'unsupported',
      diagramType: 'activity-legacy',
    });
  });
});
