/**
 * G3/O3 — type-keyword `hide <TYPE_KEYWORD> circle|members|fields|methods|stereotypes`
 * (upstream `CommandHideShowByGender`, GENDER = a diagram-wide kind filter,
 * `byEntityType`, `CommandHideShowByGender.java:233-260`). cmc T8: the command
 * runs on the core diagram (`class-hide-commands.ts`) and layout asks
 * `CucaDiagram#showPortion`; these tests read that answer (`drawnOf`).
 *
 * Jar-verified against `beruju-17-jigi548` (`hide object fields` /
 * `object foo { field1, field2 }` -- collapses to a header-only 33.425x18
 * box, no divider, no member rows), end to end below.
 */
import { describe, it, expect } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderFixtureClass } from '../../oracle/svg-conformance/render-fixture-class.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import type { ClassDiagramAST } from '../../../src/diagrams/class/ast.js';
import { drawnOf, type DrawnPortions } from '../../helpers/class-model.js';
import { parseClass } from './parse-helper.js';

const measurer = new DeterministicMeasurer();

function drawn(...lines: string[]): Map<string, DrawnPortions> {
  const block: UmlSource = { lines, type: 'class' };
  const ast: ClassDiagramAST = parseClass(block);
  return new Map(ast.classifiers.map((c) => [c.id, drawnOf(c)]));
}

describe('type-keyword gender through showPortion', () => {
  it('`hide object fields` suppresses the fields of EVERY object, and of no class', () => {
    const d = drawn('object foo', 'object bar', 'class C1', 'hide object fields');
    expect(d.get('foo')!.fields).toBeNull();
    expect(d.get('bar')!.fields).toBeNull();
    expect(d.get('C1')!.fields).toEqual([]);
  });

  it.each([
    ['class', 'class C'],
    ['abstract', 'abstract class C'],
    ['interface', 'interface C'],
    ['enum', 'enum C'],
    ['annotation', 'annotation C'],
  ])('`hide %s circle` hides the circle of that kind only', (word, declaration) => {
    const d = drawn(declaration, 'object other', `hide ${word} circle`);
    expect(d.get('C')!.circle).toBe(false);
    expect(d.get('other')!.circle).toBe(true);
  });

  it.each([
    ['members', { fields: null, methods: null }],
    ['member', { fields: null, methods: null }],
    ['fields', { fields: null, methods: ['m'] }],
    ['field', { fields: null, methods: ['m'] }],
    ['attributes', { fields: null, methods: ['m'] }],
    ['attribute', { fields: null, methods: ['m'] }],
    ['methods', { fields: ['f'], methods: null }],
    ['method', { fields: ['f'], methods: null }],
  ])('`hide class %s` suppresses %j', (portion, expected) => {
    expect(drawn('class C {', 'f', 'm()', '}', `hide class ${portion}`).get('C')).toMatchObject(expected);
  });

  it.each(['circles', 'circled'])('`hide class %s` hides the circle', (portion) => {
    expect(drawn('class C', `hide class ${portion}`).get('C')!.circle).toBe(false);
  });

  it('`hide object stereotypes` hides the stereotype portion of objects only (G3/O4, kocupi-02-ripa662)', () => {
    const d = drawn('object foo <<S>>', 'class bar <<S>>', 'hide object stereotypes');
    expect(d.get('foo')!.stereotype).toBe(false);
    expect(d.get('bar')!.stereotype).toBe(true);
  });

  it('a later `show` re-shows (the last matching rule wins, `CucaDiagram.java:585-595`)', () => {
    expect(drawn('object foo {', 'x', '}', 'hide object fields', 'show object fields').get('foo')!.fields).toEqual([
      'x',
    ]);
  });

  it('is case-insensitive on the command and the portion word', () => {
    expect(drawn('object foo', 'HIDE object FIELDS').get('foo')!.fields).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// End-to-end render — byte-verified against beruju-17-jigi548's oracle SVG
// ---------------------------------------------------------------------------

describe('renderFixtureClass — "hide object fields" reaches the rendered <rect> (beruju-17-jigi548)', () => {
  it('collapses the object to a header-only box (no divider, no member rows)', () => {
    const svg = renderFixtureClass(
      `@startuml
hide object fields
object foo {
field1
field2
}
@enduml`,
      measurer,
    );
    expect(svg).toMatch(/width="33\.425\d*" height="18"/);
    expect(svg).not.toContain('<line');
    expect(svg).not.toContain('field1');
    expect(svg).not.toContain('field2');
  });

  it('does not affect a plain class classifier (kind-scoped, not diagram-global)', () => {
    const svg = renderFixtureClass(
      `@startuml
hide object fields
class C1 {
+bar : int
}
@enduml`,
      measurer,
    );
    expect(svg).toContain('bar');
  });
});
