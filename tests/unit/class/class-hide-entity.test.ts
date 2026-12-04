/**
 * G2 N26 — entity-qualified `hide <entity> circle|members|fields|methods|stereotype`
 * (upstream `CommandHideShowByGender`, GENDER = a single entity id or a
 * `<<stereotype>>`). cmc T8: the command runs on the core diagram
 * (`class-hide-commands.ts`) and layout asks `CucaDiagram#showPortion`; these
 * tests read that answer (`drawnOf`).
 *
 * The end-to-end render tests are jar-verified: `dokego-92-zilu832` (entity +
 * circle) and `nirija-04-veti140` (entity + members) both carry ONLY this one
 * mechanism, so their classifier `<rect>` dimensions are byte-verifiable.
 */
import { describe, it, expect } from 'vitest';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { renderFixtureClass } from '../../oracle/svg-conformance/render-fixture-class.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { hiddenClassIds } from '../../../src/diagrams/class/class-visibility.js';
import { drawnOf, type DrawnPortions } from '../../helpers/class-model.js';
import { parseClass } from './parse-helper.js';

const measurer = new DeterministicMeasurer();

const C1_C2 = ['class C1', 'class C2'];
const MEMBERED = ['class X {', 'f', 'm()', '}'];

function drawn(...lines: string[]): Map<string, DrawnPortions> {
  const block: UmlSource = { lines, type: 'class' };
  return new Map(parseClass(block).classifiers.map((c) => [c.id, drawnOf(c)]));
}

// ---------------------------------------------------------------------------
// The entity GENDER through showPortion
// ---------------------------------------------------------------------------

describe('entity gender through showPortion', () => {
  it('`hide C2 circle` hides the circle of C2 only', () => {
    const d = drawn(...C1_C2, 'hide C2 circle');
    expect(d.get('C1')!.circle).toBe(true);
    expect(d.get('C2')!.circle).toBe(false);
  });

  it('a quoted entity id', () => {
    expect(drawn('class EventEmitter', 'hide "EventEmitter" circle').get('EventEmitter')!.circle).toBe(false);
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
  ])('`hide X %s` suppresses %j', (portion, expected) => {
    expect(drawn(...MEMBERED, `hide X ${portion}`).get('X')).toMatchObject(expected);
  });

  it.each(['circles', 'circled'])('`hide C2 %s` hides the circle', (portion) => {
    expect(drawn(...C1_C2, `hide C2 ${portion}`).get('C2')!.circle).toBe(false);
  });

  it('is case-insensitive on both keyword and portion word', () => {
    expect(drawn(...C1_C2, 'HIDE C2 CIRCLE').get('C2')!.circle).toBe(false);
  });

  it('a visibility keyword is the visibility command, not an entity (no portion hidden)', () => {
    expect(drawn(...MEMBERED, 'hide private members').get('X')).toMatchObject({ fields: ['f'], methods: ['m'] });
  });

  it('a type keyword is the kind gender (`hide class circled` reaches every class)', () => {
    const d = drawn(...C1_C2, 'hide class circled');
    expect([d.get('C1')!.circle, d.get('C2')!.circle]).toEqual([false, false]);
  });

  // G3/O4: `hide <entityId> stereotype(s)` is the shared PORTION grammar of
  // `CommandHideShowByGender`, independent of `hide <<pattern>> stereotypes`.
  it('the entity-scoped stereotype portion, hidden then shown', () => {
    const d = drawn('class C1 <<S>>', 'class C2 <<S>>', 'hide C2 stereotype');
    expect([d.get('C1')!.stereotype, d.get('C2')!.stereotype]).toEqual([true, false]);
    expect(drawn('class C2 <<S>>', 'hide C2 stereotype', 'show C2 stereotypes').get('C2')!.stereotype).toBe(true);
  });

  it('a later show cancels an earlier hide (last matching rule, CucaDiagram.java:585-595)', () => {
    expect(drawn(...C1_C2, 'hide C1 circle', 'show C1 circle').get('C1')!.circle).toBe(true);
  });

  it('an unresolvable entity id refuses the source ("No such element", CommandHideShowByGender)', () => {
    expect(() => drawn(...C1_C2, 'hide NoSuchEntity circle')).toThrow(/No such element NoSuchEntity/);
  });

  it('a single-token line is the entity hide (`hide C2` hides C2 itself, no portion)', () => {
    const ast = parseClass({ lines: [...C1_C2, 'hide C2'], type: 'class' });
    expect([...hiddenClassIds(ast)]).toEqual(['C2']);
    expect(drawnOf(ast.classifiers[1]!).circle).toBe(true);
  });

  it('an unrecognized portion word hides no portion', () => {
    expect(drawn(...C1_C2, 'hide C2 sprockets').get('C2')).toMatchObject({ circle: true, fields: [], methods: [] });
  });
});

