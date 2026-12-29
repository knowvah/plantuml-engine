/**
 * The dash of an object-family or class box's stroke and of its body divider. Split from
 * `renderer-classifier-colors.ts` (500-line cap).
 */
import { strokeForStyle } from '../../core/svek/svek-edge-stroke.js';
import { parseDeclarationColors } from './class-declaration-extractors.js';
import type { ClassifierGeo } from './layout.js';
import { dashArrayOf, styledDash } from './class-image-style.js';

/**
 * CDD T20 (M1): the SAME `colors.getSpecificLineStroke()` override
 * {@link classBorderStrokeWidth} consults, for the SVG `stroke-dasharray`
 * half of the SAME `UStroke` (`LinkStyle#getStroke3()`, `decoration/
 * LinkStyle.java:97-108` -- DASHED `(7,7)`, DOTTED `(1,3)`, BOLD/unset no
 * dash). Every `rect(...)`/`path(...)`/`line(...)` call that reads {@link
 * classBorder}/{@link classBorderLine} for its `stroke` reads this for its
 * `strokeDasharray`, mirroring the fill/border split's own "one call reads
 * both halves" convention. A class takes its inline line style, else its
 * merged `LineStyle`, else none.
 */
export function classBorderStrokeDasharray(geo: ClassifierGeo): string | undefined {
  const lineStyle = parseDeclarationColors(geo.color).lineStyle;
  // `getStyle().getStroke(lineConfig.getColors())` (`EntityImageClass.java:215`)
  const dash =
    lineStyle === undefined ? styledDash(geo.classStyles?.style) : strokeForStyle(lineStyle).getDasharraySvg();
  return dashArrayOf(dash);
}
