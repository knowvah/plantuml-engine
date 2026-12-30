/**
 * A2s F-G mechanism A8: a `package P <<Stereo>> { }` header's stereotype
 * must survive the collapse of the (still-empty) package into an
 * `EntityImageEmptyPackage` rect leaf, so the leaf's stereo block widens
 * the node (already
 * jar-exact for dojanu-92-vizo468 p3: 85.7875x48px = 1.191493x0.666667in).
 *
 * Upstream chain:
 *  - `CommandPackage#executeArg` captures STEREOTYPE and calls
 *    `p.setStereotype(Stereotype.build(stereotype))` ONLY when
 *    `USymbols.fromString(stereotype, ...)` returns null — a stereotype
 *    naming a USymbol (`<<Rectangle>>`, `<<Database>>`, ...) selects the
 *    package SHAPE instead of being displayed.
 *    @see ~/git/plantuml/.../command/CommandPackage.java:178-193
 *  - `CommandNamespace#executeArg` has the same gate
 *    (@see ~/git/plantuml/.../command/CommandNamespace.java:113-124);
 *    `CommandNamespace2` (quoted `"Display" as alias` form) sets the
 *    stereotype UNCONDITIONALLY — no `USymbols.fromString` call at all
 *    (@see ~/git/plantuml/.../command/CommandNamespace2.java:122-124).
 *  - `USymbols.fromString` matches `goUpperCase(s.replaceAll("\\W", ""))`
 *    against the registry names (@see ~/git/plantuml/.../decoration/symbol/
 *    USymbols.java:98-120); the bracket-including special cases
 *    (`equalsIgnoreCase("package")` etc.) can never match a `<<...>>`
 *    string, so only the registry lookup is live on this path.
 *  - `EntityImageEmptyPackage` builds its stereo block from
 *    `entity.getStereotype()` (@see ~/git/plantuml/.../svek/image/
 *    EntityImageEmptyPackage.java:126-137).
 *
 * Scope guard: a NON-empty package keeps its stereotype on the `Namespace`
 * only — no cluster-title stereotype display is wired (out of A8 scope).
 */
import { describe, it, expect } from 'vitest';
import { parseClass } from './parse-helper.js';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { classClusters } from '../../helpers/class-clusters.js';
import { layoutClass } from '../../helpers/class-layout.js';
import type { UmlSource } from '../../../src/core/block-extractor.js';
import { entityView, viewOfEntity } from '../../helpers/class-view.js';

function parse(source: string): ReturnType<typeof parseClass> {
  const lines = source
    .split('\n')
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
  const block: UmlSource = { lines, type: 'class' };
  return parseClass(block);
}

describe('A8: package stereotype reaches the collapsed-empty-package leaf', () => {
  // `CommandPackageEmpty.java:66-83` has no STEREOTYPE group, so the jar refuses this line; the port's wider pattern
  // takes it, and the group gets the background only (`:95-97`), no stereotype.
  it('same-line `package P <<Dummy>> {}` collapses with no stereotype on the group', () => {
    const ast = parse(`
      package p3 <<Dummy>> {}
      class Foo
    `);
    const p3 = ast.classifiers.find((c) => c.id === 'p3');
    expect(p3).toBeDefined();
    expect(p3!.kind).toBe('descriptive');
    expect(entityView(p3!).stereotype).toBeUndefined();
  });

  it('multi-line empty package keeps the stereotype as core mutes it to a leaf (dojanu-92 p3 shape)', () => {
    const ast = parse(`
      package p1 <<Dummy>> {
      class Foo1 <<Other>>
      }
      package p3 <<Dummy>> {
      }
    `);
    const geo = layoutClass(ast, defaultTheme, new DeterministicMeasurer());
    const views = geo.leaves.map((leaf) => [
      leaf.entity.getName(),
      leaf.entity.getLeafType(),
      viewOfEntity(leaf.entity).stereotype,
    ]);
    expect(views).toEqual([
      ['Foo1', LeafType.CLASS, 'Other'],
      ['p3', LeafType.EMPTY_PACKAGE, 'Dummy'],
    ]);
    // p1 is non-empty: it stays a cluster, with its own stereotype.
    expect(classClusters(geo).map((c) => c.id)).toEqual(['p1']);
    expect(entityView(ast.namespaces.find((n) => n.id === 'p1')!).stereotype).toBe('Dummy');
  });

  it('a USymbol-naming stereotype selects the shape upstream and is NOT stored (CommandPackage gate)', () => {
    const ast = parse(`
      package a <<Rectangle>> {}
      package b <<Database>> {}
      package c <<data base>> {}
    `);
    // `<<data base>>`: \W-strip joins to "DATABASE" — still a USymbol name.
    for (const id of ['a', 'b', 'c']) {
      const leaf = ast.classifiers.find((c) => c.id === id);
      expect(leaf).toBeDefined();
      expect(entityView(leaf!).stereotype).toBeUndefined();
    }
  });

  it('`namespace N <<Dummy>> {}` carries the stereotype too (CommandNamespace, same gate)', () => {
    const ast = parse(`
      namespace n1 <<Dummy>> {}
      namespace n2 <<Frame>> {}
    `);
    expect(entityView(ast.classifiers.find((c) => c.id === 'n1')!).stereotype).toBe('Dummy');
    expect(entityView(ast.classifiers.find((c) => c.id === 'n2')!).stereotype).toBeUndefined();
  });

  it('`namespace "D" as n <<Rectangle>> {}` stores it UNGATED (CommandNamespace2 has no USymbol gate)', () => {
    const ast = parse(`
      namespace "D" as n <<Rectangle>> {}
    `);
    expect(entityView(ast.classifiers.find((c) => c.id === 'n')!).stereotype).toBe('Rectangle');
  });

  it('a same-line package with a stereotype, an url and a color spec still opens (no stereotype, as above)', () => {
    const ast = parse(`
      package p <<Dummy>> [[http://example.com]] #DDDDDD {}
    `);
    expect(entityView(ast.classifiers.find((c) => c.id === 'p')!).stereotype).toBeUndefined();
    expect(entityView(ast.classifiers.find((c) => c.id === 'p')!).color).toBe('#DDDDDD');
  });
});