// ---------------------------------------------------------------------------
// A2s F-A / B2 — `<<stereotype>>` GENDER form (upstream CommandHideShowByGender
// GENDER `\<\<.*\>\>` → EntityGenderUtils.byStereotype, abel/EntityGenderUtils
// .java:68-82: exact per-label equality, no wildcard match).
// ---------------------------------------------------------------------------

describe('<<stereotype>> gender through showPortion (B2)', () => {
  it('suppresses methods on every classifier whose stereotype label matches exactly', () => {
    const d = drawn('class D1 {', 'm()', '}', 'class D2 <<even>> {', 'm()', '}', 'hide <<even>> methods');
    expect(d.get('D2')!.methods).toBeNull();
    expect(d.get('D1')!.methods).toEqual(['m']);
  });

  it('matches any one label of a stacked stereotype', () => {
    expect(drawn('class C <<Green>> <<Blue>>', 'hide <<Blue>> fields').get('C')!.fields).toBeNull();
  });

  it('compares the raw run, padding included (label.equals(gender), EntityGenderUtils.java:68-82)', () => {
    // The label is `<< Blue>>`, not `<<Blue>>` (jar: tests/fixtures/isw-T2c-stereo/class-hide-gender).
    expect(drawn('class C <<Green >>  << Blue>>', 'hide <<Blue>> fields').get('C')!.fields).toEqual([]);
  });

  it('does not match a different label (exact equality, byStereotype has no wildcards)', () => {
    expect(drawn('class C <<even>> {', 'm()', '}', 'hide <<odd>> methods').get('C')!.methods).toEqual(['m']);
  });

  it('`show <<even>> circled` re-shows a hidden circle (last-writer fold)', () => {
    expect(drawn('class C <<even>>', 'hide C circle', 'show <<even>> circled').get('C')!.circle).toBe(true);
  });

  it('the bare `hide <<even>>` form is the entity hide, not a portion', () => {
    const ast = parseClass({ lines: ['class C <<even>>', 'hide <<even>>'], type: 'class' });
    expect(drawnOf(ast.classifiers[0]!).circle).toBe(true);
  });
});

// ---------------------------------------------------------------------------
// End-to-end render — byte-verified against real oracle SVGs
// ---------------------------------------------------------------------------

// ---------------------------------------------------------------------------
// End-to-end render — byte-verified against real oracle SVGs
// ---------------------------------------------------------------------------

describe('renderFixtureClass — entity-qualified hide reaches the rendered <rect>', () => {
  // dokego-92-zilu832/in.svg: C2's own rect is 23.9375x40 (no badge
  // reservation) once its circle is hidden -- C1 (untouched) keeps its
  // full 49.9375x48 badge-reserving box.
  it("hide <entity> circle shrinks only the targeted classifier's box", () => {
    const svg = renderFixtureClass(
      `@startuml
class C1
class C2
hide C2 circle
C1 "1" -- "1" C2
@enduml`,
      measurer,
    );
    expect(svg).toContain('width="49.938" height="48"');
    expect(svg).toContain('width="23.938" height="40"');
  });

  // nirija-04-veti140/in.svg: `hide X members` / `hide Y members` fully
  // collapse BOTH classifiers to a header-only 41.3625x32 box (no dividers,
  // no member rows) despite X/Y each declaring 5 real member lines.
  it("hide <entity> members fully collapses that entity's box (fields + methods)", () => {
    const svg = renderFixtureClass(
      `@startuml
class X {
  + End() : int
  - Count : int
  __ Messages __
  AnnounceEnd() : int
 Message : String
}
class Y {
  + End() : int
  - Count : int
  '__ Messages __
  AnnounceEnd() : int
 Message : String
}
hide X members
hide Y members
@enduml`,
      measurer,
    );
    expect(svg).toContain('width="41.363" height="32"');
    expect(svg).not.toContain('<line');
  });

  it('a classifier with no matching directive is unaffected', () => {
    const svg = renderFixtureClass(
      `@startuml
class C1
class C2
hide C2 circle
@enduml`,
      measurer,
    );
    // C1 keeps its ellipse badge (no hide directive targets it).
    expect(svg).toContain('<ellipse');
  });
});
