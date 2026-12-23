/**
 * The visibility icon's shape primitives (`VisibilityModifier#drawSquare`/
 * `drawCircle`/`drawDiamond`/`drawTriangle`) -- moved out of
 * ./class-visibility-icon.ts unchanged (cdd6-T3d, 500-line cap) when the
 * caller's ambient stroke was threaded through {@link IconShapeCtx}.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/skin/VisibilityModifier.java:127-176
 */
import type { Visibility } from './ast.js';
import { attrs } from '../../core/svg.js';
import { fmt, formatDecimal, shortenColor, DEFAULT_SVG_DECIMALS } from '../../core/svg-format.js';

/** The glyph's `stroke-width` on a `ug` that no stroke was applied to: `UStroke.simple()` (`UStroke.java:71-73`). */
export const STROKE_WIDTH = 1;

/** `stroke:X;stroke-width:Y;<suffix>` -- the ONE combined `style=` value
 *  real `SvgGraphics#styleMe` emits for every shape (`rect`/`ellipse`/
 *  `polygon`), confirmed byte-for-byte against `test-results/dot-cache/
 *  class/lufide-34-cexu026/in.svg`'s eight visibility-icon shapes (T7b --
 *  before this task these three builders emitted DISCRETE `stroke`/
 *  `stroke-width` attributes, which jar never does). */
/** Rule 2 applies inside a `style=` string exactly as it does to a `stroke=`
 *  attribute -- the jar shortens both, and the conformance normalizer
 *  resolves `style` declarations into attributes, so an unshortened color
 *  here surfaces as an `@stroke` diff.
 *  @see .../klimt/drawing/svg/SvgGraphics.java#styleMe */
function styleAttr(stroke: string, strokeWidth: number, suffix = ''): string {
  return `stroke:${shortenColor(stroke)};stroke-width:${formatDecimal(strokeWidth, DEFAULT_SVG_DECIMALS)};${suffix}`;
}

/** Shared shape-draw inputs -- bundled to stay inside this project's
 *  per-function param-count cap. */
export interface IconShapeCtx {
  readonly fill: string;
  readonly stroke: string;
  readonly size: number;
  /** cdd6-T3d: the caller's ambient stroke thickness --
   *  `VisibilityModifier#drawInternal` sets no `UStroke` of its own
   *  (`VisibilityModifier.java:127-176`), so the glyph inherits the ug's. */
  readonly strokeWidth: number;
}

function polygonTag(points: ReadonlyArray<readonly [number, number]>, ctx: IconShapeCtx): string {
  const pts = points.map(([x, y]) => `${fmt(x)},${fmt(y)}`).join(',');
  const style = styleAttr(ctx.stroke, ctx.strokeWidth, 'stroke-linejoin:miter;stroke-miterlimit:10;');
  const fill = ctx.fill;
  return `<polygon${attrs([
    ['points', pts],
    ['fill', fill],
    ['style', style],
  ])}/>`;
}

/** `VisibilityModifier#drawSquare`: translate(x+2,y+2), size-4 square. */
function drawSquare(x: number, y: number, ctx: IconShapeCtx): string {
  const s = ctx.size - 4;
  return `<rect${attrs([
    ['x', x + 2],
    ['y', y + 2],
    ['width', s],
    ['height', s],
    ['fill', ctx.fill],
    ['style', styleAttr(ctx.stroke, ctx.strokeWidth)],
  ])}/>`;
}

/** `VisibilityModifier#drawCircle`: translate(x+2,y+2), size-4 diameter. */
function drawCircle(x: number, y: number, ctx: IconShapeCtx): string {
  const r = (ctx.size - 4) / 2;
  return `<ellipse${attrs([
    ['cx', x + 2 + r],
    ['cy', y + 2 + r],
    ['rx', r],
    ['ry', r],
    ['fill', ctx.fill],
    ['style', styleAttr(ctx.stroke, ctx.strokeWidth)],
  ])}/>`;
}

/** `VisibilityModifier#drawDiamond`: size-2 diamond, translate(x+1,y). */
function drawDiamond(x: number, y: number, ctx: IconShapeCtx): string {
  const s = ctx.size - 2;
  const ox = x + 1;
  const points: Array<[number, number]> = [
    [ox + s / 2, y],
    [ox + s, y + s / 2],
    [ox + s / 2, y + s],
    [ox, y + s / 2],
  ];
  return polygonTag(points, ctx);
}

/** `VisibilityModifier#drawTriangle`: size-2 triangle, translate(x+1,y). */
function drawTriangle(x: number, y: number, ctx: IconShapeCtx): string {
  const s = ctx.size - 2;
  const ox = x + 1;
  const points: Array<[number, number]> = [
    [ox + s / 2, y + 1],
    [ox, y + s - 1],
    [ox + s, y + s - 1],
  ];
  return polygonTag(points, ctx);
}

/** `VisibilityModifier#drawInternal`'s per-char shape dispatch. */
export function drawIconShape(
  icon: Visibility,
  origin: { readonly x: number; readonly y: number },
  ctx: IconShapeCtx,
): string {
  return icon === '-'
    ? drawSquare(origin.x, origin.y, ctx)
    : icon === '#'
      ? drawDiamond(origin.x, origin.y, ctx)
      : icon === '~'
        ? drawTriangle(origin.x, origin.y, ctx)
        : drawCircle(origin.x, origin.y, ctx); // '+' and '*'
}
