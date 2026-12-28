/**
 * xdot drivers for `UPath` and `DotPath` (ADR-004, #419). xdot has cubic curves only, so the lines, the
 * quadratic curves and the arcs of a path become cubic curves. Upstream PlantUML has no xdot output: these
 * draw what `DriverPathSvg` and `DriverDotPathSvg` draw.
 * @see ../svg/driver-path-svg.ts
 * @see ../svg/driver-dot-path-svg.ts
 */
import type { UDriver } from '../../AbstractCommonUGraphic.js';
import type { UParam } from '../../UParam.js';
import { toSvgPaint, type ColorMapper } from '../../color/ColorMapper.js';
import type { DotPath } from '../../shape/DotPath.js';
import { USegmentType, type UPath, type USegment } from '../../shape/UPath.js';
import { isTransparentPaint } from '../svg/driver-dot-path-svg.js';
import { paintsEqual } from '../svg/driver-path-svg.js';
import { DriverRectangleXdot } from './driver-rectangle-xdot.js';
import type { XdotGraphics } from './xdot-graphics.js';
import { OutlineBuilder, type Outline } from './xdot-outline.js';

/** One segment, moved by `x, y`, as `SvgGraphics#renderPathSegment` writes it. */
function addSegment(builder: OutlineBuilder, seg: USegment, x: number, y: number): void {
  const c = seg.coord;
  switch (seg.segmentType) {
    case USegmentType.SEG_MOVETO:
      return builder.moveTo(c[0]! + x, c[1]! + y);
    case USegmentType.SEG_LINETO:
      return builder.lineTo(c[0]! + x, c[1]! + y);
    case USegmentType.SEG_QUADTO:
      return builder.quadTo(c[0]! + x, c[1]! + y, c[2]! + x, c[3]! + y);
    case USegmentType.SEG_CUBICTO:
      return builder.cubicTo([c[0]! + x, c[1]! + y, c[2]! + x, c[3]! + y, c[4]! + x, c[5]! + y]);
    case USegmentType.SEG_ARCTO:
      // `A rx,ry rotation large-arc sweep x,y`: the radii and the rotation are not moved.
      return builder.arcTo({
        rx: c[0]!,
        ry: c[1]!,
        rotation: c[2]!,
        largeArc: c[3] !== 0,
        sweep: c[4] !== 0,
        x: c[5]! + x,
        y: c[6]! + y,
      });
    default:
      // SEG_CLOSE: the SVG writes nothing for it, so the outline stays as open as it was drawn.
      return undefined;
  }
}

/** The outlines of `path` moved by `x, y`. */
export function outlinesOf(path: UPath, x: number, y: number): Outline[] {
  const builder = new OutlineBuilder();
  for (const seg of path) addSegment(builder, seg, x, y);
  return builder.outlines;
}

export class DriverPathXdot implements UDriver<UPath> {
  constructor(private readonly xdot: XdotGraphics) {}

  draw(shape: UPath, param: UParam, mapper: ColorMapper): void {
    const x = param.getTranslate().getDx();
    const y = param.getTranslate().getDy();
    const color = param.getColor();
    if (paintsEqual(color, param.getBackcolor())) {
      // A path whose line has the colour of its fill is filled and not stroked (`DriverPathSvg.java:66-67`).
      this.xdot.setFillColor(toSvgPaint(color, mapper) as string);
      this.xdot.setStrokeColor('');
      this.xdot.setStrokeWidth(0, null);
    } else {
      DriverRectangleXdot.applyPaint(this.xdot, mapper, param);
    }
    this.xdot.path(outlinesOf(shape, x, y), shape.getDeltaShadow());
  }
}

export class DriverDotPathXdot implements UDriver<DotPath> {
  constructor(private readonly xdot: XdotGraphics) {}

  draw(shape: DotPath, param: UParam, mapper: ColorMapper): void {
    if (isTransparentPaint(param.getColor())) return;
    const x = param.getTranslate().getDx();
    const y = param.getTranslate().getDy();
    DriverRectangleXdot.applyStrokeColor(this.xdot, mapper, param);
    this.xdot.setFillColor(null);
    this.xdot.setStrokeWidth(param.getStroke().getThickness(), param.getStroke().getDasharraySvg() ?? null);
    this.xdot.path(outlinesOf(shape.toUPath(), x, y), 0);
  }
}
