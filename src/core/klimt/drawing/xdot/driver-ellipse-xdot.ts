/**
 * xdot driver for `UEllipse` (ADR-004, #419): a whole ellipse, or the arc that `start` and `extend` cut
 * from it. Upstream PlantUML has no xdot output: this draws what `DriverEllipseSvg` draws.
 * @see ../svg/driver-ellipse-svg.ts
 */
import type { UDriver } from '../../AbstractCommonUGraphic.js';
import type { UParam } from '../../UParam.js';
import type { ColorMapper } from '../../color/ColorMapper.js';
import type { UEllipse } from '../../shape/UEllipse.js';
import { arcEndpoints } from '../svg/driver-ellipse-svg.js';
import { DriverRectangleXdot } from './driver-rectangle-xdot.js';
import type { XdotGraphics } from './xdot-graphics.js';
import { OutlineBuilder } from './xdot-outline.js';

/** `DriverEllipseSvg#draw` adds a quarter turn to `start` before it works out the arc. */
const QUARTER_TURN_DEGREES = 90;

export class DriverEllipseXdot implements UDriver<UEllipse> {
  constructor(private readonly xdot: XdotGraphics) {}

  draw(shape: UEllipse, param: UParam, mapper: ColorMapper): void {
    const x = param.getTranslate().getDx();
    const y = param.getTranslate().getDy();
    const [rx, ry] = [shape.getWidth() / 2, shape.getHeight() / 2];
    const geo = { cx: x + rx, cy: y + ry, rx, ry };
    DriverRectangleXdot.applyPaint(this.xdot, mapper, param);
    const start = shape.getStart();
    const extend = shape.getExtend();
    if (start === 0 && extend === 0) {
      this.xdot.ellipse(geo.cx, geo.cy, rx, ry, shape.getDeltaShadow());
      return;
    }
    // `svgArcEllipse` writes `M x1,y1 A rx,ry 0 0 0 x2 y2`: the short way round, against the clock, no shadow.
    const [x1, y1, x2, y2] = arcEndpoints(geo, start + QUARTER_TURN_DEGREES, extend);
    const arc = new OutlineBuilder();
    arc.moveTo(x1, y1);
    arc.arcTo({ rx, ry, rotation: 0, largeArc: false, sweep: false, x: x2, y: y2 });
    this.xdot.path(arc.outlines, 0);
  }
}
