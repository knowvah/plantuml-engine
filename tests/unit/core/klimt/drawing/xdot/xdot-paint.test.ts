import { describe, expect, it } from 'vitest';
import { ColorMapper } from '../../../../../../src/core/klimt/color/ColorMapper.js';
import {
  linearGradient,
  placeGradient,
  slants,
  twoColorGradient,
  xdotColor,
  XDOT_TRANSPARENT,
} from '../../../../../../src/core/klimt/drawing/xdot/xdot-paint.js';
import type { LinearGradientPaint } from '../../../../../../src/core/paint.js';
import { BLUE, RED } from '../../../../../helpers/xdot-graph.js';

const BOX = { x: 10, y: 20, width: 100, height: 40 };
const SQUARE = { x: 0, y: 0, width: 50, height: 50 };

describe('xdotColor', () => {
  it.each([
    ['#FF0000', RED],
    ['#F00', RED],
    ['red', RED],
    ['black', '#000000'],
    ['#FF000080', '#ff000080'],
    ['transparent', XDOT_TRANSPARENT],
  ])('writes %s as %s', (svgColor, hex) => {
    expect(xdotColor(svgColor)).toBe(hex);
  });

  it.each(['nosuchcolor', '', 'url(#g1)'])('has no hex for %j', (svgColor) => {
    expect(xdotColor(svgColor)).toBeUndefined();
  });
});

describe('twoColorGradient', () => {
  it.each([
    ['|', [0, 0.5, 1, 0.5]],
    ['-', [0.5, 0, 0.5, 1]],
    ['\\', [0, 1, 1, 0]],
    ['/', [0, 0, 1, 1]],
  ])('policy %s runs along %j of the box', (policy, vector) => {
    const gradient = twoColorGradient('#FF0000', '#0000FF', policy);
    expect([gradient.x1, gradient.y1, gradient.x2, gradient.y2]).toEqual(vector);
    expect(gradient.userSpaceOnUse).toBe(false);
    expect(gradient.stops).toEqual([
      { at: 0, color: '#FF0000' },
      { at: 1, color: '#0000FF' },
    ]);
  });
});

describe('linearGradient', () => {
  const PAINT: LinearGradientPaint = {
    color1: '#FF0000',
    color2: '#0000FF',
    policy: '|',
    x1: 0,
    y1: 0,
    x2: 1,
    y2: 0,
    userSpaceOnUse: false,
    spreadMethod: 'PAD',
    stops: [
      { offset: 0, color: '#FF0000', opacity: 1 },
      { offset: 0.25, color: '#00FF00', opacity: 0.5 },
      { offset: 1, color: '#0000FF80', opacity: 0.5 },
    ],
  };

  it('keeps every stop, and writes an opacity as the alpha of the colour', () => {
    const gradient = linearGradient(PAINT, ColorMapper.IDENTITY);
    expect(gradient.stops).toEqual([
      { at: 0, color: RED },
      // Half opaque: 0.5 * 255 rounds to 128, hex 80.
      { at: 0.25, color: '#00ff0080' },
      // The colour's own alpha 0x80 (128/255) times the stop's 0.5: 64, hex 40.
      { at: 1, color: '#0000ff40' },
    ]);
    expect([gradient.x1, gradient.y1, gradient.x2, gradient.y2]).toEqual([0, 0, 1, 0]);
  });

  it('maps the colours as the SVG backend maps them', () => {
    const gradient = linearGradient(PAINT, ColorMapper.MONOCHROME);
    // Pure red is not grey; a monochrome picture has equal red, green and blue.
    const first = gradient.stops[0]!.color;
    expect(first.slice(1, 3)).toBe(first.slice(3, 5));
    expect(first.slice(3, 5)).toBe(first.slice(5, 7));
  });
});

describe('placeGradient', () => {
  it('turns shares of the box into page coordinates', () => {
    const placed = placeGradient(twoColorGradient(RED, BLUE, '|'), BOX);
    expect(placed).toEqual({
      x0: 10,
      y0: 40,
      x1: 110,
      y1: 40,
      stops: [
        { at: 0, color: RED },
        { at: 1, color: BLUE },
      ],
    });
  });

  it('leaves a vector that is already in page coordinates', () => {
    const gradient = { x1: 1, y1: 2, x2: 3, y2: 4, userSpaceOnUse: true, stops: [] };
    expect(placeGradient(gradient, BOX)).toEqual({ x0: 1, y0: 2, x1: 3, y1: 4, stops: [] });
  });
});

describe('slants', () => {
  it('is true for a slanted gradient on a box that is not square', () => {
    expect(slants(twoColorGradient(RED, BLUE, '/'), BOX)).toBe(true);
    expect(slants(twoColorGradient(RED, BLUE, '\\'), BOX)).toBe(true);
  });

  it('is false when xdot draws the same picture', () => {
    expect(slants(twoColorGradient(RED, BLUE, '/'), SQUARE)).toBe(false);
    expect(slants(twoColorGradient(RED, BLUE, '|'), BOX)).toBe(false);
    expect(slants(twoColorGradient(RED, BLUE, '-'), BOX)).toBe(false);
    expect(slants({ x1: 0, y1: 0, x2: 9, y2: 9, userSpaceOnUse: true, stops: [] }, BOX)).toBe(false);
  });
});
