/**
 * The xdot export on every fixture of the repository that `!pragma layout elk` lays out (#447). ELK's drawing has no
 * group for an element or a link, as the jar's has none, so the drawing names them itself (`MyElkDrawing.ts`,
 * `MyElkEdge.ts`). The page shows what our SVG of the same source shows, and the graph says what it says without the
 * pragma: the same elements, links and attributes, at ELK's positions.
 */
import { describe, expect, it, vi } from 'vitest';
import { loadElk, renderXdot, renderXdotSync, type XdotResult } from '../../../../src/index.js';
import { CI_RENDER_BUDGET_MS } from '../../../helpers/ci-test-budgets.js';
import { pageDifferences } from '../../../helpers/description-picture.js';
import { fixtureNamesDeep, fixtureOptions, fixtureSource, unscaled } from '../../../helpers/xdot-fixtures.js';
import { positionedNodes, readBack } from '../../../helpers/xdot-graph.js';

vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });

const PRAGMA = /^[ \t]*!pragma[ \t]+layout[ \t]+elk.*$/m;
const ALL = fixtureNamesDeep('.').filter((name) => PRAGMA.test(fixtureSource(name)));
const OPTIONS = { ...fixtureOptions(), elk: await loadElk() };
const RESULTS = new Map(ALL.map((name) => [name, renderXdotSync(fixtureSource(name), OPTIONS)]));
const namesOf = (kind: XdotResult['kind']): string[] => ALL.filter((name) => RESULTS.get(name)!.kind === kind);

/** ELK draws an element that is hidden, and a legacy activity's `{` keeps the link that the other layout folds. */
const OTHER_CONTENT = [
  'activity-legacy/elk-lap-inner-brace.puml',
  'class-entity-images/hidden-mix-elk.puml',
  'hidden-note-host/hnh-desc-elk-hide-host.puml',
];

/** What the layout decides and the drawing states: everything else is the author's. */
const PLACED = /^(?:pos|lp|bb|width|height|head_lp|tail_lp|_.*_)$/;

function said(attributes: Record<string, string>): Record<string, string> {
  return Object.fromEntries(Object.entries(attributes).filter(([key]) => !PLACED.test(key)));
}

/** The names, the ends and the attributes of a graph, without its positions and its drawing. */
function contentOf(result: XdotResult | undefined): unknown {
  if (result?.kind !== 'graph') return result;
  const { nodes, edges, subgraphs, tree } = readBack(result.xdot);
  const byName = (a: { name: string }, b: { name: string }): number => a.name.localeCompare(b.name);
  return {
    nodes: nodes.map(({ name, attributes }) => ({ name, ...said(attributes) })).sort(byName),
    edges: edges.map(({ tail, head, attributes }) => `${tail} -> ${head} ${JSON.stringify(said(attributes))}`).sort(),
    clusters: subgraphs.map(({ name, parent, attributes }) => ({ name, parent, ...said(attributes) })).sort(byName),
    topLevel: [...tree.nodes].sort(),
  };
}

describe('fixtures laid out by ELK, drawn as xdot', () => {
  it('draws 107 of the 118; the others are chen diagrams, or sources that the SVG functions refuse too', () => {
    const counts = (['graph', 'unsupported', 'error'] as const).map((kind) => namesOf(kind).length);
    expect([ALL.length, ...counts]).toEqual([118, 107, 8, 3]);
    expect(namesOf('unsupported').every((name) => name.startsWith('cheneer/'))).toBe(true);
  });

  it.each(namesOf('graph'))('%s: the page shows what the SVG shows', (name) => {
    const source = fixtureSource(name);
    expect(pageDifferences(source, OPTIONS, unscaled(source))).toEqual([]);
  });

  it.each(namesOf('graph'))('%s: every node has a position, and every edge a route', (name) => {
    const { xdot, edges } = RESULTS.get(name) as Extract<XdotResult, { kind: 'graph' }>;
    const { nodes, positioned } = positionedNodes(xdot);
    expect(positioned).toBe(nodes);
    expect(readBack(xdot).edges.filter((edge) => edge.attributes['pos'] !== undefined)).toHaveLength(edges);
  });

  it.each(namesOf('graph').filter((name) => !OTHER_CONTENT.includes(name)))(
    '%s: says what it says without the pragma',
    (name) => {
      const plain = renderXdotSync(fixtureSource(name).replace(PRAGMA, "' the other layout"), OPTIONS);
      expect(contentOf(RESULTS.get(name))).toEqual(contentOf(plain));
    },
  );
});

describe('an edge that ELK routed', () => {
  const SOURCE = [
    '@startuml',
    '!pragma layout elk',
    'package p {',
    'class A',
    '}',
    'class B',
    'class C',
    'A "1" --> "n" B : uses',
    'p ..> C',
    '@enduml',
  ].join('\n');

  it('has straight sections as its curve, and its heads and labels apart', () => {
    const result = renderXdotSync(SOURCE, OPTIONS);
    if (result.kind !== 'graph') throw new Error(JSON.stringify(result));
    const { edges, tree } = readBack(result.xdot);
    expect(edges.map(({ tail, head }) => [tail, head])).toEqual([
      ['p.A', 'B'],
      ['p', 'C'],
    ]);
    expect(edges[1]!.attributes).toMatchObject({ ltail: 'cluster_p' });
    expect(tree.clusters['cluster_p']!.nodes).toEqual(['p', 'p.A']);
    const { attributes } = edges[0]!;
    // `3n + 1` points, and every step runs along one axis: ELK's routes are orthogonal.
    const points = attributes['pos']!.replace(/^[se],\S+ /, '')
      .split(' ')
      .map((point) => point.split(',').map(Number));
    expect(points.length % 3).toBe(1);
    for (const [index, [x, y]] of points.slice(1).entries())
      expect(Math.min(Math.abs(x! - points[index]![0]!), Math.abs(y! - points[index]![1]!))).toBeLessThan(0.01);
    expect(attributes).toMatchObject({ label: 'uses', taillabel: '1', headlabel: 'n' });
    for (const part of ['_draw_', '_hdraw_', '_ldraw_', '_tldraw_', '_hldraw_'])
      expect(attributes[part], part).toMatch(/\S/);
  });
});

describe('the backend', () => {
  const SOURCE = '@startuml\n!pragma layout elk\nrectangle A\nrectangle B\nA --> B\n@enduml';

  it('is loaded by `renderXdot`, which gives what `renderXdotSync` gives with it', async () => {
    const result = await renderXdot(SOURCE);
    expect(result).toEqual(renderXdotSync(SOURCE, { elk: OPTIONS.elk }));
    expect(result).toMatchObject({ kind: 'graph', nodes: 2, edges: 1 });
  });

  it('has to be passed to `renderXdotSync`, which says so', () => {
    expect(renderXdotSync(SOURCE)).toEqual({
      kind: 'error',
      reason: 'internal',
      message: expect.stringContaining('options.elk') as string,
    });
  });
});
