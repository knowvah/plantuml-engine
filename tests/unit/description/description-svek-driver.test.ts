/**
 * dsd T12-T14: the description layout runs on the core driver. What the authored gate
 * (`tests/oracle/svg-conformance/description-svek-driver.authored.test.ts`) cannot show: a second layout of the parsed
 * diagram, an embedded diagram has its own pass, and a caller's theme still reaches core's lines.
 */
import { describe, expect, it } from 'vitest';

import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme, type Theme } from '../../../src/core/theme.js';
import { layoutDescription } from '../../../src/diagrams/description/layout.js';
import { renderDescription } from '../../../src/diagrams/description/renderer.js';
import { renderSync } from '../../../src/index.js';
import { edgesOf, graphsOfSource } from '../../helpers/description-layout.js';
import { parseDescriptionLines } from '../../helpers/description-parse.js';

const measurer = new DeterministicMeasurer();

function linesOf(body: readonly string[], theme: Partial<Theme> | 'dark'): string[] {
  const svg = renderSync(['@startuml', ...body, '@enduml'].join('\n'), { measurer, theme });
  return [...svg.matchAll(/<(?:path|polygon)[^>]*>/g)].map(([tag]) => tag);
}

describe('description on the core svek driver', () => {
  const drawTwice = (...lines: string[]): [string, string] => {
    const ast = parseDescriptionLines(...lines);
    const draw = () => renderDescription(layoutDescription(ast, defaultTheme, measurer), defaultTheme, measurer);
    return [draw(), draw()];
  };
  const idsOf = (svg: string) => [...svg.matchAll(/ id="(ent\d+)"/g)].map((m) => m[1]);

  it('lays one parsed diagram out twice alike: the phantom groups are built once', () => {
    const [first, second] = drawTwice('set separator .', 'component a.b.c', 'component x', 'x --> a.b.c : go');
    expect(idsOf(first)).toEqual(['ent0004', 'ent0005', 'ent0001', 'ent0002']);
    expect(second).toBe(first);
  });

  // `Entity#muteToType` changes the diagram for good (`GraphvizImageBuilder.java:426`), so a second pass meets the
  // empty
  // package among the root's leaves, in creation order. A layout mutates the diagram: lay each parse out once
  // (`src/index.ts` does).
  it('an empty package the first layout muted is drawn by the second as a leaf, in creation order', () => {
    const commentsOf = (svg: string) => [...svg.matchAll(/<!--([^>]*)-->/g)].map((m) => m[1]);
    const [first, second] = drawTwice('component x', 'package P {', '}', 'x --> P : go');
    expect(commentsOf(first)).toEqual(['entity P', 'entity x', 'link x to P']);
    expect(commentsOf(second)).toEqual(['entity x', 'entity P', 'link x to P']);
    expect(idsOf(first).sort()).toEqual(idsOf(second).sort());
  });

  it('gives an embedded class diagram its own graph, laid out before the component that holds it', () => {
    const graphs = graphsOfSource(
      [
        '@startuml',
        'component Outer [',
        '{{',
        'class I',
        'class O',
        'I --> O',
        '}}',
        ']',
        'component N',
        'Outer --> N',
        '@enduml',
      ].join('\n'),
    );
    // Each diagram numbers its own entities, so both graphs start at ent0001.
    expect(graphs.map((g) => g.nodes.map((n) => n.id))).toEqual(graphs.map(() => ['ent0001', 'ent0002']));
    expect(graphs.map((g) => g.edges.length)).toEqual(graphs.map(() => 1));
    // The component holds the whole embedded drawing: two 48-high classes and the link between them.
    expect(graphs.slice(0, 2).map((g) => g.nodes[0]!.height)).toEqual([48, 208]);
  });

  it('a hidden link keeps its solved line and draws no path', () => {
    const body = ['component A', 'component B', 'A -[hidden]-> B'];
    const geo = layoutDescription(parseDescriptionLines(...body), defaultTheme, measurer);
    expect(edgesOf(geo).map((e) => [e.from, e.to, e.hidden, e.points.length > 1])).toEqual([['A', 'B', true, true]]);
    expect(linesOf(body, {}).filter((tag) => tag.startsWith('<path'))).toEqual([]);
  });
});

describe("a caller's theme on a description line drawn by core", () => {
  const NOTED = ['component A', 'component B', 'A ..> B', 'note on link : n'];

  it("draws the skin's dark note under 'dark', as the jar does for `skinparam mode dark`", () => {
    const note = linesOf(NOTED, 'dark').filter((tag) => tag.includes('fill="#714137"'));
    expect(note.map((tag) => /style="([^"]*)"/.exec(tag)?.[1])).toEqual([
      'stroke:#E7E7E7;stroke-width:0.5;',
      'stroke:#E7E7E7;stroke-width:0.5;',
    ]);
  });

  it('keeps the arrow thickness of a dashed line', () => {
    const thick = { colors: { graph: { arrowThickness: 3 } } } as unknown as Partial<Theme>;
    expect(linesOf(NOTED, thick)[0]).toContain('style="stroke:#181818;stroke-width:3;stroke-dasharray:7,7;"');
  });
});
