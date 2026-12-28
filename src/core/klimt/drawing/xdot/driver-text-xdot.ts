/**
 * xdot driver for `UText` (ADR-004, #419): one run of text on its baseline, with the width that was
 * measured for it. Upstream PlantUML has no xdot output: this draws what `DriverTextSvg` draws, from the
 * same decisions (`prepareText`).
 * @see ../svg/driver-text-svg.ts
 */
import type { UDriver } from '../../AbstractCommonUGraphic.js';
import type { UParam } from '../../UParam.js';
import { toSvgSolid, type ColorMapper } from '../../color/ColorMapper.js';
import { resolveColorToSvgHex } from '../../color/HColorSet.js';
import type { UText } from '../../shape/UText.js';
import { XDOT_FONT_FLAG } from '../../../xdot/xdot-types.js';
import { backGradientPatch, prepareText, type PreparedText, type StringBounder } from '../svg/driver-text-svg.js';
import { extraLineStrokeWidth, type TextRenderDecorations } from '../svg/driver-text-svg-decorations.js';
import { svgTextFamily } from '../svg/svg-graphics-elements.js';
import type { XdotGraphics } from './xdot-graphics.js';
import { twoColorGradient } from './xdot-paint.js';

const REGULAR_WEIGHT = 400;
const BOLD_WEIGHT = 700;
const WAVY_UNDERLINE = 'wavy underline';

/** The weight of a run: xdot has bold or not bold, so any other weight is recorded as lost. */
function weightFlag(xdot: XdotGraphics, fontWeight: string | null): number {
  const weight = fontWeight === null ? REGULAR_WEIGHT : Number(fontWeight);
  if (weight !== REGULAR_WEIGHT && weight !== BOLD_WEIGHT) xdot.loss('font-weight', String(fontWeight));
  return weight >= BOLD_WEIGHT ? XDOT_FONT_FLAG.BOLD : 0;
}

/** The lines of a run. xdot draws a straight underline, so a wavy one is recorded as lost. */
function decorationFlags(xdot: XdotGraphics, textDecoration: string | null): number {
  if (textDecoration === null) return 0;
  const wavy = textDecoration.includes(WAVY_UNDERLINE);
  if (wavy) xdot.loss('wavy-underline', WAVY_UNDERLINE);
  const straight = textDecoration.replace(WAVY_UNDERLINE, '');
  const underline = wavy || straight.includes('underline') ? XDOT_FONT_FLAG.UNDERLINE : 0;
  return underline | (straight.includes('line-through') ? XDOT_FONT_FLAG.STRIKE_THROUGH : 0);
}

/** The `t` flags of a run, from the attributes the SVG backend writes on its `<text>`. */
export function fontFlags(xdot: XdotGraphics, deco: TextRenderDecorations): number {
  const italic = deco.fontStyle === null ? 0 : XDOT_FONT_FLAG.ITALIC;
  return weightFlag(xdot, deco.fontWeight) | italic | decorationFlags(xdot, deco.textDecoration);
}

export class DriverTextXdot implements UDriver<UText> {
  constructor(
    private readonly xdot: XdotGraphics,
    private readonly stringBounder: StringBounder,
  ) {}

  draw(shape: UText, param: UParam, mapper: ColorMapper): void {
    const prepared = prepareText(shape, param, mapper, this.stringBounder);
    if (prepared === undefined) return;
    const { x, y, font, dim, deco } = prepared;

    this.drawBackGradient(prepared, mapper);
    this.recordLosses(shape, prepared);

    this.xdot.setFillColor(prepared.color);
    const { family, text } = svgTextFamily(font.family, prepared.text);
    const flags = fontFlags(this.xdot, deco);
    this.xdot.text({ x, y, width: dim.width, text, font: { family, size: font.size, flags } });

    // A coloured underline or strike is a line of its own, after the text (`DriverTextSvg.java:180`).
    for (const extra of deco.extraLines) {
      this.xdot.setStrokeColor(toSvgSolid(resolveColorToSvgHex(extra.color), mapper));
      this.xdot.setStrokeWidth(extraLineStrokeWidth(font.size), null);
      this.xdot.line(x, y + extra.deltaY, x + dim.width, y + extra.deltaY, 0);
    }
  }

  /** A gradient behind the run is a rectangle under it (`DriverTextSvg.java:161-169`). */
  private drawBackGradient(prepared: PreparedText, mapper: ColorMapper): void {
    const patch = backGradientPatch(prepared.deco.backGradient, prepared, prepared.dim, mapper);
    if (patch === undefined) return;
    this.xdot.setFillGradient(twoColorGradient(patch.paint.color1, patch.paint.color2, patch.paint.policy));
    this.xdot.setStrokeColor(null);
    this.xdot.rectangle(patch.geo, 0);
  }

  /**
   * What the SVG `<text>` says and an xdot `T` cannot: a plain back colour is an SVG filter over the box the
   * browser gives the text, a turned run is a `transform`, and `svgAttributes` are attributes xdot has no place for.
   */
  private recordLosses(shape: UText, prepared: PreparedText): void {
    const { backColor } = prepared.deco;
    if (backColor !== null) this.xdot.loss('text-background', backColor);
    const orientation = shape.getOrientation();
    if (orientation === 90 || orientation === 270) this.xdot.loss('text-rotation', String(orientation));
    if (prepared.attributes.size > 0) this.xdot.loss('text-attributes', [...prepared.attributes.keys()].join(' '));
  }
}
