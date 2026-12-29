/**
 * snl T2 (#235): `-[nonode]->` parses in state (`CommandLinkState.java:65-67` reads `CommandLinkElement.LINE_STYLE`,
 * which lists `nonode`, `CommandLinkElement.java:82-86`) and is never a colour (`WithLinkType.java:157-161`).
 */
import { describe, expect, it } from 'vitest';

import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { StateDiagramAST } from '../../../src/diagrams/state/ast.js';
import { statePlugin } from '../../../src/diagrams/state/index.js';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import { parseAst } from '../../helpers/parse-ast.js';
import { transitionView } from '../../helpers/state-view.js';

function parse(lines: readonly string[]): StateDiagramAST {
  const block: UmlSource = { lines: [...lines], type: 'state' };
  return parseAst(statePlugin, block);
}

describe('snl T2: nonode in state', () => {
  it('A -[nonode]-> B : go parses to one plain transition keeping its style', () => {
    const ast = parse(['A -[nonode]-> B : go']);
    expect(ast.transitions).toHaveLength(1);
    const { link, ...written } = ast.transitions[0]!;
    expect(written).toEqual({ from: 'A', to: 'B' });
    expect(transitionView(ast.transitions[0])).toMatchObject({ length: 2, label: 'go', lineStyle: 'NORMAL(null)' });
    expect(link!.useNodeStyle()).toBe(false);
  });

  it('the reverse arrow takes nonode too', () => {
    expect(parse(['B <-[nonode]- A']).transitions[0]).toMatchObject({ from: 'A', to: 'B' });
  });

  it('nonode,dashed is dashed with no specific colour', () => {
    // The core link the parse built (`CommandLinkStateCommon.java:208` applies the bracket style).
    const linkOf = (line: string) => parse([line]).transitions[0]!.link!;
    const link = linkOf('A -[nonode,dashed]-> B');
    expect(link.getSpecificColor()).toBeUndefined();
    expect(link.useNodeStyle()).toBe(false);
    expect(link.getType().getStyle().toString()).toBe(linkOf('A -[dashed]-> B').getType().getStyle().toString());
  });
});

describe('snl T2: nonode in description', () => {
  it('component A / A -[nonode]-> B : go parses to one plain link, no colour', () => {
    const ast = parseDescription({ lines: ['component A', 'A -[nonode]-> B : go'] } as never);
    expect('refused' in ast).toBe(false);
    const links = (ast as { links: { from: string; to: string; colorOverride?: string; rawStyle?: string }[] }).links;
    expect(links.map((l) => [l.from, l.to, l.colorOverride])).toEqual([['A', 'B', undefined]]);
  });
});
