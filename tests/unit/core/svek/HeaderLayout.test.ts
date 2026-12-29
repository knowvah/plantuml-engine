/**
 * `HeaderLayout`: where a class header puts its spot, its stereotype, its name and its generic.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/HeaderLayout.java:53-118
 */
import { describe, expect, it } from 'vitest';
import { XDimension2D } from '../../../../src/core/klimt/geom/XDimension2D.js';
import type { TextBlock } from '../../../../src/core/klimt/shape/TextBlock.js';
import { URectangle } from '../../../../src/core/klimt/shape/URectangle.js';
import { HeaderLayout } from '../../../../src/core/svek/HeaderLayout.js';
import { drawnAt, testStringBounder } from '../../../helpers/legacy-leaf-images.js';
import { tagsOf } from '../../../helpers/svg-tags.js';

const SB = testStringBounder();

/** A block of a fixed size that draws itself as a rectangle, so its place shows. */
function block(width: number, height: number): TextBlock {
  return {
    calculateDimension: () => new XDimension2D(width, height),
    drawU: (ug) => ug.draw(URectangle.build(width, height)),
  };
}

const CIRCLE = block(30, 32);
const STEREO = block(20, 14);
const NAME = block(40, 16);
const GENERIC = block(10, 14);

/** Each drawn block's `[x, y, width]`, in drawing order. */
function placesOf(layout: HeaderLayout, width: number, height: number): number[][] {
  const svg = drawnAt(0, 0, (ug) => layout.drawU(ug, width, height));
  return tagsOf(svg, 'rect').map((rect) => [Number(rect.x), Number(rect.y), Number(rect.width)]);
}

describe('HeaderLayout', () => {
  it('is as wide as the spot, the wider of stereotype and name, and the generic (HeaderLayout.java:68-79)', () => {
    const dim = new HeaderLayout(CIRCLE, STEREO, NAME, GENERIC).getDimension(SB);

    expect([dim.getWidth(), dim.getHeight()]).toEqual([30 + 40 + 10, 14 + 16 + 10]);
  });

  it('is as tall as its tallest part: the spot, the texts plus 10, or the generic', () => {
    expect(new HeaderLayout(block(30, 50), STEREO, NAME, GENERIC).getDimension(SB).getHeight()).toBe(50);
    expect(new HeaderLayout(CIRCLE, STEREO, NAME, block(10, 60)).getDimension(SB).getHeight()).toBe(60);
  });

  it('takes a missing part as an empty block (HeaderLayout.java:61-66)', () => {
    const dim = new HeaderLayout(undefined, undefined, NAME, undefined).getDimension(SB);

    expect([dim.getWidth(), dim.getHeight()]).toEqual([40, 26]);
  });

  it('draws the parts side by side in exactly its own width', () => {
    // No width to spare: h1 and h2 are 0 (HeaderLayout.java:90-94).
    expect(placesOf(new HeaderLayout(CIRCLE, STEREO, NAME, GENERIC), 80, 40)).toEqual([
      [0, 4, 30],
      [40, 5, 20],
      [30, 19, 40],
      [74, -4, 10],
    ]);
  });

  it('shares spare width between the two sides, a tenth of it between spot and name', () => {
    // 20 to spare: h2 = min(30 / 4, 20 * 0.1) = 2 and h1 = (20 - 2) / 2 = 9.
    expect(placesOf(new HeaderLayout(CIRCLE, STEREO, NAME, undefined), 90, 40)).toEqual([
      [9, 4, 30],
      [51, 5, 20],
      [41, 19, 40],
    ]);
  });

  it('caps the gap between spot and name at a quarter of the spot', () => {
    // 130 to spare: h2 = min(7.5, 13) = 7.5 and h1 = 61.25.
    expect(placesOf(new HeaderLayout(CIRCLE, undefined, NAME, undefined), 200, 40).map((place) => place[0])).toEqual([
      61.25, 98.75,
    ]);
  });

  it('gives no spare width when it is drawn narrower than it is', () => {
    expect(placesOf(new HeaderLayout(CIRCLE, undefined, NAME, undefined), 50, 40).map((place) => place[0])).toEqual([
      0, 30,
    ]);
  });
});
