/**
 * What the class group, port and note commands put on the core diagram for the svek driver.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/atmp/CucaDiagram.java:349-368
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java:325-340
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../src/core/abel/Entity.js';
import { EntityPosition } from '../../../src/core/abel/EntityPosition.js';
import { Position } from '../../../src/core/abel/Position.js';
import { HEXAGON } from '../../../src/core/decoration/symbol/USymbols.js';
import { classDiagramOf } from '../../helpers/class-core-dot.js';
import { parseClassLines } from '../../helpers/class-parse.js';

const textOf = (entity: Entity): string => entity.getDisplay().asList().map(String).join('\n');
const entityOf = (name: string, ...lines: string[]): Entity =>
  classDiagramOf(...lines)
    .firstWithName(name)!
    .getData()!;

describe('the display of a group', () => {
  it.each([
    ['a dotted namespace shows its last name', 'c', ['namespace a.b.c {', 'class X', '}'], 'c'],
    ['a package shows its written display', 'p', ['package "Long name" as p {', 'class X', '}'], 'Long name'],
    ['a muted note keeps its own (#332)', 'N', ['note "hello" as N', 'package N {', 'class A', '}'], 'hello'],
  ])('%s', (_what, name, lines, expected) => {
    expect(textOf(entityOf(name, ...lines))).toBe(expected);
  });

  it('is what class draws for a muted note (#332)', () => {
    const ast = parseClassLines('note "hello" as N', 'package N {', 'class A', '}');
    expect(ast.namespaces.map((ns) => ns.display)).toEqual(['hello']);
  });

  it('carries the line that opened it', () => {
    expect(entityOf('p', 'class Z', 'package p {', 'class X', '}').getLocation()?.getPosition()).toBe(2);
  });
});

describe('leaves', () => {
  it.each([
    ['port', EntityPosition.PORTIN],
    ['portin', EntityPosition.PORTIN],
    ['portout', EntityPosition.PORTOUT],
    ['node', EntityPosition.NORMAL],
  ])('%s takes its entity position', (keyword, position) => {
    const lines = ['allowmixing', 'component C {', `${keyword} q`, '}'];
    expect(entityOf('q', ...lines).getEntityPosition()).toBe(position);
  });

  it('gives a multi-line element its symbol and its body as display', () => {
    const h = entityOf('h', 'hexagon h [', 'more', 'and', ']');
    expect([h.getUSymbol(), textOf(h)]).toEqual([HEXAGON, 'more\nand']);
  });
});

describe('a note on a group under !pragma kermor (#329)', () => {
  const lines = ['package P {', 'class A', '}', 'note top of P #pink', 'one', 'two', 'end note'];

  it('goes on the group, with no leaf and no link', () => {
    const diagram = classDiagramOf('!pragma kermor true', ...lines);
    const group = diagram.firstWithName('P')!.getData()!;
    expect(group.getNotes(Position.TOP).map((n) => n.getDisplay().asList().map(String))).toEqual([['one', 'two']]);
    expect(diagram.leafs().length).toBe(1);
    expect(diagram.getLinks().length).toBe(0);
  });

  it('is a leaf and a link without the pragma', () => {
    const diagram = classDiagramOf(...lines);
    expect([diagram.leafs().length, diagram.getLinks().length]).toEqual([2, 1]);
  });
});
