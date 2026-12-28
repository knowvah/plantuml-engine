/**
 * Paint for the xdot backend (ADR-004, #419): colours as hex, and the two gradients of the SVG backend as the
 * one linear gradient xdot has. Upstream PlantUML has no xdot output; each rule names the SVG code it follows.
 */
import type { LinearGradientPaint } from '../../../paint.js';
import type { XdotGradientStop, XdotLinearGradient } from '../../../xdot/xdot-types.js';
import type { ColorMapper } from '../../color/ColorMapper.js';
import { resolveColorToSvgHex } from '../../color/HColorSet.js';
import { gradientVector } from '../svg/svg-seed.js';
import { stopXColor, toHexRGB } from '../svg/svg-linear-gradient.js';
import type { Box } from './xdot-geometry.js';

/** Fully transparent: the pen of a shape that is filled and not stroked, and the colour of text filled with `none`. */
export const XDOT_TRANSPARENT = '#00000000';

const HEX_COLOR = /^#[0-9a-f]{6}(?:[0-9a-f]{2})?$/i;
const PERCENT = 100;
const MAX_ALPHA = 255;
/** `SvgGraphics` writes `stop-opacity` only below this (`svg-linear-gradient.ts` `OPACITY_EMIT_BELOW`). */
const OPAQUE_FROM = 0.9999;

/** A colour as the SVG backend holds it, written as `#rrggbb` or `#rrggbbaa`. Undefined when it names no colour. */
export function xdotColor(svgColor: string): string | undefined {
  const hex = resolveColorToSvgHex(svgColor);
  return HEX_COLOR.test(hex) ? hex.toLowerCase() : undefined;
}

/** A gradient before it is placed on a shape. */
export interface XdotGradientFill {
  /** The vector: fractions of the shape's box, or page coordinates when `userSpaceOnUse`. */
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly userSpaceOnUse: boolean;
  readonly stops: readonly XdotGradientStop[];
}

const fraction = (percent: string): number => Number.parseFloat(percent) / PERCENT;

/**
 * The gradient of `SvgGraphics#createSvgGradient(color1, color2, policy)`: two stops, and a direction that
 * the policy character picks (`svg-seed.ts` `gradientVector`).
 */
export function twoColorGradient(color1: string, color2: string, policy: string): XdotGradientFill {
  const vector = gradientVector(policy);
  return {
    x1: fraction(vector.x1),
    y1: fraction(vector.y1),
    x2: fraction(vector.x2),
    y2: fraction(vector.y2),
    userSpaceOnUse: false,
    stops: [
      { at: 0, color: color1 },
      { at: 1, color: color2 },
    ],
  };
}

/** `#RRGGBB` with the opacity as a fourth pair, left out when the stop is opaque. */
function withOpacity(rgb: string, opacity: number): string {
  if (opacity >= OPAQUE_FROM) return rgb.toLowerCase();
  const alpha = Math.round(Math.max(0, opacity) * MAX_ALPHA);
  return `${rgb}${alpha.toString(16).padStart(2, '0')}`.toLowerCase();
}

/**
 * The gradient of `SvgGraphics#createSvgLinearGradient`: any number of stops, each colour mapped and its
 * opacity multiplied in as `createStopElement` does (`svg-linear-gradient.ts`).
 */
export function linearGradient(gr: LinearGradientPaint, mapper: ColorMapper): XdotGradientFill {
  return {
    x1: gr.x1,
    y1: gr.y1,
    x2: gr.x2,
    y2: gr.y2,
    userSpaceOnUse: gr.userSpaceOnUse,
    stops: gr.stops.map((stop) => {
      const color = stopXColor(stop.color, mapper);
      return { at: stop.offset, color: withOpacity(toHexRGB(color), (color.a / MAX_ALPHA) * stop.opacity) };
    }),
  };
}

/** The gradient on a shape whose outline fills `box`: xdot states the vector in page coordinates. */
export function placeGradient(gradient: XdotGradientFill, box: Box): XdotLinearGradient {
  const { stops } = gradient;
  if (gradient.userSpaceOnUse) {
    return { x0: gradient.x1, y0: gradient.y1, x1: gradient.x2, y1: gradient.y2, stops };
  }
  return {
    x0: box.x + gradient.x1 * box.width,
    y0: box.y + gradient.y1 * box.height,
    x1: box.x + gradient.x2 * box.width,
    y1: box.y + gradient.y2 * box.height,
    stops,
  };
}

/**
 * True when xdot draws the gradient at another angle than SVG. SVG states the vector in the shape's box, so
 * on a box that is not square the bands of a slanted gradient are not at a right angle to its vector; in
 * xdot they always are.
 */
export function slants(gradient: XdotGradientFill, box: Box): boolean {
  if (gradient.userSpaceOnUse || box.width === box.height) return false;
  return gradient.x1 !== gradient.x2 && gradient.y1 !== gradient.y2;
}
