/**
 * StyleAtom — ported from upstream `style/StyleAtomTest.java`.
 * @see ~/git/plantuml/src/test/java/net/sourceforge/plantuml/style/StyleAtomTest.java
 */
import { describe, expect, it } from 'vitest';
import { SNAMES } from '../../../../src/core/style/SName.js';
import { StyleAtom } from '../../../../src/core/style/StyleAtom.js';

describe('StyleAtom (StyleAtomTest.java)', () => {
  it('of() interns: the same SName gives the same instance', () => {
    expect(StyleAtom.of('root')).toBe(StyleAtom.of('root'));
  });

  it('hashCode() is the SName ordinal, so it does not vary between runs', () => {
    SNAMES.forEach((name, ordinal) => {
      expect(StyleAtom.of(name).hashCode()).toBe(ordinal);
    });
  });

  it("ofStereotype() drops '_' and '.' and lower-cases, so variants are one atom", () => {
    const a = StyleAtom.ofStereotype('Foo');
    const b = StyleAtom.ofStereotype('f.o_o');
    expect(a.equals(b)).toBe(true);
    expect(b.equals(a)).toBe(true);
    expect(a.hashCode()).toBe(b.hashCode());
    expect(a.getStereotype()).toBe('foo');
    // Java "foo".hashCode() = 101574
    expect(a.hashCode()).toBe(101574);
  });

  it('equals() separates the two families, in both directions', () => {
    const sname = StyleAtom.of('root');
    const stereotype = StyleAtom.ofStereotype('root');
    expect(sname.isName()).toBe(true);
    expect(stereotype.isName()).toBe(false);
    expect(sname.equals(stereotype)).toBe(false);
    expect(stereotype.equals(sname)).toBe(false);
    expect(stereotype.equals(StyleAtom.ofStereotype('other'))).toBe(false);
    expect(sname.equals('not an atom')).toBe(false);
  });

  it('every SName atom sorts before every stereotype atom', () => {
    const atoms = SNAMES.map((name) => StyleAtom.of(name));
    atoms.push(StyleAtom.ofStereotype('foo'), StyleAtom.ofStereotype('bar'));
    atoms.reverse();
    atoms.sort((a, b) => a.compareTo(b));
    const firstStereotype = atoms.findIndex((atom) => !atom.isName());
    expect(firstStereotype).toBe(SNAMES.length);
    expect(atoms.slice(firstStereotype).map((atom) => atom.toString())).toEqual(['.bar', '.foo']);
    expect(atoms[0]!.getSName()).toBe(SNAMES[0]);
  });
});
