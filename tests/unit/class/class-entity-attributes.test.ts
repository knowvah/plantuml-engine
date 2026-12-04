/**
 * cmc T6: what the class commands set on the entity, in the Java's order; the record keeps the written text layout
 * reads (D6).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateClass.java:212-250
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateClassMultilines.java:250-313
 */
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ColorType } from '../../../src/core/abel/ColorType.js';
import type { Entity } from '../../../src/core/abel/Entity.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { BodierJSon } from '../../../src/core/cucadiagram/BodierJSon.js';
import { BodierMap } from '../../../src/core/cucadiagram/BodierMap.js';
import { HideOrShow } from '../../../src/core/cucadiagram/HideOrShow.js';
import { HColorSet } from '../../../src/core/klimt/color/HColorSet.js';
import { LinkStyle } from '../../../src/core/decoration/LinkStyle.js';
import { VisibilityModifier } from '../../../src/core/skin/VisibilityModifier.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderSync } from '../../../src/index.js';
import type { ClassDiagramAST } from '../../../src/diagrams/class/ast.js';
import { parseClass } from '../../../src/diagrams/class/parser.js';
import { compareSvg } from '../../oracle/svg-conformance/compare.js';

const FIXTURES = new URL('../../fixtures/class-entity-attributes/', import.meta.url);

function parse(...lines: string[]): ClassDiagramAST {
  const block: UmlSource = { lines, type: 'class' };
  const ast = parseClass(block);
  if (!('classifiers' in ast)) throw new Error(`refused: ${JSON.stringify(ast)}`);
  return ast;
}

function leaf(ast: ClassDiagramAST, id: string): Entity {
  const entity = ast.classifiers.find((c) => c.id === id)?.entity;
  if (entity === undefined) throw new Error(`no entity ${id}`);
  return entity;
}

function group(ast: ClassDiagramAST, id: string): Entity {
  const entity = ast.namespaces.find((n) => n.id === id)?.entity;
  if (entity === undefined) throw new Error(`no group ${id}`);
  return entity;
}

const color = (name: string) => HColorSet.instance().getColor(name);

describe('the stereotype is built from the written run (cmde journal 27)', () => {
  it('keeps the inner spacing, so hide << q >> misses <<  q  >> and hides <<q>>', () => {
    const ast = parse('class A <<  q  >>', 'class B <<q>>');
    const hide = new HideOrShow('<< q >>', false);
    expect(hide.apply(false, leaf(ast, 'A'))).toBe(false);
    expect(hide.apply(false, leaf(ast, 'B'))).toBe(true);
  });

  it('draws as the jar does', () => {
    const read = (ext: string) => readFileSync(new URL(`hide-stereotype-spacing.${ext}`, FIXTURES), 'utf8');
    const ours = renderSync(read('puml'), { measurer: new DeterministicMeasurer() });
    expect(compareSvg(ours, read('svg'), 'deterministic').diffs).toEqual([]);
  });
});

describe('a class declaration on its entity (CommandCreateClass.java:212-250)', () => {
  it('sets the generic, stereotype, url, colours, line style and tags', () => {
    const a = leaf(parse('class A<T> <<s>> $t1 [[http://x]] #red ##[dashed]blue'), 'A');
    expect(a.getGeneric()).toBe('T');
    expect(a.getStereotype()?.getMultipleLabels()).toEqual(['s']);
    expect(a.getUrl99()?.getUrl()).toBe('http://x');
    expect(a.getColors().getColor(ColorType.BACK)).toEqual(color('red'));
    expect(a.getColors().getColor(ColorType.LINE)).toEqual(color('blue'));
    expect(a.getColors().getLineStyle()?.toString()).toBe(LinkStyle.DASHED().toString());
    expect(a.stereotags().map((t) => t.getName())).toEqual(['t1']);
  });

  it('sets the visibility modifier and static flag, and a plain redeclaration clears the modifier', () => {
    const ast = parse('-class B', 'static class C');
    expect(leaf(ast, 'B').getVisibilityModifier()).toBe(VisibilityModifier.PRIVATE_METHOD);
    expect(leaf(ast, 'C').isStatic()).toBe(true);
    expect(leaf(parse('-class B', 'class B'), 'B').getVisibilityModifier()).toBeUndefined();
  });

  it('gives a mixed element its display, stereotype and background (CommandCreateElementFull2.java:179-201)', () => {
    const n = leaf(parse('allowmixing', 'node N <<s>> #red'), 'N');
    expect(n.getStereotype()?.getMultipleLabels()).toEqual(['s']);
    expect(n.getColors().getColor(ColorType.BACK)).toEqual(color('red'));
  });
});

