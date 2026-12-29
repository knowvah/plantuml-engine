/**
 * A2s F-G mechanism A13: `skinparam classAttributeIconSize 0` disables the
 * per-member visibility ICON and instead keeps the visibility CHARACTER in
 * the member's display text (fixtures zakufi-53-sofe736, camiba-14-java616).
 *
 * Upstream chain:
 *  - `SkinParam#classAttributeIconSize()` = `getAsInt("classAttributeIconSize",
 *    10)` (@see ~/git/plantuml/.../skin/SkinParam.java:554-556).
 *  - `MethodsOrFieldsArea#hasSmallIcon()` returns false outright when the
 *    size is 0 (@see ~/git/plantuml/.../cucadiagram/MethodsOrFieldsArea
 *    .java:125-127) -- no icon column is reserved.
 *  - `MethodsOrFieldsArea#createTextBlock`: `withVisibilityChar =
 *    classAttributeIconSize() == 0`; `m.getDisplay(true)` prepends the
 *    member's OWN visibility char (only when one was explicit -- a
 *    modifier-less member gets no char, Member.java:161-178), and a leading
 *    `#` is tilde-escaped via `CharHidder.addTileAtBegin` so the creole
 *    layer renders it as one literal `#` glyph
 *    (@see ~/git/plantuml/.../cucadiagram/MethodsOrFieldsArea.java:244-246,
 *    @see ~/git/plantuml/.../utils/CharHidder.java:41-43). This port's
 *    member-creole layer has no `~`-escape pass (CharHidder.hide is
 *    deliberately unported, StripeSimple.ts doc), and a bare leading `#` is
 *    not creole markup there -- so prepending the plain char reproduces the
 *    SAME observable one-`#`-glyph result.
 *
 * Jar-exact hand-check (WidthTableMeasurer): zakufi classe1 golden width =
 * 1.165625in = 83.925px -- rows measured WITH the char kept and NO
 * 14px icon zone; the pre-A13 (default) width 89.7px must stay
 * byte-identical when the skinparam is absent.
 */
import { describe, it, expect } from 'vitest';
import { defaultTheme } from '../../../src/core/theme.js';
import { resolveSkinparam } from '../../../src/core/skinparam.js';

describe('A13: skinparam classAttributeIconSize plumbing', () => {
  it('maps classattributeiconsize to theme.classAttributeIconSize (0 IS meaningful)', () => {
    const zero = resolveSkinparam(new Map([['classattributeiconsize', '0']]), defaultTheme);
    expect(zero.theme.classAttributeIconSize).toBe(0);
    expect(zero.unknown).toEqual([]);
    const ten = resolveSkinparam(new Map([['classattributeiconsize', '10']]), defaultTheme);
    expect(ten.theme.classAttributeIconSize).toBe(10);
  });

  it('is absent from the default theme (upstream default 10 = icons on)', () => {
    expect(defaultTheme.classAttributeIconSize).toBeUndefined();
  });
});
