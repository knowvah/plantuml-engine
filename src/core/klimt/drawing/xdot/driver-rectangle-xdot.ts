/**
 * xdot driver for `URectangle` (ADR-004, #419), and the fill and stroke rules every area driver shares.
 * Upstream PlantUML has no xdot output: this draws what `DriverRectangleSvg` draws.
 * @see ../svg/driver-rectangle-svg.ts
 */
import type { UDriver } from '../../AbstractCommonUGraphic.js';
import type { UParam } from '../../UParam.js';
import { isLinearGradientPaint } from '../../../paint.js';
import { toSvgPaint, type ColorMapper } from '../../color/ColorMapper.js';
import { HColorSimple } from '../../color/HColorSimple.js';
import type { URectangle } from '../../shape/URectangle.js';
import type { XdotGraphics } from './xdot-graphics.js';
import { linearGradient, twoColorGradient } from './xdot-paint.js';

export class DriverRectangleXdot implements UDriver<URectangle> {
  constructor(private readonly xdot: XdotGraphics) {}

  /** `DriverRectangleSvg.applyFillColor`: a gradient stays a gradient. */
  static applyFillColor(xdot: XdotGraphics, mapper: ColorMapper, param: UParam): void {
    const raw = param.getBackcolor();
    if (isLinearGradientPaint(raw)) {
      xdot.setFillGradient(linearGradient(raw, mapper));
      return;
    }
    const background = toSvgPaint(raw, mapper);
    if (typeof background === 'string') {
      xdot.setFillColor(background, raw instanceof HColorSimple ? raw.transparentFillBehavior() : undefined);
    } else {
      xdot.setFillGradient(twoColorGradient(background.color1, background.color2, background.policy));
    }
  }

  /** `DriverRectangleSvg.applyStrokeColor`: an xdot pen has one colour, the first of a gradient. */
  static applyStrokeColor(xdot: XdotGraphics, mapper: ColorMapper, param: UParam): void {
    const raw = param.getColor();
    if (isLinearGradientPaint(raw)) {
      xdot.setStrokeGradient(linearGradient(raw, mapper).stops[0]?.color ?? 'none');
      return;
    }
    const color = toSvgPaint(raw, mapper);
    if (typeof color === 'string') xdot.setStrokeColor(color);
    else xdot.setStrokeGradient(color.color1);
  }

  /** The three calls that open every area driver of the SVG backend. */
  static applyPaint(xdot: XdotGraphics, mapper: ColorMapper, param: UParam): void {
    DriverRectangleXdot.applyFillColor(xdot, mapper, param);
    DriverRectangleXdot.applyStrokeColor(xdot, mapper, param);
    xdot.setStrokeWidth(param.getStroke().getThickness(), param.getStroke().getDasharraySvg() ?? null);
  }

  draw(rect: URectangle, param: UParam, mapper: ColorMapper): void {
    const x = param.getTranslate().getDx();
    const y = param.getTranslate().getDy();
    DriverRectangleXdot.applyPaint(this.xdot, mapper, param);
    // The SVG `rx` is half of `URectangle#getRx` (`DriverRectangleSvg.java:76`).
    const geo = { x, y, width: rect.getWidth(), height: rect.getHeight(), rx: rect.getRx() / 2, ry: rect.getRy() / 2 };
    this.xdot.rectangle(geo, rect.getDeltaShadow());
  }
}
