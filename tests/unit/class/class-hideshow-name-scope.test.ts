/**
 * cdd-T31 (A2b E5): three compounding gaps in the pattern-form `hide`/`show`
 * matcher, all rooted in upstream's single `HideOrShow`/`fixWhat` mechanism.
 *
 * (a) `matchEntityName` unconditionally stripped a qualified id to its leaf
 *     segment; upstream (`HideOrShow#match`, cucadiagram/HideOrShow.java:
 *     107-122) strips only when the id contains `Plasma.MAGIC_SEPARATOR`
 *     (`\u0001`) -- which a class diagram's default `.`-separator
 *     (AbstractClassOrObjectDiagram.java:65) never produces; only a quark
 *     created under `set separator none` (plasma/Plasma.java:52,85-88) has it.
 * (b) the hidden fold never walked `ast.namespaces`, and never cascaded a
 *     hidden container's status to its children (`Entity#isHidden`,
 *     abel/Entity.java:428-440: `parentContainer.isHidden()` recurses up).
 * (c) A pattern-form directive parsed inside a `package {}` block never
 *     resolved to a same-package sibling: `CucaDiagram#fixWhat` (net/atmp/
 *     CucaDiagram.java:638-646) unconditionally PREFIXES `what` with the
 *     enclosing group's qualified id + separator before matching.
 *
 * cicovi-23-zipe215/senece-96-fomu913/verufu-58-jile750 are the corpus
 * fixtures naming these three; the JSON-shaped tests below mirror them.
 */
import { describe, it, expect } from 'vitest';
import { parseClass } from './parse-helper.js';
import { hiddenClassIds as computeHiddenIds } from '../../../src/diagrams/class/class-visibility.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';

function parse(source: string): ReturnType<typeof parseClass> {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'class' };
  return parseClass(block);
}

// ---------------------------------------------------------------------------
// (a) separator-aware leaf strip
// ---------------------------------------------------------------------------

describe('matchEntityName is separator-aware (defect a, cicovi-23-zipe215)', () => {
  it('a root-level "hide Foo1" does NOT hide the qualified pack1.Foo1 sibling', () => {
    const ast = parse(['package pack1 {', 'class Foo1', '}', 'class Foo2', 'class Foo3', 'hide Foo1'].join('\n'));
    expect(computeHiddenIds(ast).size).toBe(0);
  });

  it('a class created before "set separator none" keeps its "."-joined name, so the bare pattern misses it', () => {
    // cmc T8: `Quark`'s qualified name is fixed at creation (`Quark.java:61-64`, `pack1` + `.` + `Foo1`), and
    // `HideOrShow#match` strips only at `Plasma.MAGIC_SEPARATOR` (`HideOrShow.java:107-111`). Jar-verified: this
    // source draws `pack1.Foo1` (`data-qualified-name="pack1.Foo1"`); the pre-T8 fold hid it.
    const ast = parse(['package pack1 {', 'class Foo1', '}', 'set separator none', 'hide Foo1'].join('\n'));
    expect(computeHiddenIds(ast).size).toBe(0);
  });

  it('under the default "." separator the qualified pattern hides the class', () => {
    const ast = parse(['package pack1 {', 'class Foo1', '}', 'hide pack1.Foo1'].join('\n'));
    expect([...computeHiddenIds(ast)]).toEqual(['pack1.Foo1']);
  });
});

// ---------------------------------------------------------------------------
// (c) fixWhat in-package prefix
// ---------------------------------------------------------------------------

describe('pattern-form hide/show carries the fixWhat scope prefix (defect c)', () => {
  it('an in-package "hide Foo1" DOES hide its same-package sibling pack1.Foo1', () => {
    const ast = parse(['package pack1 {', 'class Foo1', 'hide Foo1', '}', 'class Foo2'].join('\n'));
    expect([...computeHiddenIds(ast)]).toEqual(['pack1.Foo1']);
  });

  it('a root-level pattern directive matches the root entity unprefixed', () => {
    const ast = parse(['class Foo1', 'hide Foo1'].join('\n'));
    expect([...computeHiddenIds(ast)]).toEqual(['Foo1']);
  });

  it('the in-package prefix does not reach a same-named ROOT entity', () => {
    const ast = parse(['class Foo1', 'package pack1 {', 'class Bar', 'hide Foo1', '}'].join('\n'));
    expect(computeHiddenIds(ast).has('Foo1')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// (b) namespace walk + ancestor cascade
// ---------------------------------------------------------------------------

describe('computeHiddenIds walks namespaces and cascades to children (defect b, senece-96-fomu913)', () => {
  it('"hide util" hides the namespace id itself', () => {
    const ast = parse(['class Foo1', 'package util {', 'class util1', '}', 'hide util'].join('\n'));
    expect(computeHiddenIds(ast).has('util')).toBe(true);
  });

  it('"hide util" cascades to util1 even though util1 matches no directive directly', () => {
    const ast = parse(['class Foo1', 'package util {', 'class util1', '}', 'hide util'].join('\n'));
    expect(computeHiddenIds(ast).has('util.util1')).toBe(true);
  });

  it('a sibling top-level classifier is unaffected by the cascade', () => {
    const ast = parse(['class Foo1', 'package util {', 'class util1', '}', 'hide util'].join('\n'));
    expect(computeHiddenIds(ast).has('Foo1')).toBe(false);
  });

  it('senece shape: hide Foo1 / hide Foo3 / hide util hides exactly {Foo1,Foo3,util,util.util1}', () => {
    const ast = parse(
      [
        'class Foo1',
        'class Foo2',
        'hide Foo1',
        'class Foo3',
        'Foo2 *-- Foo3',
        'hide Foo3',
        'package util {',
        'class util1',
        '}',
        'hide util',
      ].join('\n'),
    );
    expect([...computeHiddenIds(ast)].sort()).toEqual(['Foo1', 'Foo3', 'util', 'util.util1']);
  });

  it('a nested grandchild cascades through two ancestor levels', () => {
    const ast = parse(['package outer {', 'package inner {', 'class Leaf', '}', '}', 'hide outer'].join('\n'));
    const hidden = computeHiddenIds(ast);
    expect(hidden.has('outer')).toBe(true);
    expect(hidden.has('outer.inner')).toBe(true);
    expect(hidden.has('outer.inner.Leaf')).toBe(true);
  });

  it('does not cascade DOWN-to-UP: hiding a child never hides its parent', () => {
    const ast = parse(['package p {', 'class Child', 'hide Child', '}'].join('\n'));
    expect(computeHiddenIds(ast).has('p')).toBe(false);
  });
});

// ---------------------------------------------------------------------------
// (b) $tag fold on a tagged group (verufu-58-jile750's shape): the group's
// stereotags are on its entity (cmc T6), so `hide $txn` hides it and its
// children through `Entity#isHidden`.
// ---------------------------------------------------------------------------

describe('hide $tag reaches a tagged package (verufu-58-jile750 shape)', () => {
  const ast = parse(
    ['class foo1 $tag1', 'package p1 $txn {', 'class inside1', '}', 'class foo3', 'hide $txn'].join('\n'),
  );

  it('hides the tagged namespace p1', () => {
    expect(computeHiddenIds(ast).has('p1')).toBe(true);
  });

  it('cascades to p1.inside1', () => {
    expect(computeHiddenIds(ast).has('p1.inside1')).toBe(true);
  });

  it('leaves foo1 (a different tag) and foo3 (no tag) alone', () => {
    const hidden = computeHiddenIds(ast);
    expect(hidden.has('foo1')).toBe(false);
    expect(hidden.has('foo3')).toBe(false);
  });
});
