/**
 * The per-group `Colors` a cluster reads beside its styles: `LINE` for the border and `TEXT` for the title.
 * `Namespace.color` keeps only the BACK half.
 */
import { resolveColorToSvgHex } from '../../core/klimt/color/HColorSet.js';
import { isTransparentColor, type Paint } from '../../core/paint.js';
import type { NamespaceGeo } from './class-geo-namespace-types.js';
import { resolvedPaint } from './class-paint.js';

/**
 * `Cluster#drawU`: `if (group.getColors().getColor(ColorType.LINE) != null) borderColor = ...; else borderColor =
 * style.value(PName.LineColor)`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:317-320
 */
export function groupBorderColor(geo: Pick<NamespaceGeo, 'colors'>, styled: Paint): Paint {
  const line = geo.colors?.line;
  return line === undefined ? styled : resolvedPaint(line);
}

/**
 * `Style#getFontConfiguration(set, colors)`: `colors.getColor(ColorType.TEXT)` wins over `FontColor`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/Style.java:259-263
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterHeader.java:122-123
 */
export function groupTitleColor(geo: Pick<NamespaceGeo, 'colors'>, styled: string): string {
  const text = geo.colors?.text;
  return text === undefined ? styled : resolveColorToSvgHex(text);
}

/**
 * A colour that paints nothing is the keyword `none`, as the jar writes a group's own outline (`mucuxi-36-beku683`:
 * `<rect fill="none">`), not the `#00000000` most shapes carry. A gradient is never that keyword (`HColorSet.java:82-83`).
 */
export function packageFillValue(color: Paint): Paint {
  return typeof color === 'string' && isTransparentColor(color) ? 'none' : color;
}
