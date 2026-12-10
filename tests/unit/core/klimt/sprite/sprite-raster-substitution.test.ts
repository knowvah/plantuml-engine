/**
 * `spriteToRgba` substitutes a missing or transparent colour as `SpriteMonochrome.toUImage` does
 * (SpriteMonochrome.java:181-185): the back colour becomes white, the font colour black.
 */
import { describe, expect, it } from 'vitest';
import { spriteToRgba, type SpriteLike } from '../../../../../src/core/klimt/sprite/sprite-raster.js';

/** gray 15 of 15: the sprite's darkest level, so its pixel is fully the font colour; gray 1 ramps the alpha. */
const SPRITE: SpriteLike = { width: 2, height: 1, grayLevels: 16, pixelAt: (x) => [15, 1][x]! };
const FONT_PIXEL = 0;
const BACK_BLEND_PIXEL = 1;
const BYTES = 4;

const pixel = (rgba: Uint8Array, index: number): number[] =>
  Array.from(rgba.subarray(index * BYTES, (index + 1) * BYTES));

describe('spriteToRgba colour substitution', () => {
  it.each(['transparent', 'background'])('a %s back colour is white', (back) => {
    const explicitWhite = spriteToRgba(SPRITE, '#000000', '#ffffff').rgba;
    const { rgba } = spriteToRgba(SPRITE, '#000000', back);
    expect(pixel(rgba, BACK_BLEND_PIXEL)).toEqual([238, 238, 238, 68]);
    expect(rgba).toEqual(explicitWhite);
  });

  it.each(['transparent', 'background'])('a %s font colour is black', (font) => {
    const { rgba } = spriteToRgba(SPRITE, font, '#ffffff');
    expect(pixel(rgba, FONT_PIXEL)).toEqual([0, 0, 0, 255]);
    expect(rgba).toEqual(spriteToRgba(SPRITE, '#000000', '#ffffff').rgba);
  });

  it('keeps an opaque colour as given', () => {
    const { rgba } = spriteToRgba(SPRITE, '#ff0000', '#ffffff');
    expect(pixel(rgba, FONT_PIXEL)).toEqual([255, 0, 0, 255]);
  });
});
