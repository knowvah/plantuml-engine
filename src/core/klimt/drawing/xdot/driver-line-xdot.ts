/**
 * xdot driver for `ULine` (ADR-004, #419). Upstream PlantUML has no xdot output: this draws what
 * `DriverLineSvg` draws.
 * @see ../svg/driver-line-svg.ts
 */
import type { UDriver } from '../../AbstractCommonUGraphic.js';
import type { UParam } from '../../UParam.js';
import { toSvgPaint, type ColorMapper } from '../../color/ColorMapper.js';
import type { ULine } from '../../shape/ULine.js';
import type { XdotGraphics } from './xdot-graphics.js';

/** The stroke of a line or a pixel: the colour, and for a gradient its first colour (`DriverLineSvg.java:76-81`). */
export function applyLineColor(xdot: XdotGraphics, mapper: ColorMapper, param: UParam): void {
  const color = toSvgPaint(param.getColor(), mapper);
  xdot.setStrokeColor(typeof color === 'string' ? color : color.color1);
}

export class DriverLineXdot implements UDriver<ULine> {
  constructor(private readonly xdot: XdotGraphics) {}

  draw(shape: ULine, param: UParam, mapper: ColorMapper): void {
    const x = param.getTranslate().getDx();
    const y = param.getTranslate().getDy();
    applyLineColor(this.xdot, mapper, param);
    this.xdot.setStrokeWidth(param.getStroke().getThickness(), param.getStroke().getDasharraySvg() ?? null);
    this.xdot.line(x, y, x + shape.getDX(), y + shape.getDY(), shape.getDeltaShadow());
  }
}
