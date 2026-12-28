/**
 * xdot driver for `UPolygon` (ADR-004, #419). Upstream PlantUML has no xdot output: this draws what
 * `DriverPolygonSvg` draws.
 * @see ../svg/driver-polygon-svg.ts
 */
import type { UDriver } from '../../AbstractCommonUGraphic.js';
import type { UParam } from '../../UParam.js';
import type { ColorMapper } from '../../color/ColorMapper.js';
import type { UPolygon } from '../../shape/UPolygon.js';
import { DriverRectangleXdot } from './driver-rectangle-xdot.js';
import type { XdotGraphics } from './xdot-graphics.js';

export class DriverPolygonXdot implements UDriver<UPolygon> {
  constructor(private readonly xdot: XdotGraphics) {}

  draw(shape: UPolygon, param: UParam, mapper: ColorMapper): void {
    const points = shape.getPointArray(param.getTranslate().getDx(), param.getTranslate().getDy());
    DriverRectangleXdot.applyPaint(this.xdot, mapper, param);
    this.xdot.polygon(points, shape.getDeltaShadow());
  }
}
