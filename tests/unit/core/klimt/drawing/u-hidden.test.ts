/**
 * `UHidden`: what a hidden shape leaves on each backend. The SVG backend runs its drivers for a hidden shape
 * (`UGraphicSvg.java:103-116`), and `SvgGraphics` defines the shadow filter and counts the extent before it skips the
 * element (`SvgGraphics.java:654-668`); a comment is written before the hidden test (`AbstractUGraphic.java:199-202`);
 * `LimitFinder` accepts the change and measures the shape in full (`LimitFinder.java:76-83`).
 */
import { describe, expect, it } from 'vitest';
import { LimitFinder } from '../../../../../src/core/klimt/drawing/LimitFinder.js';
import { UComment } from '../../../../../src/core/klimt/shape/UComment.js';
import { UHidden } from '../../../../../src/core/klimt/shape/UHidden.js';
import { UPolygon } from '../../../../../src/core/klimt/shape/UPolygon.js';
import { URectangle } from '../../../../../src/core/klimt/shape/URectangle.js';
import type { UGraphic } from '../../../../../src/core/klimt/UGraphic.js';
import { UTranslate } from '../../../../../src/core/klimt/UTranslate.js';
import { newSvgGraphic, testStringBounder } from '../../../../helpers/legacy-leaf-images.js';

function shadowedDiamond(): UPolygon {
  const diamond = new UPolygon();
  for (const [x, y] of [
    [12, 0],
    [24, 12],
    [12, 24],
    [0, 12],
  ] as const)
    diamond.addPoint(x, y);
  diamond.setDeltaShadow(4);
  return diamond;
}

/** The document `draw` leaves on a fresh SVG graphic. */
function svgOf(draw: (ug: UGraphic) => void): string {
  const ug = newSvgGraphic();
  draw(ug);
  return ug.getSvgString();
}

describe('UHidden on the SVG backend', () => {
  it('a hidden shadowed shape defines the filter and draws no element', () => {
    const shown = svgOf((ug) => ug.draw(shadowedDiamond()));
    const hidden = svgOf((ug) => ug.apply(UHidden.HIDDEN).draw(shadowedDiamond()));

    expect([shown.includes('<filter '), shown.includes('<polygon ')]).toEqual([true, true]);
    expect([hidden.includes('<filter '), hidden.includes('<polygon ')]).toEqual([true, false]);
  });

  it('a hidden shape without a shadow leaves nothing, and its comment stays', () => {
    const hidden = svgOf((ug) => {
      const target = ug.apply(UHidden.HIDDEN);
      target.draw(new UComment('entity X'));
      target.draw(URectangle.build(10, 10));
    });
    expect([hidden.includes('<!--entity X-->'), hidden.includes('<rect '), hidden.includes('<filter ')]).toEqual([
      true,
      false,
      false,
    ]);
  });

  it('NORMAL_SHOWN shows again, and the flag does not leak to the graphic it was applied on', () => {
    const svg = svgOf((ug) => {
      const hidden = ug.apply(UHidden.HIDDEN);
      hidden.apply(UHidden.NORMAL_SHOWN).draw(URectangle.build(10, 10));
      hidden.draw(URectangle.build(20, 20));
      ug.draw(URectangle.build(30, 30));
    });
    expect([...svg.matchAll(/<rect [^>]*width="(\d+)"/g)].map((m) => m[1])).toEqual(['10', '30']);
  });
});

describe('UHidden on LimitFinder', () => {
  it('measures a hidden shape in full', () => {
    const finder = LimitFinder.create(testStringBounder(), false);
    finder.apply(UHidden.HIDDEN).apply(new UTranslate(5, 7)).draw(URectangle.build(10, 20));
    expect([finder.getMinX(), finder.getMinY(), finder.getMaxX(), finder.getMaxY()]).toEqual([4, 6, 14, 26]);
  });
});
