/**
 * xdot driver for `UPixel` (ADR-004, #419): a square half a unit wide. Upstream PlantUML has no xdot
 * output: this draws what `DriverPixelSvg` draws, which sets the stroke and leaves the fill as the shape
 * before it set it.
 * @see ../svg/driver-pixel-svg.ts
 */
import type { UDriver } from '../../AbstractCommonUGraphic.js';
import type { UParam } from '../../UParam.js';
import type { ColorMapper } from '../../color/ColorMapper.js';
import type { UPixel } from '../../shape/UPixel.js';
import { PIXEL_SIZE } from '../svg/driver-pixel-svg.js';
import { applyLineColor } from './driver-line-xdot.js';
import type { XdotGraphics } from './xdot-graphics.js';

export class DriverPixelXdot implements UDriver<UPixel> {
  constructor(private readonly xdot: XdotGraphics) {}

  draw(_pixel: UPixel, param: UParam, mapper: ColorMapper): void {
    const x = param.getTranslate().getDx();
    const y = param.getTranslate().getDy();
    applyLineColor(this.xdot, mapper, param);
    this.xdot.setStrokeWidth(PIXEL_SIZE, null);
    this.xdot.rectangle({ x, y, width: PIXEL_SIZE, height: PIXEL_SIZE, rx: 0, ry: 0 }, 0);
  }
}
