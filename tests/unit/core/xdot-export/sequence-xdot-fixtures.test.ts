/**
 * The xdot export on the sequence fixtures of the repository (#444): for each one that is drawn, the page of the xdot
 * shows what our SVG of the same source shows, mark by mark, and has an element for every participant and an edge
 * for every message of that SVG. The reference is our own SVG, so the comparison needs no oracle from the jar.
 */
import { describe, expect, it, vi } from 'vitest';
import {
  renderPagesSync,
  renderSync,
  renderXdotPagesSync,
  renderXdotSync,
  type XdotResult,
} from '../../../../src/index.js';
import { CI_RENDER_BUDGET_MS } from '../../../helpers/ci-test-budgets.js';
import { capturePage, pageDifferences } from '../../../helpers/description-picture.js';
import {
  elementUids,
  fixtureNames,
  fixtureOptions,
  fixtureSource,
  groupIds,
  isScaled,
  needsElk,
  unscaled,
} from '../../../helpers/xdot-fixtures.js';
import { positionedNodes } from '../../../helpers/xdot-graph.js';

// A test renders its source up to three times, and the gate is one file of several hundred tests: the budget of a
// render on the CI runner, as the class gate has it (tests/helpers/ci-test-budgets.ts).
vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });

/** The folders that hold sequence sources; a source in them that another engine takes is not compared here. */
const FOLDERS = [
  'sequence',
  'isw-T2-seq',
  'isw-T2b-seq',
  'teoz-self-note-stack',
  'teoz-over-several-push',
  'teoz-3022',
  'actor-line-routing',
  // Page parts around a sequence diagram: backgrounds, legends and mainframes.
  'document-background',
  'lgm-T1a',
];
/** The style fixtures name their engine: of this folder of 1,220 sources, the sequence ones. */
const STYLE_FIXTURES = fixtureNames(['diagram-style-scope']).filter((name) => name.includes('/sequence__'));
const ALL = [...fixtureNames(FOLDERS), ...STYLE_FIXTURES];
const OPTIONS = fixtureOptions();

/**
 * How a fixture comes out of the export. `other` is a source that another engine takes; `refused` one the parser
 * refuses, or one the engine fails on as the jar does (`sequence__scope-media-dark-only.puml`): its SVG is the
 * error page.
 */
type Outcome = 'graph' | 'other' | 'refused';

const SEQUENCE_PAGE = 'data-diagram-type="SEQUENCE"';
const ERROR_PAGE = '[From string (line ';

type Graph = Extract<XdotResult, { kind: 'graph' }>;

const RESULTS = new Map(ALL.map((name) => [name, renderXdotSync(fixtureSource(name), OPTIONS)]));

function outcomeOf(name: string, result: XdotResult): Outcome {
  // The sequence engine has no ELK layout: such a source is another engine's.
  if (result.kind === 'unsupported' || needsElk(result)) return 'other';
  if (result.kind === 'error') return 'refused';
  return renderSync(fixtureSource(name), OPTIONS).includes(SEQUENCE_PAGE) ? 'graph' : 'other';
}

const OUTCOMES = new Map([...RESULTS].map(([name, result]) => [name, outcomeOf(name, result)]));
const namesOf = (outcome: Outcome): string[] => ALL.filter((name) => OUTCOMES.get(name) === outcome);

/** The uid of each participant that the SVG draws a head, a lifeline or a foot of. */
function participantsOf(svg: string): string[] {
  const parts = groupIds(svg, 'participant participant-head', 'participant-lifeline', 'participant participant-tail');
  return [...new Set(parts.map((id) => id.replace(/-(?:head|lifeline|tail)$/, '')))];
}

describe('sequence fixtures drawn as xdot', () => {
  it('draws 214 of the 333 fixtures; the others are taken by another engine or are not drawn', () => {
    const counts = (['graph', 'other', 'refused'] as const).map((outcome) => namesOf(outcome).length);
    expect([ALL.length, ...counts]).toEqual([333, 214, 110, 9]);
  });

  it.each(namesOf('refused'))('%s is not drawn, and its SVG is the error page', (name) => {
    expect(renderSync(fixtureSource(name), OPTIONS)).toContain(ERROR_PAGE);
  });

  it.each(namesOf('graph'))('%s: the page shows what the SVG shows', (name) => {
    const source = fixtureSource(name);
    expect(pageDifferences(source, OPTIONS, unscaled(source))).toEqual([]);
  });

  it.each(namesOf('graph'))('%s: every participant and every message of the SVG is in the graph', (name) => {
    const source = fixtureSource(name);
    const svg = renderSync(unscaled(source), OPTIONS);
    const { picture } = capturePage(source, OPTIONS);
    const elements = new Set(elementUids(picture.elements));
    expect(participantsOf(svg).filter((uid) => !elements.has(uid))).toEqual([]);

    const messages = groupIds(svg, 'message');
    const links = new Set(picture.links.map((link) => link.uid));
    expect(messages.filter((uid) => !links.has(uid))).toEqual([]);
    expect((RESULTS.get(name) as Graph).edges).toBe(messages.length);
  });

  it.each(namesOf('graph'))('%s: every node has a position, so a viewer needs no layout', (name) => {
    const result = RESULTS.get(name) as Graph;
    const { nodes, positioned } = positionedNodes(result.xdot);
    expect(nodes).toBeGreaterThanOrEqual(result.nodes);
    expect(positioned).toBe(nodes);
  });

  it.each(namesOf('graph'))('%s: there is a graph for each page of the SVG', (name) => {
    const source = fixtureSource(name);
    const pages = renderXdotPagesSync(source, OPTIONS);
    expect(pages.map((page) => page.kind)).toEqual(renderPagesSync(source, OPTIONS).map(() => 'graph'));
  });

  it.each(namesOf('graph').filter((name) => isScaled(fixtureSource(name))))(
    '%s: the scale and the dpi change nothing in the graph',
    (name) => {
      expect(renderXdotSync(unscaled(fixtureSource(name)), OPTIONS)).toEqual(RESULTS.get(name));
    },
  );
});
