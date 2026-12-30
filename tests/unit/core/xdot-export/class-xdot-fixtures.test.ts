/**
 * The xdot export on the class and object fixtures of the repository (#428): for each one that is drawn, the page of
 * the xdot shows what our SVG of the same source shows, mark by mark, and has an element for every entity group and
 * an edge for every link group of that SVG. The reference is our own SVG, so the comparison needs no oracle from the
 * jar.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import type { XdotElement } from '../../../../src/core/xdot-export/xdot-picture.js';
import { renderSync, renderXdotSync, type RenderOptions, type XdotResult } from '../../../../src/index.js';
import { CI_RENDER_BUDGET_MS } from '../../../helpers/ci-test-budgets.js';
import { capturePage, pageDifferences } from '../../../helpers/description-picture.js';
import { fixtureIncludeStore } from '../../../helpers/fixture-include-store.js';
import { isScaled, unscaled } from '../../../helpers/xdot-fixtures.js';
import { positionedNodes } from '../../../helpers/xdot-graph.js';
import { svgMarks } from '../../../helpers/xdot-marks.js';

// One fixture includes the whole bootstrap sprite library (`class-scale-export/class/sprite.puml`), and a test
// renders its source twice. On the CI runner one render took 3,122ms and the two tests with two took 6,579ms and
// 6,376ms, past vitest's 5,000ms (run 52756713392, 2026-12-30); a warm render is ~600ms on a dev box. Derivation of
// the budget in tests/helpers/ci-test-budgets.ts.
vi.setConfig({ testTimeout: CI_RENDER_BUDGET_MS });

const FIXTURES = join(process.cwd(), 'tests', 'fixtures');

/** The folders of class and object fixtures; every `.puml` in them is compared, or is of a kind that is not drawn. */
const FOLDERS = [
  'class',
  'class-205',
  'class-2668',
  'class-2846',
  'class-arrow-grammar',
  'class-assoc-entities',
  'class-cluster-core',
  'class-comment-bytes',
  'class-entity-attributes',
  'class-entity-images',
  'class-extends-entity',
  'class-hide-prototype-key',
  'class-multiline-element-refusal',
  'class-oneline-body',
  'class-scale-export/class',
  'class-scale-export/elk',
  'class-scale-export/pages',
  'class-style',
  'class-svek',
  'class-svek-driver',
  'class-usymbol-title-style',
  'duplicate-map-object',
  'object-colour-refusal',
] as const;

const ALL = FOLDERS.flatMap((folder) =>
  readdirSync(join(FIXTURES, folder))
    .filter((file) => file.endsWith('.puml'))
    .map((file) => `${folder}/${file}`),
);

const OPTIONS: RenderOptions = { includeStore: fixtureIncludeStore(), filename: 'in.puml' };
const sourceOf = (name: string): string => readFileSync(join(FIXTURES, name), 'utf8');

/**
 * How a fixture comes out of the export. `empty` is a graph of a source that hides or removes all it declares;
 * `elk` a class diagram under `!pragma layout elk`, which has no xdot (ADR-004, "Not decided here").
 */
type Outcome = 'graph' | 'empty' | 'elk' | 'other' | 'refused';

const CLASS_PAGE = 'data-diagram-type="CLASS"';

function outcomeOf(name: string, result: XdotResult): Outcome {
  if (result.kind === 'unsupported') return result.diagramType === 'class' ? 'elk' : 'other';
  // The parser refuses the source, or a command throws as the jar's does (`bad-name.puml`): the SVG is an error page.
  if (result.kind === 'error') return 'refused';
  // A source of these folders that another engine takes, with an xdot of its own.
  if (!renderSync(sourceOf(name), OPTIONS).includes(CLASS_PAGE)) return 'other';
  return result.nodes === 0 ? 'empty' : 'graph';
}

const RESULTS = new Map(ALL.map((name) => [name, renderXdotSync(sourceOf(name), OPTIONS)]));
const OUTCOMES = new Map([...RESULTS].map(([name, result]) => [name, outcomeOf(name, result)]));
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

describe('class and object fixtures drawn as xdot', () => {
  it('draws 589 of the 723 fixtures; the others have no element, are laid out by ELK, are for another engine, or are refused', () => {
    const counts = (['graph', 'empty', 'elk', 'other', 'refused'] as const).map((outcome) => namesOf(outcome).length);
    expect([ALL.length, ...counts]).toEqual([723, 589, 1, 39, 29, 65]);
  });

  it.each(namesOf('empty'))('%s has no element, and its page shows what the SVG shows', (name) => {
    const source = sourceOf(name);
    expect(RESULTS.get(name)).toMatchObject({ kind: 'graph', nodes: 0, edges: 0 });
    // A page with only a title is drawn; one with nothing has no mark to compare.
    if (svgMarks(renderSync(unscaled(source), OPTIONS)).length > 0)
      expect(pageDifferences(source, OPTIONS, unscaled(source))).toEqual([]);
  });

  it.each(namesOf('refused'))('%s is the fault of the source at a line, and its SVG is an error page', (name) => {
    expect(renderSync(sourceOf(name), OPTIONS)).not.toContain(CLASS_PAGE);
    expect(RESULTS.get(name)).toMatchObject({ kind: 'error', reason: 'source', line: expect.any(Number) as number });
  });

  it.each(namesOf('elk'))('%s is laid out by ELK', (name) => {
    expect(sourceOf(name)).toMatch(/^\s*!pragma\s+layout\s+elk/m);
  });

  it.each(namesOf('graph'))('%s: the page shows what the SVG shows', (name) => {
    const source = sourceOf(name);
    expect(pageDifferences(source, OPTIONS, unscaled(source))).toEqual([]);
  });

  it.each(namesOf('graph'))('%s: every entity and every link of the SVG is in the graph', (name) => {
    const source = sourceOf(name);
    const svg = renderSync(unscaled(source), OPTIONS);
    const { picture } = capturePage(source, OPTIONS);
    const elements = new Set(uidsOf(picture.elements));
    const entities = groupIds(svg, 'entity', 'cluster');
    expect(entities.filter((id) => !elements.has(id))).toEqual([]);

    const links = groupIds(svg, 'link');
    // A note draws the line to its class itself. Where the class is hidden, the line has no end to be an edge of.
    const ended = ({ tail, head }: { tail: string; head: string }): boolean => elements.has(tail) && elements.has(head);
    const drawnByNote = picture.links.filter(({ connector }) => connector !== undefined && ended(connector)).length;
    const result = RESULTS.get(name) as Extract<XdotResult, { kind: 'graph' }>;
    // An association that its class cut in two is two link groups, and one edge.
    const halves = picture.links.reduce((count, { also }) => count + (also?.length ?? 0), 0);
    expect(result.edges).toBe(links.length + drawnByNote - halves);
  });

  it.each(namesOf('graph'))('%s: every node has a position, so a viewer needs no layout', (name) => {
    const result = RESULTS.get(name) as Extract<XdotResult, { kind: 'graph' }>;
    const { nodes, positioned } = positionedNodes(result.xdot);
    expect(nodes).toBeGreaterThanOrEqual(result.nodes);
    expect(positioned).toBe(nodes);
  });

  it.each(namesOf('graph').filter((name) => isScaled(sourceOf(name))))(
    '%s: the scale, the dpi and an id prefix change nothing in the graph',
    (name) => {
      expect(renderXdotSync(unscaled(sourceOf(name)), OPTIONS)).toEqual(RESULTS.get(name));
    },
  );
});
