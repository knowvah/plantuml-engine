/**
 * The raw parser model of c9d62097ff5/96380842043: PrioritizedValue,
 * RawSelector, RawStyleRule, RawStyleSheet, StyleParsingException. Each case
 * is read off the Java method it names.
 */
import { describe, expect, it } from 'vitest';
import { PrioritizedValue } from '../../../../../src/core/style/parser/PrioritizedValue.js';
import { RawSelector } from '../../../../../src/core/style/parser/RawSelector.js';
import { RawStyleRule } from '../../../../../src/core/style/parser/RawStyleRule.js';
import { RawStyleSheet } from '../../../../../src/core/style/parser/RawStyleSheet.js';
import { StyleParsingException } from '../../../../../src/core/style/parser/StyleParsingException.js';

describe('PrioritizedValue (PrioritizedValue.java)', () => {
  const light = (v: string, p: number): PrioritizedValue => PrioritizedValue.light(v, p);
  const dark = (v: string, p: number): PrioritizedValue => PrioritizedValue.dark(v, p);

  it('light/dark factories and getters (java:67-96)', () => {
    expect(light('red', 3).getLight()).toBe('red');
    expect(light('red', 3).getDark()).toBeUndefined();
    expect(dark('blue', 4).getValue()).toBe('blue');
    expect(light('red', 3).getValue()).toBe('red');
    expect(dark('blue', 4).getPriority()).toBe(4);
  });

  it('mergeWith undefined returns this (java:113-114)', () => {
    const v = light('red', 1);
    expect(v.mergeWith(undefined)).toBe(v);
  });

  it('same kind: strictly higher priority wins, existing on a tie (java:116-117)', () => {
    const a = light('red', 2);
    const b = light('blue', 1);
    expect(a.mergeWith(b)).toBe(a);
    expect(b.mergeWith(a)).toBe(a);
    const tie = light('green', 2);
    expect(tie.mergeWith(a)).toBe(a);
    expect(dark('x', 5).mergeWith(dark('y', 5)).toString()).toBe('null/y (5)');
  });

  it('light-only with dark-only combine at the light priority (java:119-123)', () => {
    expect(light('red', 2).mergeWith(dark('blue', 9)).toString()).toBe('red/blue (2)');
    expect(dark('blue', 9).mergeWith(light('red', 2)).toString()).toBe('red/blue (2)');
  });

  it('a combined value against a single one: higher priority wins (java:116,125)', () => {
    const combined = light('red', 2).mergeWith(dark('blue', 9));
    expect(light('green', 3).mergeWith(combined).toString()).toBe('green/null (3)');
    expect(light('green', 1).mergeWith(combined)).toBe(combined);
  });

  it('shiftPriority adds delta; toString prints null halves (java:133-140)', () => {
    expect(light('red', 2).shiftPriority(100).toString()).toBe('red/null (102)');
  });
});

describe('RawSelector (RawSelector.java)', () => {
  it('classify: a leading dot is a stereotype (java:77-78)', () => {
    const s = RawSelector.classify('.Foo');
    expect(s.getKind()).toBe('STEREOTYPE');
    expect(s.canonicalOtherKey()).toBe('foo');
    expect(s.getSName()).toBeUndefined();
  });

  it('classify: depth(n) with an int inside is DEPTH (java:80-87)', () => {
    const s = RawSelector.classify('depth( 2 )');
    expect(s.getKind()).toBe('DEPTH');
    expect(s.getDepth()).toBe(2);
    expect(s.canonicalOtherKey()).toBe('depth(2)');
  });

  it('classify: depth(x) without an int falls through to UNKNOWN (java:84-86)', () => {
    const s = RawSelector.classify('depth(x)');
    expect(s.getKind()).toBe('UNKNOWN');
    expect(s.canonicalOtherKey()).toBe('depth(x)');
  });

  it('classify: an SName (case-insensitive, underscores dropped) is NAME (java:89-93)', () => {
    const s = RawSelector.classify('SequenceDiagram');
    expect(s.getKind()).toBe('NAME');
    expect(s.getSName()).toBe('sequenceDiagram');
    expect(s.getRaw()).toBe('SequenceDiagram');
    expect(RawSelector.classify('class').getSName()).toBe('class_');
    expect(() => s.canonicalOtherKey()).toThrow('Not applicable to NAME');
  });

  it('classify: anything else is UNKNOWN, keyed lower-case (java:90-91,126-127)', () => {
    const s = RawSelector.classify('Nonsense');
    expect(s.getKind()).toBe('UNKNOWN');
    expect(s.canonicalOtherKey()).toBe('nonsense');
    expect(s.getDepth()).toBe(-1);
    expect(s.toString()).toBe('Nonsense');
  });
});

describe('RawStyleRule / RawStyleSheet (RawStyleRule.java, RawStyleSheet.java)', () => {
  it('forSelectors keeps selectors, star, properties in file order and children (java:72-142)', () => {
    const rule = RawStyleRule.forSelectors([RawSelector.classify('node'), RawSelector.classify('.foo')], true);
    rule.putProperty('FontSize', '12');
    rule.putProperty('BackGroundColor', 'red');
    rule.putProperty('FontSize', '14');
    const child = RawStyleRule.forSelectors([RawSelector.classify('arrow')], false);
    child.putProperty('LineColor', 'blue');
    rule.addChild(child);
    expect(rule.isMediaBlock()).toBe(false);
    expect(rule.getMediaCondition()).toBeUndefined();
    expect(rule.isStar()).toBe(true);
    expect([...rule.getProperties()]).toEqual([
      ['FontSize', '14'],
      ['BackGroundColor', 'red'],
    ]);
    expect(rule.getChildren()).toEqual([child]);
    expect(rule.toString()).toBe(
      '[node, .foo] * {\n  FontSize = 14\n  BackGroundColor = red\n  [arrow] {\n    LineColor = blue\n  }\n}\n',
    );
  });

  it('forMedia has no selectors and prints @condition (java:76-79,127-128)', () => {
    const media = RawStyleRule.forMedia('media (prefers-color-scheme:dark)');
    expect(media.isMediaBlock()).toBe(true);
    expect(media.getSelectors()).toEqual([]);
    expect(media.isStar()).toBe(false);
    expect(media.toString()).toBe('@media (prefers-color-scheme:dark) {\n}\n');
  });

  it('RawStyleSheet holds variables and rules; toString prints both (java:55-79)', () => {
    const rule = RawStyleRule.forSelectors([RawSelector.classify('root')], false);
    const sheet = new RawStyleSheet(new Map([['bg', 'white']]), [rule]);
    expect(sheet.getVariables().get('bg')).toBe('white');
    expect(sheet.getRules()).toEqual([rule]);
    expect(sheet.toString()).toBe('variables={bg=white}\n[root] {\n}\n');
  });
});

describe('StyleParsingException (StyleParsingException.java, 96380842043)', () => {
  it('carries the 0-based line; -1 without one (java:42-57)', () => {
    expect(new StyleParsingException('x', 3).getLine()).toBe(3);
    expect(new StyleParsingException('x').getLine()).toBe(-1);
    expect(new StyleParsingException('Unexpected', 0).message).toBe('Unexpected');
    expect(new StyleParsingException('x')).toBeInstanceOf(Error);
  });
});
