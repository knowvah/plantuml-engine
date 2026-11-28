/**
 * StyleQuery — StyleQuery.java's builders, and the query half of upstream's
 * `StyleSignatureStereotypeFanOutTest.java` (its merged-value half needs a
 * `StyleIndex`, and lives in StyleIndex.test.ts).
 * @see ~/git/plantuml/src/test/java/net/sourceforge/plantuml/style/StyleSignatureStereotypeFanOutTest.java
 */
import { describe, expect, it } from 'vitest';
import { Stereostyles } from '../../../../src/core/abel/Stereostyles.js';
import { Stereotype } from '../../../../src/core/stereo/Stereotype.js';
import { StyleQuery } from '../../../../src/core/style/StyleQuery.js';
import type { Url } from '../../../../src/core/url/Url.js';

describe('StyleQuery', () => {
  it('of3 sorts atoms by SName ordinal; empty has none (java:66-76)', () => {
    expect(StyleQuery.of3('root', 'element', 'classDiagram').toString()).toBe('[classDiagram, element, root] ');
    expect(StyleQuery.empty().toString()).toBe('[] ');
    expect(StyleQuery.empty().getAtoms().isEmpty()).toBe(true);
  });

  it('withStereotype(String) cleans the label (java:78-93)', () => {
    expect(StyleQuery.of3('root').withStereotype('F.o_O').toString()).toBe('[root, .foo] ');
    expect(StyleQuery.of3('root').withStereotype('foo').hasStereotype()).toBe(true);
    expect(StyleQuery.of3('root').hasStereotype()).toBe(false);
  });

  it('withStereotype(Stereotype) folds every label into ONE query, whatever their order (FanOutTest:49-74)', () => {
    const base = StyleQuery.of3('root');
    const fooBar = base.withStereotype(Stereotype.build('<<foo>><<bar>>'));
    const barFoo = base.withStereotype(Stereotype.build('<<bar>><<foo>>'));
    expect(fooBar.toString()).toBe('[root, .bar, .foo] ');
    expect(fooBar.equals(barFoo)).toBe(true);
    expect(fooBar.keyString()).toBe(barFoo.keyString());
    expect([...fooBar.getStereotypes()]).toEqual(['bar', 'foo']);
  });

  it('withStereotype(undefined) is identity (java:96-97)', () => {
    const base = StyleQuery.of3('root');
    expect(base.withStereotype(undefined)).toBe(base);
  });

  it('forStereotypeItself adds the stereotype SName plus every label (java:116-129)', () => {
    const base = StyleQuery.of3('root', 'element');
    expect(base.forStereotypeItself(Stereotype.build('<<A>><<b>>')).toString()).toBe(
      '[element, root, stereotype, .a, .b] ',
    );
    expect(base.forStereotypeItself(undefined)).toBe(base);
  });

  it('withStereostyles adds every style name; empty is identity (java:131-144)', () => {
    const base = StyleQuery.of3('root');
    expect(base.withStereostyles(Stereostyles.NONE)).toBe(base);
    expect(base.withStereostyles(Stereostyles.build('<<<Foo>>><<<B_ar>>>')).toString()).toBe('[root, .bar, .foo] ');
  });

  it('addLevel keeps the star; addStar keeps the level (java:146-163)', () => {
    expect(StyleQuery.of3('node').addLevel(2).toString()).toBe('[node] depth(2)');
    expect(StyleQuery.of3('node').addStar().addLevel(2).toString()).toBe('[node] depth(2)*');
    expect(StyleQuery.of3('node').addLevel(3).addStar().toString()).toBe('[node] depth(3)*');
    expect(StyleQuery.of3('node').addStar().toString()).toBe('[node] *');
  });

  it('add with 1, 2 and 3 names; addSNames; addClickable (java:165-190)', () => {
    const base = StyleQuery.of3('root');
    expect(base.add('node').toString()).toBe('[node, root] ');
    expect(base.add('node', 'arrow').toString()).toBe('[arrow, node, root] ');
    expect(base.add('node', 'arrow', 'element').toString()).toBe('[arrow, element, node, root] ');
    expect(base.addSNames('node', 'arrow').toString()).toBe('[arrow, node, root] ');
    expect(base.addClickable(undefined)).toBe(base);
    expect(base.addClickable({} as Url).toString()).toBe('[clickable, root] ');
  });

  it('mergeWith unions atoms, takes the deepest level and either star (java:192-215)', () => {
    const a = StyleQuery.of3('root').addLevel(1);
    const b = StyleQuery.of3('node').withStereotype('x').addLevel(3).addStar();
    expect(a.mergeWith(b).toString()).toBe('[node, root, .x] depth(3)*');
    expect(a.mergeWith([{ getQuery: () => b }, { getQuery: () => StyleQuery.of3('arrow') }]).toString()).toBe(
      '[arrow, node, root, .x] depth(3)*',
    );
    expect(a.mergeWith([])).toBe(a);
  });

  it('equals/hashCode/keyString are value based', () => {
    const a = StyleQuery.of3('root', 'node').addLevel(2);
    const b = StyleQuery.of3('node').add('root').addLevel(2);
    expect(a.equals(b)).toBe(true);
    expect(a.hashCode()).toBe(b.hashCode());
    expect(a.keyString()).toBe('node root|depth(2)');
    expect(a.equals(StyleQuery.of3('root', 'node'))).toBe(false);
    expect(a.equals('x')).toBe(false);
  });
});