describe('the bodier (CommandCreateClassMultilines.java:306-313, CommandAddMethod.java:73-77)', () => {
  it('holds the body lines and A : member lines in order', () => {
    const ast = parse('class A {', '+x', '-m()', '}', 'A : +y');
    expect(leaf(ast, 'A').getBodier().getRawBody()).toEqual(['+x', '-m()', '+y']);
    expect(ast.classifiers.find((c) => c.id === 'A')!.members).toHaveLength(3);
  });

  it('feeds each block of a reopened class once, after its own trimSmart(1)', () => {
    const ast = parse('interface I {', 'a', '}', 'interface I {', '  b', '}');
    expect(leaf(ast, 'I').getBodier().getRawBody()).toEqual(['a', 'b']);
  });

  it('feeds an object its trimmed non-empty lines (CommandCreateEntityObjectMultilines.java:117-127)', () => {
    const ast = parse('object O {', '  a = 1', '', 'b = 2', '}');
    expect(leaf(ast, 'O').getBodier().getRawBody()).toEqual(['a = 1', 'b = 2']);
  });

  it('fills a map bodier with both rows and keeps the link (CommandCreateMap.java:136-160)', () => {
    const ast = parse('class Q', 'map M {', 'k => v', 'p *-> Q', '}');
    const bodier = leaf(ast, 'M').getBodier();
    expect(bodier).toBeInstanceOf(BodierMap);
    expect([...(bodier as BodierMap).getMap().keys()]).toEqual(['k', 'p']);
    expect(ast.relationships.map((r) => [r.from, r.to])).toEqual([['M', 'Q']]);
  });

  it('sets a json bodier value (CommandCreateJson.java:154)', () => {
    const ast = parse('json J {"a": 1}');
    const bodier = leaf(ast, 'J').getBodier();
    expect(bodier).toBeInstanceOf(BodierJSon);
    const value = ast.classifiers.find((c) => c.id === 'J')!.jsonValue;
    expect(value).toEqual({ kind: 'object', entries: [{ key: 'a', value: { kind: 'scalar', value: 1 } }] });
    expect(Reflect.get(bodier, 'json')).toBe(value);
  });
});

describe('the statement commands', () => {
  it('A <<x>> sets the stereotype (CommandStereotype.java:80-82)', () => {
    expect(leaf(parse('class A', 'A <<x>>'), 'A').getStereotype()?.getMultipleLabels()).toEqual(['x']);
  });

  it('url of A is [[...]] adds the url (CommandUrl.java:57-61)', () => {
    expect(leaf(parse('class A', 'url of A is [[http://x]]'), 'A').getUrl99()?.getUrl()).toBe('http://x');
  });

  it('an object sets its stereotype and background (CommandCreateEntityObject.java:131-147)', () => {
    const o = leaf(parse('object O <<s>> #red'), 'O');
    expect(o.getStereotype()?.getMultipleLabels()).toEqual(['s']);
    expect(o.getColors().getColor(ColorType.BACK)).toEqual(color('red'));
  });
});

describe('a group opener on its group', () => {
  it('a package sets stereotype, tags, url and colours (CommandPackage.java:186-210)', () => {
    const p = group(parse('package P <<s>> $t [[http://x]] #red {', 'class A', '}'), 'P');
    expect(p.getStereotype()?.getMultipleLabels()).toEqual(['s']);
    expect(p.stereotags().map((t) => t.getName())).toEqual(['t']);
    expect(p.getUrl99()?.getUrl()).toBe('http://x');
    expect(p.getColors().getColor(ColorType.BACK)).toEqual(color('red'));
  });

  it('a namespace sets its background (CommandNamespace.java:126-128)', () => {
    const n = group(parse('namespace N #red {', 'class A', '}'), 'N');
    expect(n.getColors().getColor(ColorType.BACK)).toEqual(color('red'));
  });
});
