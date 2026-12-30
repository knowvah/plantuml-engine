/**
 * The xdot export on the legacy activity fixtures of the repository (#443): for each one that is drawn, the page of
 * the xdot shows what our SVG of the same source shows, mark by mark, and has an element for every entity group and
 * an edge for every link group of that SVG. The reference is our own SVG, so the comparison needs no oracle from the
 * jar.
 */
import { describe, expect, it } from 'vitest';
import { renderSync, renderXdotSync, type XdotResult } from '../../../../src/index.js';
import { capturePage, pageDifferences } from '../../../helpers/description-picture.js';
import {
  elementUids,
  fixtureNames,
  fixtureOptions,
  fixtureSource,
  groupIds,
  isScaled,
  unscaled,
} from '../../../helpers/xdot-fixtures.js';
import { positionedNodes } from '../../../helpers/xdot-graph.js';

const ALL = fixtureNames(['activity-legacy']);
const OPTIONS = fixtureOptions();

/**
 * How a fixture comes out of the export. `elk` is a diagram under `!pragma layout elk`, which has no xdot (ADR-004,
 * "Not decided here"); `refused` a source the parser refuses, whose SVG is the error page.
 */
type Outcome = 'graph' | 'elk' | 'refused';

const ERROR_PAGE = '[From string (line ';

function outcomeOf(result: XdotResult): Outcome {
  if (result.kind === 'graph' && result.nodes > 0) return 'graph';
  if (result.kind === 'unsupported' && result.diagramType === 'activity-legacy') return 'elk';
  if (result.kind === 'error' && result.reason === 'source') return 'refused';
  throw new Error(`a fixture the export fails on: ${JSON.stringify(result)}`);
}

const RESULTS = new Map(ALL.map((name) => [name, renderXdotSync(fixtureSource(name), OPTIONS)]));
const OUTCOMES = new Map([...RESULTS].map(([name, result]) => [name, outcomeOf(result)]));
const namesOf = (outcome: Outcome): string[] => ALL.filter((name) => OUTCOMES.get(name) === outcome);

describe('legacy activity fixtures drawn as xdot', () => {
  it('draws 103 of the 139 fixtures; the others are laid out by ELK or are refused by the parser', () => {
    const counts = (['graph', 'elk', 'refused'] as const).map((outcome) => namesOf(outcome).length);
    expect([ALL.length, ...counts]).toEqual([139, 103, 28, 8]);
  });

  it.each(namesOf('elk'))('%s is laid out by ELK', (name) => {
    expect(fixtureSource(name)).toMatch(/^\s*!pragma\s+layout\s+elk/m);
  });

  it.each(namesOf('refused'))('%s is not drawn, and its SVG is the error page', (name) => {
    expect(renderSync(fixtureSource(name), OPTIONS)).toContain(ERROR_PAGE);
  });

  it.each(namesOf('graph'))('%s: the page shows what the SVG shows', (name) => {
    const source = fixtureSource(name);
    expect(pageDifferences(source, OPTIONS, unscaled(source))).toEqual([]);
  });

  it.each(namesOf('graph'))('%s: every entity and every link of the SVG is in the graph', (name) => {
    const source = fixtureSource(name);
    const svg = renderSync(unscaled(source), OPTIONS);
    const { picture } = capturePage(source, OPTIONS);
    const elements = new Set(elementUids(picture.elements));
    const entities = groupIds(svg, 'entity', 'cluster', 'start_entity', 'end_entity');
    expect(entities.filter((id) => !elements.has(id))).toEqual([]);

    const links = groupIds(svg, 'link');
    // A note draws the line to its activity itself.
    const drawnByNote = picture.links.filter((link) => link.connector !== undefined).length;
    const result = RESULTS.get(name) as Extract<XdotResult, { kind: 'graph' }>;
    expect(result.edges).toBe(links.length + drawnByNote);
  });

  it.each(namesOf('graph'))('%s: every node has a position, so a viewer needs no layout', (name) => {
    const result = RESULTS.get(name) as Extract<XdotResult, { kind: 'graph' }>;
    const { nodes, positioned } = positionedNodes(result.xdot);
    expect(nodes).toBeGreaterThanOrEqual(result.nodes);
    expect(positioned).toBe(nodes);
  });

  it.each(namesOf('graph').filter((name) => isScaled(fixtureSource(name))))(
    '%s: the scale and the dpi change nothing in the graph',
    (name) => {
      expect(renderXdotSync(unscaled(fixtureSource(name)), OPTIONS)).toEqual(RESULTS.get(name));
    },
  );
});
