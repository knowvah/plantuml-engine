/**
 * What core's `SkinParam` answers without a `skinparam` line for the members most engines never reach. The engines'
 * copies threw `unported:` for them; the one class answers the Java's values (csp D4).
 */
import { expect } from 'vitest';
import { FontParam } from '../../src/core/abel/ISkinParam.js';
import type { HColorSimple } from '../../src/core/klimt/color/HColorSimple.js';
import { HorizontalAlignment } from '../../src/core/klimt/geom/HorizontalAlignment.js';
import { UStroke } from '../../src/core/klimt/UStroke.js';
import type { SkinParam } from '../../src/core/skin/SkinParam.js';

const paint = (color: object): unknown => (color as HColorSimple).asPaint();

/** @see SkinParam.java:325-331, 461-575, 751-758, 1007-1009, 1077-1081; FontParam.java:46-51 */
export function expectSkinParamDefaults(skinParam: SkinParam): void {
  expect(paint(skinParam.getFontHtmlColor(undefined, FontParam.TIMING))).toBe('#000000');
  const font = skinParam.getFont(undefined, false, FontParam.TIMING);
  expect([font.getSize(), font.getFontStack().getFullDefinition()]).toEqual([12, 'SansSerif']);
  expect(paint(skinParam.getHyperlinkColor())).toBe('#0000FF');
  expect(skinParam.useUnderlineForHyperlink()).toEqual(UStroke.simple());
  expect(skinParam.getDefaultTextAlignment(HorizontalAlignment.RIGHT)).toBe(HorizontalAlignment.RIGHT);
  expect(skinParam.strictUmlStyle()).toBe(false);
}
