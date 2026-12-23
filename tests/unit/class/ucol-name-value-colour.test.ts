/**
 * ucol T2b (issue #145, M2): a `name:value` colour part puts `set.getColorOrNull(value)` under its key
 * (`Colors.java:105-113`). A null is still a `map.put`, so an unresolvable value leaves the key unset AND clears an
 * earlier value for it. The link's trailing colour is one `ColorParser.simpleColor(ColorType.LINE)` capture after ENT2
 * (`CommandLinkClass.java:160,173-175`), so `#line:red` is never split into a colour and a label.
 */
import { describe, it, expect } from 'vitest';

import { parseDeclarationColors } from '../../../src/diagrams/class/class-declaration-extractors.js';
import { ColorType } from '../../../src/core/abel/ColorType.js';
import { HColorSet } from '../../../src/core/klimt/color/HColorSet.js';
import { parsedLink } from '../../helpers/class-link-view.js';
import { resolveBareOrBackColor } from '../../../src/core/color-override.js';

describe('class declaration name:value parts (M2)', () => {
  it('an unresolvable line value is unset', () => {
    expect(parseDeclarationColors('#line:zzblue')).toEqual({});
  });

  it('a later null replaces an earlier value (Colors.java:113)', () => {
    expect(parseDeclarationColors('#line:red;line:zzblue')).toEqual({});
    expect(parseDeclarationColors('#line:red;text:zzblue')).toEqual({ line: 'red' });
  });

  it('a resolvable value keeps its stored form', () => {
    expect(parseDeclarationColors('#line:red;text:blue')).toEqual({ line: 'red', text: 'blue' });
    expect(parseDeclarationColors('#line.dashed:green')).toEqual({ line: 'green', lineStyle: 'dashed' });
  });

  it('an unresolvable back value is unset and clears an earlier back', () => {
    expect(resolveBareOrBackColor('#back:zzblue')).toBeUndefined();
    expect(resolveBareOrBackColor('#pink;back:zzblue')).toBeUndefined();
    expect(resolveBareOrBackColor('#back:blue;text:red')).toBe('blue');
  });
});

describe('class link trailing colour (M2 + grammar)', () => {
  it.each([
    ['#line:red', 'red', undefined, undefined],
    ['#line:zzblue', undefined, undefined, undefined],
    ['#red;text:blue : hello', 'red', 'blue', 'hello'],
    ['#red;line:zzblue', undefined, undefined, undefined],
    ['#line:red;text:zzblue', 'red', undefined, undefined],
  ] as const)('%s: line %s, text %s, label %s', (tail, line, text, label) => {
    const { link, view } = parsedLink(`A --> B ${tail}`);
    const colors = link.getColors();
    const color = (name: string | undefined): unknown => name && HColorSet.instance().getColor(name);
    expect(colors.getColor(ColorType.ARROW, ColorType.LINE)).toEqual(color(line));
    expect(colors.getColor(ColorType.TEXT)).toEqual(color(text));
    expect(view.label).toBe(label);
  });
});
