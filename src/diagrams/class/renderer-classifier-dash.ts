/**
 * The dash of an object-family or class box's stroke and of its body divider. Split from
 * `renderer-classifier-colors.ts` (500-line cap).
 */
import { strokeForStyle } from '../../core/svek/svek-edge-stroke.js';
import type { Theme } from '../../core/theme.js';
import { parseDeclarationColors } from './class-declaration-extractors.js';
import { scaleDashArrayString } from './class-scale-geo-row.js';
import type { ClassifierGeo } from './layout.js';
import { styledDash } from './class-image-style.js';
import { isObjectKind } from './object-kind-style.js';

/**
 * CDD T20 (M1): the SAME `colors.getSpecificLineStroke()` override
 * {@link classBorderStrokeWidth} consults, for the SVG `stroke-dasharray`
 * half of the SAME `UStroke` (`LinkStyle#getStroke3()`, `decoration/
 * LinkStyle.java:97-108` -- DASHED `(7,7)`, DOTTED `(1,3)`, BOLD/unset no
 * dash). Every `rect(...)`/`path(...)`/`line(...)` call that reads {@link
 * classBorder}/{@link classBorderLine} for its `stroke` reads this for its
 * `strokeDasharray`, mirroring the fill/border split's own "one call reads
 * both halves" convention. A class takes its inline line style, else its
 * merged `LineStyle`, else none; an object, map or json its merged
 * `LineStyle` (its bucket on a hand-built geometry), and no inline one.
 */
export function classBorderStrokeDasharray(geo: ClassifierGeo, theme: Theme, k: number): string | undefined {
  if (isObjectKind(geo.kind)) return objectKindDasharray(geo, theme, k);
  const lineStyle = parseDeclarationColors(geo.color).lineStyle;
  // `getStyle().getStroke(lineConfig.getColors())` (`EntityImageClass.java:215`)
  const dash =
    lineStyle === undefined ? styledDash(geo.classStyles?.style, theme) : strokeForStyle(lineStyle).getDasharraySvg();
  return dash === undefined ? undefined : scaleDashArrayString(`${dash[0]},${dash[1]}`, k);
}

/**
 * The dash of a body divider. object/map/json: the `<sname>` `LineStyle` dash
 * reaches only the empty-fields placeholder divider (`EntityImageObject.java
 * :110-113` `TextBlockLineBefore(thickness, TextBlockEmpty)`, drawn under the
 * box's own stroke via `UGraphicStencil.create(ug, this, stroke)`, `:215`);
 * a populated object's divider is `BodyEnhanced1`'s thickness-only stroke
 * (jar `object/lisepi-64-mudo307`: `Object_user` line `stroke-width:2`, no
 * dash; `London` placeholder line `stroke-width:2;stroke-dasharray:10,5`).
 */
export function classDividerDasharray(geo: ClassifierGeo, theme: Theme, k: number): string | undefined {
  if (geo.kind === 'object' && geo.emptyFieldPlaceholder !== true) return undefined;
  return classBorderStrokeDasharray(geo, theme, k);
}

/** object/map/json `style.getStroke()` dash half: `<style> <sname> {
 *  LineStyle 10-5 }` (`Style.java:299-320`); `{0,0}` is an explicit solid. */
function objectKindDasharray(geo: ClassifierGeo, theme: Theme, k: number): string | undefined {
  const styled = geo.objectStyles?.style.style.getStroke().getDasharraySvg();
  if (styled !== undefined) return scaleDashArrayString(`${styled[0]},${styled[1]}`, k);
  const dash = geo.objectStyles === undefined ? theme.colors.elements?.[geo.kind]?.lineStyle : undefined;
  if (dash === undefined || dash.dashVisible === 0) return undefined;
  return scaleDashArrayString(`${dash.dashVisible},${dash.dashSpace}`, k);
}
