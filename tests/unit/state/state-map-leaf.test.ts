/**
 * The `map` leaf of a state diagram, drawn by core `EntityImageMap` (clst T10). Every expected number and markup run is
 * the jar's, from the `clst-map*` oracles in `tests/fixtures/command-layer-state`.
 */
import { describe, expect, it } from 'vitest';

import { ParserPass } from '../../../src/core/command/ParserPass.js';
import { createSpriteRegistry } from '../../../src/core/sprite-commands.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { CommandCreateMap } from '../../../src/core/objectdiagram/command/CommandCreateMap.js';
import { defaultTheme } from '../../../src/core/theme.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { CommandCreatePackageState } from '../../../src/diagrams/state/command/CommandCreatePackageState.js';
import { CommandEndState } from '../../../src/diagrams/state/command/CommandEndState.js';
import { CommandLinkState } from '../../../src/diagrams/state/command/CommandLinkState.js';
import { layoutState } from '../../../src/diagrams/state/layout.js';
import { renderState } from '../../../src/diagrams/state/renderer.js';
import { stateAstFromDiagram } from '../../../src/diagrams/state/state-ast-from-diagram.js';
import type { StateGeometry, StateNodeGeo } from '../../../src/diagrams/state/state-geo-types.js';
import type { StateDiagram } from '../../../src/diagrams/state/StateDiagram.js';
import { diagramWith, OK, runBlock, runLine } from '../../helpers/state-commands.js';

const ROWS = ['a => b', 'c => d', '}'];
const measurer = new DeterministicMeasurer();

function withMap(diagram: StateDiagram, opener = 'map M {', rows: readonly string[] = ROWS): StateDiagram {
  expect(runBlock(new CommandCreateMap(), diagram, [opener, ...rows])).toBe(OK);
  return diagram;
}

function link(diagram: StateDiagram, line: string): void {
  diagram.startingPass(ParserPass.TWO);
  expect(runLine(new CommandLinkState(), diagram, line, ParserPass.TWO)).toBe(OK);
}

function laidOut(diagram: StateDiagram): StateGeometry {
  const base: StateDiagramAST = {
    states: [],
    transitions: [],
    notes: [],
    sprites: createSpriteRegistry(),
    diagram,
  };
  return layoutState(stateAstFromDiagram(diagram, base, diagram.records), defaultTheme, measurer);
}

function nodeOf(nodes: readonly StateNodeGeo[], id: string): StateNodeGeo {
  for (const node of nodes) {
    if (node.id === id) return node;
    if (node.children.length > 0) return nodeOf(node.children, id);
  }
  throw new Error(`no node ${id}`);
}

/** `[x, y, width, height]`, rounded as the SVG writes them. */
function boxOf(node: StateNodeGeo): number[] {
  return [node.x, node.y, node.width, node.height].map((v) => Math.round(v * 1000) / 1000);
}

function drawn(geo: StateGeometry): string {
  return renderState(geo, defaultTheme).body;
}

describe('a map leaf', () => {
  it('is sized by its rows and sits where the jar puts it', () => {
    const geo = laidOut(withMap(diagramWith(['A'])));
    const map = nodeOf(geo.states, 'M');
    expect(map.kind).toBe('map');
    expect(boxOf(map)).toEqual([101.5, 7, 35.575, 54]);
  });

  it('is linked like a state', () => {
    const diagram = withMap(diagramWith(['A']));
    link(diagram, 'A --> M');
    expect(boxOf(nodeOf(laidOut(diagram).states, 'M'))).toEqual([14.5, 121, 35.575, 54]);
  });

  it('is laid out inside a composite', () => {
    const diagram = diagramWith();
    expect(runLine(new CommandCreatePackageState(), diagram, 'state C {')).toBe(OK);
    withMap(diagram);
    expect(runLine(new CommandEndState(), diagram, '}')).toBe(OK);
    const geo = laidOut(diagram);
    const [x, y, width, height] = boxOf(nodeOf(geo.states, 'M'));
    expect([geo.states[0]!.id, geo.states[0]!.children.map((c) => c.id)]).toEqual(['C', ['M']]);
    expect([x, y, width, height]).toEqual([19, 43, 35.575, 54]);
  });

  it('draws the title, each row and its rules', () => {
    const markup = drawn(laidOut(withMap(diagramWith(['A']))));
    expect(markup).toContain(
      '<rect x="101.5" y="7" width="35.575" height="54" fill="#F1F1F1" style="stroke:#181818;stroke-width:0.5;" rx="2.5" ry="2.5"/>',
    );
    expect(markup).toContain('<line x1="119.287" y1="43" x2="119.287" y2="61"');
    expect([...markup.matchAll(/<text[^>]*>([^<]*)<\/text>/gu)].map((m) => m[1])).toEqual([
      'A',
      'M',
      'a',
      'b',
      'c',
      'd',
    ]);
  });

  it('takes its stereotype, fill and border from the declaration', () => {
    const geo = laidOut(withMap(diagramWith(['A']), 'map M <<s>> #pink ##[dashed]red {'));
    expect(boxOf(nodeOf(geo.states, 'M'))).toEqual([101.5, 7.167, 35.575, 66]);
    const markup = drawn(geo);
    expect(markup).toContain('fill="#FFC0CB" style="stroke:#F00;stroke-width:0.5;"');
    expect(markup).toContain('>«s»</text>');
  });

  it('draws an empty value as one space, which the SVG writes as a no-break space', () => {
    const geo = laidOut(withMap(diagramWith(), 'map M {', ['k => ', '}']));
    const cells = [...drawn(geo).matchAll(/<text[^>]*>([^<]*)<\/text>/gu)].map((m) => m[1]);
    expect(cells).toEqual(['M', 'k', '\u00a0']);
  });
});
