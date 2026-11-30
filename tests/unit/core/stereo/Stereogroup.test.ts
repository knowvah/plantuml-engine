/**
 * Stereogroup (sie T17), against `stereo/Stereogroup.java` and `Colors#applyStyle` (Colors.java:221-236).
 */
import { describe, expect, it } from 'vitest';
import { ColorType } from '../../../../src/core/abel/ColorType.js';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import { HColorSet } from '../../../../src/core/klimt/color/HColorSet.js';
import { HColorSimple } from '../../../../src/core/klimt/color/HColorSimple.js';
import { Stereogroup } from '../../../../src/core/stereo/Stereogroup.js';
import { GUILLEMET_NONE } from '../../../../src/core/stereo/StereotypeDecoration.js';

const SET = HColorSet.instance();
/** `HColorSimple#toString` of a colour (typed `object` by `abel/Colors`). */
function hex(c: object | undefined): string | undefined {
  if (c === undefined) return undefined;
  if (c instanceof HColorSimple) return c.toString();
  throw new Error('not an HColorSimple');
}
const color = (name: string): string | undefined => hex(SET.getColorOrNull(name));
const inner = (group: string): Record<string, string | undefined> => {
  const colors = Stereogroup.build(group).getInnerColors(SET);
  const read = (type: ColorType): string | undefined => hex(colors.getColor(type));
  return {
    back: read(ColorType.BACK),
    line: read(ColorType.LINE),
    text: read(ColorType.TEXT),
    arrow: read(ColorType.ARROW),
  };
};

describe('Stereogroup', () => {
  it('keeps every label of several groups, trimmed, in order (Stereogroup.java:140-150)', () => {
    expect(Stereogroup.build('<<A>> << B >><<c>>').getLabels()).toEqual(['A', 'B', 'c']);
    expect(Stereogroup.NONE.getLabels()).toEqual([]);
    expect(Stereogroup.NONE.isEmpty()).toBe(true);
    expect(Stereogroup.NONE.buildStereotype()).toBeUndefined();
    expect(Stereogroup.build('<<A>><<B>>').buildStereotype()?.getLabels(GUILLEMET_NONE)).toEqual(['A', 'B']);
  });

  it('an inner Prop:value; list goes through the style parser; an unset LineColor is ValueNull black (#245)', () => {
    expect(inner('<<FontColor:red;BackGroundColor:blue;>>')).toEqual({
      back: color('blue'),
      line: color('black'),
      text: color('red'),
      arrow: color('black'),
    });
  });

  it('#back, ##line and ###text labels (Stereogroup.java:166-187)', () => {
    expect(inner('<<#pink>><<##blue>><<###red>>')).toEqual({
      back: color('pink'),
      line: color('blue'),
      text: color('red'),
      arrow: undefined,
    });
  });

  it('a ##[style] prefix sets the legacy stroke; an inner list the parser rejects is ignored', () => {
    const colors = Stereogroup.build('<<##[dashed]green>>').getInnerColors(SET);
    expect(hex(colors.getColor(ColorType.LINE))).toBe(color('green'));
    expect(colors.getLineStyle()?.toString()).toContain('DASHED');
    expect(inner('<<LineThickness:abc;>>')).toEqual({
      back: undefined,
      line: undefined,
      text: undefined,
      arrow: undefined,
    });
  });

  it('<<##>> is a StringIndexOutOfBoundsException, as label.charAt(0) upstream (java:175)', () => {
    expect(() => Stereogroup.build('<<##>>').getInnerColors(SET)).toThrow('StringIndexOutOfBoundsException');
  });

  it('getBoxStyle: the first label naming a box style; getLeafType: the first label only', () => {
    expect(Stereogroup.build('<<foo>><<send-signal>><<input>>').getBoxStyle()).toBe('sendSignal');
    expect(Stereogroup.build('<<foo>>').getBoxStyle()).toBe('plain');
    expect(Stereogroup.build('<<Choice>>').getLeafType()).toBe(LeafType.STATE_CHOICE);
    expect(Stereogroup.build('<<history*>>').getLeafType()).toBe(LeafType.DEEP_HISTORY);
    expect(Stereogroup.build('<<foo>><<end>>').getLeafType()).toBeUndefined();
  });
});

/** Ported from upstream `stereo/StereogroupTest.java`. */
describe('StereogroupTest', () => {
  it.each([
    ['<<foo>>', ['foo']],
    ['<<foo>> <<dummy>>', ['foo', 'dummy']],
    ['<<alpha>> <<beta>> <<gamma>>', ['alpha', 'beta', 'gamma']],
    ['<<foo>><<bar>>', ['foo', 'bar']],
    ['<<hello world>>', ['hello world']],
  ])('getLabels(%j) is %j', (group, labels) => {
    expect(Stereogroup.build(group).getLabels()).toEqual(labels);
  });

  it('getLabels of a null definition is empty', () => {
    expect(Stereogroup.build(undefined).getLabels()).toEqual([]);
  });

  it('getInnerColors reads a semicolon-separated property list, spaces around `:` and `;` included', () => {
    const colors = Stereogroup.build('<<FontColor : red ; BackGroundColor:blue;>>').getInnerColors(SET);
    expect(hex(colors.getColor(ColorType.TEXT))).toBe(color('red'));
    expect(hex(colors.getColor(ColorType.BACK))).toBe(color('blue'));
  });
});
