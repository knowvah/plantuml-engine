/**
 * A leaf state whose `name` and `description` zones differ (dss T3c), drawn the
 * way `EntityImageState#drawU` does it: through `RoundedContainer`.
 *
 *   northBackcolor = styleName.value(BackGroundColor)          EntityImageState.java:138
 *   southBackcolor = styleDescription.value(BackGroundColor)   EntityImageState.java:139
 *   equal      -> one filled shape                              EntityImageState.java:141-142
 *   otherwise  -> RoundedContainer(.., yLine, 0, north, south, south, ..)
 *                                                               EntityImageState.java:143-150
 *
 * Neither zone reads the inline `#color` (`applyColor` feeds only the single
 * shape), so a differing pair ignores it. `RoundedContainer#drawU`
 * (`RoundedContainer.java:76-95`) draws, in order: the shadow rect, `RoundedNorth`,
 * `RoundedSouth`, the transparent outline and a divider at `nameHeight`;
 * `EntityImageState#drawU` then draws its own divider at the same y
 * (`EntityImageState.java:152`), which is why the jar emits two identical `<line>`s.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageState.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/RoundedContainer.java
 */
import { isTransparentColor, type Paint } from '../../core/paint.js';
import { roundedBottomRectD, roundedTopRectD } from '../../core/svg-path-builder.js';
import { line, path, rect } from '../../core/svg.js';
import type { Theme } from '../../core/theme.js';
import type { StateBoxStyle, StateBoxZones } from './state-box-style.js';
import type { StateNodeGeo, StateTextLine } from './state-geo-types.js';
import { stateShadowFilterUrl } from './state-shadow.js';

/** What {@link renderZonedLeafBox} draws with. */
export interface ZonedLeafGeometry {
  readonly zones: StateBoxZones;
  readonly border: Paint;
  readonly radius: number;
  /** The y of the name/description divider (`yLine`, `EntityImageState.java:136`). */
  readonly dividerY: number;
  /** The box's stroke attributes (`StateBoxStyle.strokeWidth`, `strokeDasharray`). */
  readonly stroke: { readonly strokeWidth: number; readonly strokeDasharray?: string };
}

/**
 * `RoundedNorth#drawU` / `RoundedSouth#drawU`: `ug.apply(UStroke.simple()).apply(backColor).apply(backColor.bg())`
 * (`RoundedNorth.java:84`). A solid strokes nothing (`DriverPathSvg.java:65-69`, equal colours); a gradient strokes itself.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/RoundedNorth.java:84
 */
export function roundedZone(d: string, back: Paint): string {
  return typeof back === 'string' ? path(d, { fill: back }) : path(d, { fill: back, stroke: back, strokeWidth: 1 });
}

/**
 * `RoundedContainer#drawU` for a leaf: shadow rect (if any), north path, south path, outline, divider.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/RoundedContainer.java:76-95
 */
export function renderZonedLeafBox(node: StateNodeGeo, geometry: ZonedLeafGeometry): string {
  const { zones, border, radius, dividerY } = geometry;
  const x1 = node.x + node.width;
  const y1 = node.y + node.height;
  const outline = {
    stroke: border,
    ...geometry.stroke,
    rx: radius,
    ry: radius,
  };
  const shadow =
    node.shadowing !== undefined && node.shadowing > 0
      ? rect(node.x, node.y, node.width, node.height, { fill: 'none', ...outline, filter: stateShadowFilterUrl() })
      : '';
  return (
    shadow +
    roundedZone(roundedTopRectD(node.x, node.y, x1, dividerY, radius), zones.north) +
    roundedZone(roundedBottomRectD(node.x, dividerY, x1, y1, radius), zones.south) +
    rect(node.x, node.y, node.width, node.height, { fill: 'none', ...outline }) +
    line(node.x, dividerY, x1, dividerY, { stroke: border, ...geometry.stroke })
  );
}

/**
 * stdd T3c: a leaf's name block is created with the `state` style's `HorizontalAlignment`
 * (`EntityImageStateCommon.java:75-78`), `root { HorizontalAlignment left }` (`plantuml.skin:12`),
 * so its lines start at the block's left edge, and the block is centred in the box
 * (`EntityImageState.java:160-162`, `EntityImageStateEmptyDescription.java:88-90`): one x for every line.
 */
export function nameBlockLeft(node: Pick<StateNodeGeo, 'x' | 'width'>, lines: readonly StateTextLine[]): number {
  let blockWidth = 0;
  for (const ln of lines) if (ln.width > blockWidth) blockWidth = ln.width;
  return node.x + (node.width - blockWidth) / 2;
}

/**
 * Whether the leaf's `RoundedSouth` is drawn as a path: the zones differ
 * (`EntityImageState.java:141-150`), the south colour is not transparent
 * (`RoundedSouth.java:60-61`) and the corner is not 0 (`RoundedSouth.java:62-64`
 * draws a `URectangle`, whose ink has the `-1` inset). `<<sdlreceive>>` is
 * `EntityImageState2`, which has no zones (`GeneralImageBuilder.java:138-141`), so its box style carries none.
 */
export function leafSouthZoneDrawn(box: StateBoxStyle | undefined, theme: Pick<Theme, 'strictUml'>): boolean {
  if (box?.zones === undefined || isTransparentColor(box.zones.south)) return false;
  return (theme.strictUml === true ? 0 : box.roundCorner) !== 0;
}
