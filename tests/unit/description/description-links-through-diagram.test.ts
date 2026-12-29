/**
 * cmde T5: description links are core `Link`s added through `CucaDiagram#addLink`, with `getDummy`'s endpoints.
 * Every expected uid tick is derived by hand from upstream's creation order.
 */
import { describe, expect, it } from 'vitest';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import { ACTOR_STICKMAN, INTERFACE, USECASE } from '../../../src/core/decoration/symbol/USymbols.js';
import type { DescriptionDiagramAST, DescriptiveNode } from '../../../src/diagrams/description/ast.js';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import { descriptionAst } from './parse-description-ast.js';
import { linkView, nodeView } from '../../helpers/description-view.js';

function parse(lines: readonly string[]): DescriptionDiagramAST {
  return descriptionAst(parseDescription({ lines, type: 'description' }));
}

function node(ast: DescriptionDiagramAST, id: string): DescriptiveNode {
  const found = ast.nodes.find((n) => n.id === id);
  if (found === undefined) throw new Error(`no node ${id}`);
  return found;
}

describe('links through the diagram', () => {
  it('drops a single duplicate in core addLink; the dropped link still burns its tick', () => {
    // A 1, B 2, lnk3 kept, lnk4 constructed and dropped (CucaDiagram.java:896-901), C 5.
    const ast = parse(['A -[single]-> B', 'A -[single]-> B', '[C]']);
    expect(ast.links.map((l) => linkView(l).creationIndex)).toEqual([3]);
    expect(nodeView(node(ast, 'C')).creationIndex).toBe(5);
    const diagram = node(ast, 'A').entity!.getDiagram();
    expect(diagram.getLinks()).toEqual([ast.links[0]!.link]);
  });

  it("creates undeclared ends with getDummy's type and symbol", () => {
    const ast = parse(['(Use) --> :Actor:']);
    const use = node(ast, 'Use').entity!;
    const actor = node(ast, 'Actor').entity!;
    expect([use.getLeafType(), use.getUSymbol()]).toEqual([LeafType.USECASE, USECASE]);
    expect([actor.getLeafType(), actor.getUSymbol()]).toEqual([LeafType.DESCRIPTION, ACTOR_STICKMAN]);
  });

  it('mutes still-unknown ends to INTERFACE, or to the actor symbol in a use-case diagram', () => {
    const plain = parse(['x --> y']);
    expect([node(plain, 'x').entity!.getUSymbol(), node(plain, 'y').entity!.getUSymbol()]).toEqual([
      INTERFACE,
      INTERFACE,
    ]);
    expect([node(plain, 'x').symbol, node(plain, 'y').symbol]).toEqual(['interface', 'interface']);
    const usecase = parse(['x --> y', '(u)']);
    expect([node(usecase, 'x').entity!.getUSymbol(), node(usecase, 'y').entity!.getUSymbol()]).toEqual([
      ACTOR_STICKMAN,
      ACTOR_STICKMAN,
    ]);
  });

  it('links two groups by name (CommandLinkElement.java:334-336)', () => {
    const ast = parse(['package P {', '}', 'package Q {', '}', 'P --> Q']);
    const link = ast.links[0]!.link!;
    expect([link.getEntity1(), link.getEntity2()]).toEqual([node(ast, 'P').entity, node(ast, 'Q').entity]);
    expect(linkView(ast.links[0]!).creationIndex).toBe(3);
  });

  it('inverts a left link: two ticks, the kept one drawn from the second end', () => {
    // a 1, b 2, lnk3 constructed, getInv() lnk4 (Link.java getInv).
    const ast = parse(['a <-left- b']);
    const record = ast.links[0]!;
    expect([record.from, record.to, linkView(record).creationIndex, linkView(record).inverted]).toEqual([
      'b',
      'a',
      4,
      true,
    ]);
    expect(record.link!.isInverted()).toBe(true);
    expect(record.link!.getEntity1()).toBe(node(ast, 'b').entity);
  });

  it("adds a map row's link from the map entity", () => {
    const ast = parse(['[T]', 'map M {', 'k *-> T', '}']);
    const link = ast.links[0]!.link!;
    expect([link.getEntity1(), link.getEntity2()]).toEqual([node(ast, 'M').entity, node(ast, 'T').entity]);
    expect(linkView(ast.links[0]!).creationIndex).toBe(3);
  });
});
