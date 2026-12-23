/**
 * cmc T5: a class relationship line builds a core `Link` in `CommandLinkClass#executeArg`'s order and keeps it
 * through `CucaDiagram#addLink`; the record carries the link and the link uid's tick.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandLinkClass.java:343-391
 * @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:896-901
 */
import { describe, expect, it } from 'vitest';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { ClassDiagramAST, Relationship } from '../../../src/diagrams/class/ast.js';
import { parseClass } from '../../../src/diagrams/class/parser.js';
import { tickOfRecord } from '../../helpers/class-link-view.js';

function parse(source: string): ClassDiagramAST {
  const block: UmlSource = {
    lines: source
      .trim()
      .split('\n')
      .map((l) => l.trim()),
    type: 'class',
  };
  const ast = parseClass(block);
  if (!('classifiers' in ast)) throw new Error(`refused: ${JSON.stringify(ast)}`);
  return ast;
}

function onlyLink(rel: Relationship | undefined): NonNullable<Relationship['link']> {
  const link = rel?.link;
  if (link === undefined) throw new Error('no link on the record');
  return link;
}

describe('class links as core Links', () => {
  it('stamps the record from the link uid and binds the link to it', () => {
    const ast = parse(`
      class A
      class B
      A --> B
    `);
    const rel = ast.relationships[0]!;
    const link = onlyLink(rel);
    expect(link.getUid()).toBe('lnk3');
    expect(tickOfRecord(rel)).toBe(3);
    expect(link.getEntity1().getName()).toBe('A');
    expect(link.getEntity2().getName()).toBe('B');
  });

  it('draws a left or up link as its getInv(), the second uid (:371-372)', () => {
    const ast = parse(`
      class A
      class B
      A -up-> B
    `);
    const rel = ast.relationships[0]!;
    const link = onlyLink(rel);
    expect(link.isInverted()).toBe(true);
    expect(link.getUid()).toBe('lnk4');
    expect(tickOfRecord(rel)).toBe(4);
    expect(link.getEntity1().getName()).toBe('B');
  });

  it('drops a single duplicate but keeps its tick burnt (addLink :896-901)', () => {
    const ast = parse(`
      class A
      class B
      A -[single]-> B
      B -[single]-> A
      class C
    `);
    expect(ast.relationships).toHaveLength(1);
    expect(tickOfRecord(ast.relationships[0])).toBe(3);
    expect(tickOfRecord(ast.classifiers.find((c) => c.id === 'C'))).toBe(5);
  });

  it('builds the LinkArg in written order: label, quantifiers, qualifiers, queue', () => {
    const ast = parse(`
      class A
      class B
      A [ka] "1" ---> "*" [kb] B : uses
    `);
    const arg = onlyLink(ast.relationships[0]).getLinkArg();
    expect(arg.getLabel().asList()).toEqual(['uses']);
    expect([arg.getQuantifier1(), arg.getQuantifier2()]).toEqual(['1', '*']);
    expect([arg.getKal1(), arg.getKal2()]).toEqual(['ka', 'kb']);
    expect(arg.getLength()).toBe(3);
  });

  it('carries the roles', () => {
    const ast = parse(`
      class A
      class B
      A "1"/r1 --> "*"/r2 B
    `);
    const arg = onlyLink(ast.relationships[0]).getLinkArg();
    expect([arg.getRole1(), arg.getRole2()]).toEqual(['r1', 'r2']);
  });

  it('keeps the written order for a record the parser swapped', () => {
    const ast = parse(`
      class A
      class B
      A "1" <|-- "*" B
    `);
    const link = onlyLink(ast.relationships[0]);
    expect(link.getEntity1().getName()).toBe('A');
    expect([link.getLinkArg().getQuantifier1(), link.getLinkArg().getQuantifier2()]).toEqual(['1', '*']);
  });

  it('carries the ports, the stereotype and the weight', () => {
    const ast = parse(`
      class A {
        x
      }
      class B {
        y
      }
      @2 A::x --> B::y <<uses>>
    `);
    const link = onlyLink(ast.relationships[0]);
    expect([link.getPortName1(), link.getPortName2()]).toEqual(['x', 'y']);
    expect(link.getStereotype()?.getMultipleLabels()).toEqual(['uses']);
    expect(link.getWeight()).toBe(2);
  });

  it('stamps the layout_new_line count on every entity created after it (ClassDiagram.java:67-70)', () => {
    const ast = parse(`
      class A
      layout_new_line
      class B
      layout_new_line
      layout_new_line
      class C
    `);
    const raw = (id: string): number | undefined => ast.classifiers.find((c) => c.id === id)?.entity?.getRawLayout();
    expect([raw('A'), raw('B'), raw('C')]).toEqual([0, 1, 3]);
  });
});
