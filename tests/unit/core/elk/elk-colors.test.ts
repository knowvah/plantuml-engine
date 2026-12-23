/** What the ELK drawing reads off `Colors` (`MyElkEdge.java:161-167`, `MyElkCluster.java:114`). */
import { describe, expect, it } from 'vitest';
import { Colors } from '../../../../src/core/abel/Colors.js';
import { ColorType } from '../../../../src/core/abel/ColorType.js';
import { elkColorsOf } from '../../../../src/core/elk/elk-colors.js';
import { HColorSet } from '../../../../src/core/klimt/color/HColorSet.js';

describe('elkColorsOf', () => {
  it('answers null where the element names nothing', () => {
    const colors = elkColorsOf(Colors.empty());
    expect(colors.getColor(ColorType.ARROW, ColorType.LINE)).toBeNull();
    expect(colors.getSpecificLineStroke()).toBeNull();
  });

  it('answers the colour the drawing paints with, the first key before the second', () => {
    const set = HColorSet.instance();
    const line = Colors.empty().add(ColorType.LINE, set.getColorOrWhite('red'));
    expect(elkColorsOf(line).getColor(ColorType.ARROW, ColorType.LINE)).toBe('#FF0000');
    const both = line.add(ColorType.ARROW, set.getColorOrWhite('#blue'));
    expect(elkColorsOf(both).getColor(ColorType.ARROW, ColorType.LINE)).toBe('#0000FF');
  });

  it('answers the stroke a legacy line style names', () => {
    const bold = elkColorsOf(Colors.empty().addLegacyStroke('bold')).getSpecificLineStroke();
    expect(bold?.getThickness()).toBe(2);
  });
});
