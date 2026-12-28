/**
 * The xdot backend and the SVG backend side by side for shape tests (#419): one drawing made on both, the
 * steps of the one and the marks of both.
 */
import type { StringMeasurer } from '../../src/core/measurer.js';
import type { UGraphic } from '../../src/core/klimt/UGraphic.js';
import type { StringBounder } from '../../src/core/klimt/drawing/svg/driver-text-svg.js';
import { basicSvgOption } from '../../src/core/klimt/drawing/svg/svg-graphics.js';
import { UGraphicSvg } from '../../src/core/klimt/drawing/svg/u-graphic-svg.js';
import { UGraphicXdot } from '../../src/core/klimt/drawing/xdot/u-graphic-xdot.js';
import type { XdotLoss } from '../../src/core/klimt/drawing/xdot/xdot-graphics.js';
import type { FontConfiguration, FontStyle } from '../../src/core/klimt/shape/UText.js';
import type { XdotStep } from '../../src/core/xdot/xdot-types.js';
import { markDifferences, svgMarks, xdotMarks } from './xdot-marks.js';

/** Half the font size for each character, so that a test can state a width by counting. */
export const CHAR_WIDTH_PER_SIZE = 0.5;

export const STUB_BOUNDER: StringBounder = {
  calculateDimension: (font, text) => ({ width: text.length * font.size * CHAR_WIDTH_PER_SIZE }),
};

/** A measurer that agrees with {@link STUB_BOUNDER} and gives a line the height of its font size. */
export const STUB_MEASURER: StringMeasurer = {
  measure: (text, font) => ({ width: text.length * font.size * CHAR_WIDTH_PER_SIZE, height: font.size }),
  getDescent: (font) => font.size / 4,
};

export function newXdotGraphic(): UGraphicXdot {
  return UGraphicXdot.build(basicSvgOption(), STUB_BOUNDER, STUB_MEASURER);
}

/** A sans-serif font of size 14 in black, with the styles named. */
export function fontOf(styles: readonly FontStyle[] = [], over: Partial<FontConfiguration> = {}): FontConfiguration {
  return { family: 'sans-serif', size: 14, color: '#000000', styles: new Set(styles), ...over };
}

/** Every step of a backend, whatever layer it is in. */
export function stepsOf(ug: UGraphicXdot): XdotStep[] {
  return ug.getLayers().flatMap((layer) => layer.steps);
}

export interface DrawnOnBoth {
  readonly steps: XdotStep[];
  readonly losses: readonly XdotLoss[];
  readonly svg: string;
  /** Where the xdot steps show something else than the SVG; empty when they agree. */
  readonly differences: string[];
}

/** Makes one drawing on the xdot backend and on the SVG backend, and compares what each shows. */
export function drawOnBoth(draw: (ug: UGraphic) => void): DrawnOnBoth {
  const xdot = newXdotGraphic();
  const svgGraphic = UGraphicSvg.build(0, basicSvgOption(), '$version$', STUB_BOUNDER, STUB_MEASURER);
  draw(xdot);
  draw(svgGraphic);
  const svg = svgGraphic.getSvgString();
  return {
    steps: stepsOf(xdot),
    losses: xdot.getLosses(),
    svg,
    differences: markDifferences(svgMarks(svg), xdotMarks(xdot.getLayers())),
  };
}
