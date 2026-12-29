/**
 * Shared `<path>` `d`-string segment builder — the plain-string counterpart
 * to `UPath` (`core/klimt/shape/UPath.ts`) for a renderer that draws
 * markup as plain strings rather than through a `UGraphic`/`SvgGraphics`,
 * so its segments pass through the formatting rules in
 * `svg-format.ts` (ADR-1..3, `plans/svg-output-size-reduction/decisions.md`).
 *
 * Mirrors `UPath`'s ROLE — every coordinate is formatted through
 * {@link formatDecimal} exactly as `SvgGraphics#svgPath`'s
 * `renderPathSegment` formats each `UPath` segment via `this.format()`
 * (`core/klimt/drawing/svg/svg-graphics-elements.ts`) — WITHOUT adopting
 * `UPath`'s stateful segment-list class: none of these callers need
 * segment replay, inspection, or affine transforms the way klimt's real
 * draw pass does; they only need the final `d` text.
 *
 * @see ~/git/plantuml/.../klimt/shape/UPath.java (moveTo/lineTo/arcTo/cubicTo)
 * @see .../klimt/drawing/svg/svg-graphics-elements.ts#renderPathSegment
 */
import { fmt } from './svg-format.js';

/** `C` — cubic Bezier. Takes point pairs (not 6 discrete numbers) to stay
 *  within this project's 5-parameter budget, matching the point-pair
 *  overload `UPath#cubicTo` already offers alongside its positional form.
 *  @see UPath.java#cubicTo */
export function cubicTo(
  c1: { readonly x: number; readonly y: number },
  c2: { readonly x: number; readonly y: number },
  end: { readonly x: number; readonly y: number },
): string {
  const p = (pt: { readonly x: number; readonly y: number }): string => `${fmt(pt.x)},${fmt(pt.y)}`;
  return `C${p(c1)} ${p(c2)} ${p(end)}`;
}
