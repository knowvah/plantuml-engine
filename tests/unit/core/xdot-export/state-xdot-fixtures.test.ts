/**
 * The xdot export on the state fixtures of the repository (#429): for each one that is drawn, the page of the xdot
 * shows what our SVG of the same source shows, mark by mark, and has an element for every state group and an edge
 * for every link group of that SVG. The reference is our own SVG, so the comparison needs no oracle from the jar.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { XdotElement } from '../../../../src/core/xdot-export/xdot-picture.js';
import { renderSync, renderXdotSync, type RenderOptions, type XdotResult } from '../../../../src/index.js';
import { capturePage, pageDifferences } from '../../../helpers/description-picture.js';
import { fixtureIncludeStore } from '../../../helpers/fixture-include-store.js';
import { positionedNodes } from '../../../helpers/xdot-graph.js';
import { svgMarks } from '../../../helpers/xdot-marks.js';

const FIXTURES = join(process.cwd(), 'tests', 'fixtures');

/** The folders of state fixtures; every `.puml` in them is compared, or is one of the two kinds that are not drawn. */
const FOLDERS = [
  'border-point-anchor',
  'command-layer-state',
  'state',
  'state-core-draw',
  'state-junction-2905',
  'state-node-label',
  'state-note-embed',
  'state-style',
] as const;

const ALL = FOLDERS.flatMap((folder) =>
  readdirSync(join(FIXTURES, folder))
    .filter((file) => file.endsWith('.puml'))
    .map((file) => `${folder}/${file}`),
);

const OPTIONS: RenderOptions = { includeStore: fixtureIncludeStore(), filename: 'in.puml' };
const sourceOf = (name: string): string => readFileSync(join(FIXTURES, name), 'utf8');

/** `scale` enlarges the SVG and changes nothing in the xdot, so the SVG is asked of the source without it. */
const SCALE_LINE = /^[ \t]*scale\b.*$/gm;
const unscaled = (source: string): string => source.replace(SCALE_LINE, "' no scale");

/** How a fixture comes out of the export. `empty` is a graph of a source that hides or removes all it declares. */
type Outcome = 'graph' | 'empty' | 'other' | 'refused';

/** What the SVG of a fixture that is not drawn must hold, so that the reason is seen and not assumed. */
const IN_SVG: Readonly<Record<'other' | 'refused', string>> = {
  // A source of these folders that another engine takes, one with no xdot yet: activity. The class engine takes
  // twelve more, and draws them (#428).
  other: 'data-diagram-type="',
  // A source that the parser refuses: the SVG is the error page.
  refused: '[From string (line ',
};

const OTHER_ENGINES: ReadonlySet<string> = new Set(['activity-legacy']);

function outcomeOf(result: XdotResult): Outcome {
  if (result.kind === 'graph') return result.nodes === 0 ? 'empty' : 'graph';
  if (result.kind === 'unsupported' && OTHER_ENGINES.has(result.diagramType)) return 'other';
  if (result.kind === 'error' && result.reason === 'source') return 'refused';
  throw new Error(`a fixture the export fails on: ${JSON.stringify(result)}`);
}

const RESULTS = new Map(ALL.map((name) => [name, renderXdotSync(sourceOf(name), OPTIONS)]));
const OUTCOMES = new Map([...RESULTS].map(([name, result]) => [name, outcomeOf(result)]));
const namesOf = (outcome: Outcome): string[] => ALL.filter((name) => OUTCOMES.get(name) === outcome);

function uidsOf(elements: readonly XdotElement[]): string[] {
  return elements.flatMap((element) => [element.uid, ...uidsOf(element.children)]);
}

/** The `id` of each group of the SVG with one of these classes. */
function groupIds(svg: string, ...classes: string[]): string[] {
  return classes.flatMap((name) =>
    [...svg.matchAll(new RegExp(`<g class="${name}"[^>]* id="([^"]+)"`, 'g'))].map((match) => match[1]!),
  );
}

describe('state fixtures drawn as xdot', () => {
  it('draws 297 of the 344 fixtures; the others draw nothing, are for another engine, or are refused by the parser', () => {
    const counts = (['graph', 'empty', 'other', 'refused'] as const).map((outcome) => namesOf(outcome).length);
    expect([ALL.length, ...counts]).toEqual([344, 297, 11, 1, 35]);
  });

  it.each(namesOf('empty'))('%s draws nothing in either output', (name) => {
    expect(svgMarks(renderSync(sourceOf(name), OPTIONS))).toEqual([]);
    expect(RESULTS.get(name)).toMatchObject({ kind: 'graph', nodes: 0, edges: 0 });
  });

  it.each([...namesOf('other'), ...namesOf('refused')])('%s is not drawn, and its SVG says why', (name) => {
    expect(renderSync(sourceOf(name), OPTIONS)).toContain(IN_SVG[OUTCOMES.get(name) as 'other' | 'refused']);
  });

  it.each(namesOf('graph'))('%s: the page shows what the SVG shows', (name) => {
    const source = sourceOf(name);
    expect(pageDifferences(source, OPTIONS, unscaled(source))).toEqual([]);
  });

  it.each(namesOf('graph'))('%s: every state and every link of the SVG is in the graph', (name) => {
    const source = sourceOf(name);
    const svg = renderSync(source, OPTIONS);
    const { picture } = capturePage(source, OPTIONS);
    const elements = new Set(uidsOf(picture.elements));
    const states = groupIds(svg, 'entity', 'cluster', 'start_entity', 'end_entity');
    expect(states.filter((id) => !elements.has(id))).toEqual([]);

    const links = groupIds(svg, 'link');
    const drawnByNote = picture.links.filter((link) => link.connector !== undefined).length;
    const result = RESULTS.get(name) as Extract<XdotResult, { kind: 'graph' }>;
    expect(result.edges).toBe(links.length + drawnByNote);
  });

  it('counts a node without a position, as a viewer does before it asks for a layout', () => {
    expect(positionedNodes('digraph { a [pos="1,2"]; b; c [pos="none"]; }')).toEqual({ nodes: 3, positioned: 1 });
  });

  it.each(namesOf('graph'))('%s: every node has a position, so a viewer needs no layout', (name) => {
    const result = RESULTS.get(name) as Extract<XdotResult, { kind: 'graph' }>;
    const { nodes, positioned } = positionedNodes(result.xdot);
    expect(nodes).toBeGreaterThanOrEqual(result.nodes);
    expect(positioned).toBe(nodes);
  });

  it.each(namesOf('graph').filter((name) => SCALE_LINE.test(sourceOf(name))))(
    '%s: `scale` changes nothing in the graph',
    (name) => {
      expect(renderXdotSync(unscaled(sourceOf(name)), OPTIONS)).toEqual(RESULTS.get(name));
    },
  );
});
