/**
 * LevelConstraint — ported from upstream `style/parser/LevelConstraintTest.java`,
 * the truth table read off the pre-c9d62097ff5 `matchAllImpl`.
 * @see ~/git/plantuml/src/test/java/net/sourceforge/plantuml/style/parser/LevelConstraintTest.java
 */
import { describe, expect, it } from 'vitest';
import { LevelConstraint } from '../../../../src/core/style/LevelConstraint.js';

const { matches, of, none } = {
  matches: LevelConstraint.matches.bind(LevelConstraint),
  of: LevelConstraint.of.bind(LevelConstraint),
  none: LevelConstraint.none.bind(LevelConstraint),
};

describe('LevelConstraint (LevelConstraintTest.java)', () => {
  it('declaration with no level always passes the level test', () => {
    expect(matches(none(), of(0, false))).toBe(true);
    expect(matches(none(), of(41, false))).toBe(true);
    expect(matches(none(), none())).toBe(true);
  });

  it('non-starred declaration requires an exact level match', () => {
    const declaration = of(3, false);
    expect(matches(declaration, of(3, false))).toBe(true);
    expect(matches(declaration, of(2, false))).toBe(false);
    expect(matches(declaration, of(4, false))).toBe(false);
    expect(matches(declaration, none())).toBe(false);
  });

  it('starred declaration matches its level or any deeper one', () => {
    const declaration = of(2, true);
    expect(matches(declaration, of(1, false))).toBe(false);
    expect(matches(declaration, of(2, false))).toBe(true);
    expect(matches(declaration, of(3, false))).toBe(true);
    expect(matches(declaration, of(63, false))).toBe(true);
    expect(matches(declaration, none())).toBe(false);
  });

  it('starred query only matches starred declarations', () => {
    const starQuery = of(5, true);
    expect(matches(of(5, true), starQuery)).toBe(true);
    expect(matches(of(2, true), starQuery)).toBe(true);
    expect(matches(of(6, true), starQuery)).toBe(false);
    expect(matches(of(LevelConstraint.NO_LEVEL, true), starQuery)).toBe(true);
    expect(matches(of(5, false), starQuery)).toBe(false);
    expect(matches(none(), starQuery)).toBe(false);
  });

  it('non-starred query ignores whether the declaration is starred', () => {
    const query = of(5, false);
    expect(matches(of(5, false), query)).toBe(true);
    expect(matches(of(5, true), query)).toBe(true);
    expect(matches(none(), query)).toBe(true);
  });

  it('level 63 is accepted with no shift wraparound', () => {
    const declaration = of(63, true);
    expect(matches(declaration, of(63, false))).toBe(true);
    expect(matches(declaration, of(62, false))).toBe(false);
  });

  it('level out of range is rejected', () => {
    expect(() => of(64, false)).toThrow('depth level out of range (must be 0..63): 64');
    expect(() => of(-2, false)).toThrow('depth level out of range (must be 0..63): -2');
  });

  it('equals and hashCode are value based', () => {
    expect(of(4, true).equals(of(4, true))).toBe(true);
    expect(of(4, true).hashCode()).toBe(9);
    expect(of(4, true).equals(of(4, false))).toBe(false);
    expect(of(4, true).equals('x')).toBe(false);
  });

  it('none/NONE_STAR are shared, toString mirrors the selector (LevelConstraint.java:92-95,156-160)', () => {
    expect(of(LevelConstraint.NO_LEVEL, false)).toBe(none());
    expect(of(LevelConstraint.NO_LEVEL, true)).toBe(of(LevelConstraint.NO_LEVEL, true));
    expect(none().toString()).toBe('');
    expect(of(LevelConstraint.NO_LEVEL, true).toString()).toBe('*');
    expect(of(3, false).toString()).toBe('depth(3)');
    expect(of(3, true).toString()).toBe('depth(3)*');
    expect(of(3, true).getLevel()).toBe(3);
    expect(of(3, true).isStar()).toBe(true);
    expect(none().hasLevel()).toBe(false);
  });
});
