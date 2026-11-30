/**
 * cmde T6: the attributes a description command parses reach the entity, in the Java's order
 * (`CommandCreateElementFull.java:330-356`, `CommandPackageWithUSymbol.java:213-224`), and json/map leaves fill the
 * bodier core gives them.
 */
import { describe, expect, it } from 'vitest';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import { BodierJSon } from '../../../src/core/cucadiagram/BodierJSon.js';
import { parseRefusalOf } from '../../../src/core/dispatcher.js';
import type { ParseRefusal } from '../../../src/core/parse-refusal.js';
import type { DescriptionDiagramAST, DescriptiveNode } from '../../../src/diagrams/description/ast.js';
import { parseDescription } from '../../../src/diagrams/description/parser.js';
import { descriptionAst } from './parse-description-ast.js';

function parse(lines: readonly string[]): DescriptionDiagramAST {
  return descriptionAst(parseDescription({ lines, type: 'description' }));
}

function refusal(lines: readonly string[]): ParseRefusal {
  const result = parseRefusalOf(parseDescription({ lines, type: 'description' }));
  if (result === undefined) throw new Error('expected a refusal');
  return result;
}

function node(ast: DescriptionDiagramAST, id: string): DescriptiveNode {
  const found = ast.nodes.find((n) => n.id === id);
  if (found === undefined) throw new Error(`no node ${id}`);
  return found;
}

describe('entity attributes', () => {
  it('sets the stereotype labels and the tags HideOrShow reads', () => {
    const entity = node(parse(['component A <<foo>> $t1']), 'A').entity!;
    expect(entity.getStereotype()?.getMultipleLabels()).toEqual(['foo']);
    expect(entity.stereotags().map((t) => t.getName())).toEqual(['t1']);
  });

  it("sets a group's stereotype, tags and url on every opener", () => {
    const entity = node(parse(['package P <<grp>> $g [[http://x.com]] {', '}']), 'P').entity!;
    expect(entity.getStereotype()?.getMultipleLabels()).toEqual(['grp']);
    expect(entity.stereotags().map((t) => t.getName())).toEqual(['g']);
    expect(entity.getUrl99()?.getUrl()).toBe('http://x.com');
  });

  it('refuses an unknown colour as the jar does (No such color, score 10)', () => {
    const r = refusal(['component B #notacolour']);
    expect([r.kind, r.line, r.message, r.commandScore]).toEqual(['execution', 0, 'No such color', 10]);
  });

  it('gives the multiline block its lines as the entity display', () => {
    const entity = node(parse(['component C [', 'line one', 'line two', ']']), 'C').entity!;
    expect(entity.getDisplay().asList().map(String)).toEqual(['line one', 'line two']);
  });
});

describe('json and map bodies', () => {
  it("fills a JSON leaf's BodierJSon, and refuses a second json of the same name", () => {
    const entity = node(parse(['json J {', '"a": 1', '}']), 'J').entity!;
    expect(entity.getLeafType()).toBe(LeafType.JSON);
    expect(entity.getBodier()).toBeInstanceOf(BodierJSon);
    const r = refusal(['json J {', '"a": 1', '}', 'json J {', '"b": 2', '}']);
    expect(r.message).toBe('JSON already exists: J');
  });

  it("fills the MAP leaf's own BodierMap, the one layout reads", () => {
    const map = node(parse(['map M {', 'k => v', '}']), 'M');
    expect(map.entity!.getLeafType()).toBe(LeafType.MAP);
    expect(map.mapBodier).toBe(map.entity!.getBodier());
  });
});
