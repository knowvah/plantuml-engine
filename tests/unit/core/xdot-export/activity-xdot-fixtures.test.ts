/**
 * The xdot export on the activity fixtures of the repository (#446): for each one that is drawn, the page of the
 * xdot shows what our SVG of the same source shows, mark by mark, every element of the picture is a node or a
 * cluster of the graph, and every arrow the export names is an edge. The reference is our own SVG, so the
 * comparison needs no oracle from the jar. That SVG has no groups to count, as the jar's has none.
 */
import { describe, expect, it, vi } from 'vitest';
import { renderSync, renderXdotSync, type XdotResult } from '../../../../src/index.js';
import type { XdotElement, XdotLink } from '../../../../src/core/xdot-export/xdot-picture.js';
import { CI_RENDER_BUDGET_MS } from '../../../helpers/ci-test-budgets.js';
import { capturePage, pageDifferences } from '../../../helpers/description-picture.js';
import {
  fixtureNames,
  fixtureNamesDeep,
  fixtureOptions,
  fixtureSource,
  isScaled,
  unscaled,
} from '../../../helpers/xdot-fixtures.js';
import { positionedNodes } from '../../../helpers/xdot-graph.js';

// A test renders its source up to three times, and the gate is one file of several hundred tests: the budget of a
// render on the CI runner, as the class gate has it (tests/helpers/ci-test-budgets.ts).
vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });

/** The style fixtures name their engine: of this folder of 1,220 sources, the activity ones. */
const STYLE_FIXTURES = fixtureNames(['diagram-style-scope']).filter((name) => name.includes('/activity__'));
const ALL = [
  ...fixtureNamesDeep('activity'),
  ...fixtureNames(['activity-branch-colour', 'activity-swimlane-keyword']),
  ...STYLE_FIXTURES,
];
const OPTIONS = fixtureOptions();

/**
 * How a fixture comes out of the export. `empty` is a diagram with nothing in it (a lone `swimlane` line): a graph
 * without a node, where the SVG has no mark to compare. `refused` is a source the parser refuses, whose SVG is the
 * error page.
 */
type Outcome = 'graph' | 'empty' | 'refused';

const ERROR_PAGE = '[From string (line ';

type Graph = Extract<XdotResult, { kind: 'graph' }>;

function outcomeOf(result: XdotResult): Outcome {
  if (result.kind === 'graph') return result.nodes > 0 ? 'graph' : 'empty';
  if (result.kind === 'error' && result.reason === 'source') return 'refused';
  throw new Error(`a fixture the export fails on: ${JSON.stringify(result)}`);
}

const RESULTS = new Map(ALL.map((name) => [name, renderXdotSync(fixtureSource(name), OPTIONS)]));
const OUTCOMES = new Map([...RESULTS].map(([name, result]) => [name, outcomeOf(result)]));
const namesOf = (outcome: Outcome): string[] => ALL.filter((name) => OUTCOMES.get(name) === outcome);

/** The elements that are written as nodes: those with nothing inside them. */
function leavesOf(elements: readonly XdotElement[]): XdotElement[] {
  return elements.flatMap((element) => (element.children.length === 0 ? [element] : leavesOf(element.children)));
}

/** Every element of a picture, at any depth, by its uid. */
function elementsByUid(elements: readonly XdotElement[]): Map<string, XdotElement> {
  return new Map(elements.flatMap((element) => [[element.uid, element], ...elementsByUid(element.children)]));
}

/** How far a point is from the box of an element. */
function distanceTo({ x, y, width, height }: XdotElement, px: number, py: number): number {
  return Math.hypot(Math.max(x - px, 0, px - x - width), Math.max(y - py, 0, py - y - height));
}

/** How far the route that a link states starts from its tail and ends from its head; none for one that states none. */
function routeGaps({ route, ends, connector }: XdotLink, elements: ReadonlyMap<string, XdotElement>): number[] {
  const points = route ?? connector?.points;
  const between = ends ?? connector;
  if (points === undefined || between === undefined) return [];
  return [
    distanceTo(elements.get(between.tail)!, points[0]!, points[1]!),
    distanceTo(elements.get(between.head)!, points.at(-2)!, points.at(-1)!),
  ];
}

/** Less than a pixel can show, and more than the rounding of a layout. */
const ON_THE_BOX = 0.001;

describe('activity fixtures drawn as xdot', () => {
  it('draws 666 of the 679 fixtures; the others are empty or are refused by the parser', () => {
    const counts = (['graph', 'empty', 'refused'] as const).map((outcome) => namesOf(outcome).length);
    expect([ALL.length, ...counts]).toEqual([679, 666, 2, 11]);
  });

  it.each(namesOf('refused'))('%s is not drawn, and its SVG is the error page', (name) => {
    expect(renderSync(fixtureSource(name), OPTIONS)).toContain(ERROR_PAGE);
  });

  it.each(namesOf('empty'))('%s is a graph with nothing in it', (name) => {
    expect(RESULTS.get(name)).toMatchObject({ kind: 'graph', nodes: 0, edges: 0 });
  });

  it.each(namesOf('graph'))('%s: the page shows what the SVG shows', (name) => {
    const source = fixtureSource(name);
    expect(pageDifferences(source, OPTIONS, unscaled(source))).toEqual([]);
  });

  it.each(namesOf('graph'))('%s: every element is a node and every arrow that is named an edge', (name) => {
    const { picture } = capturePage(fixtureSource(name), OPTIONS);
    const result = RESULTS.get(name) as Graph;
    expect(result.nodes).toBe(leavesOf(picture.elements).length);
    expect(result.edges).toBe(picture.links.length);
  });

  it('starts every stated route on its tail and ends it on its head (#455)', () => {
    const gaps = namesOf('graph').flatMap((name) => {
      const { picture } = capturePage(fixtureSource(name), OPTIONS);
      const elements = elementsByUid(picture.elements);
      return picture.links.map((link) => ({ link: `${name} ${link.uid}`, gaps: routeGaps(link, elements) }));
    });
    expect(gaps.filter((each) => each.gaps.some((gap) => gap > ON_THE_BOX))).toEqual([]);
    // The check has something to check: the arrows that join another, and the links of notes.
    expect(gaps.filter((each) => each.gaps.length > 0).length).toBeGreaterThan(100);
  });

  it.each(namesOf('graph'))('%s: every node has a position, so a viewer needs no layout', (name) => {
    const result = RESULTS.get(name) as Graph;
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
