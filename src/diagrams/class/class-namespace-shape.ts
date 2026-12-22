/**
 * class-namespace-shape.ts — a class diagram's package cluster as SVG strings: `USymbolFolder#asBig`'s tab-notch folder
 * and `USymbolRectangle#asBig`'s plain rectangle (`skinparam packageStyle rect`).
 *
 * `USymbolFolder.ts`'s shape geometry is already ported for description's `Cluster`. Class draws its elements as plain SVG
 * strings (`core/svg.ts` primitives), so this module re-expresses the same geometry over plain numbers; #302 routes it
 * through core. Every colour, stroke, corner and font comes from the group's {@link GroupLooks}, which the geometry
 * carries in the layout's units and {@link drawnClusterLooks} scales once.
 *
 * Upstream: `decoration/symbol/USymbolFolder.java:216-233`, `decoration/symbol/USymbolRectangle.java:103-131`, reached
 * through `svek/ClusterDecoration.java#getTextBlock`.
 */
import type { StringMeasurer } from '../../core/measurer.js';
import type { ScaledTheme } from './class-scale-geo.js';
import type { NamespaceGeo } from './layout.js';
import { placedClusterHeaderBody } from './class-cluster-header.js';
import { drawnClusterLooks, type GroupLooks } from './class-group-looks.js';
import { alignedX, MARGIN_TITLE_X1, MARGIN_TITLE_X2, MARGIN_TITLE_X3, rectTitleX } from './class-group-title.js';
import { groupOutlinePaint, renderFolderTabShape, renderGroupRect } from './class-namespace-folder-outline.js';
import { renderVisibilityIconAt } from './class-visibility-icon.js';
import {
  renderNamespaceTitleAuto,
  TITLE_LOCAL_TOP_OFFSET,
  TITLE_LOCAL_LEFT_OFFSET as TITLE_X_OFFSET,
} from './class-namespace-title-runs.js';

// Re-exported so no import path changed.
export { PACKAGE_ROUND_CORNER, titleFontColor } from './class-package-style.js';
export { getHTitle, getWTitle, getTitleBaselineOffset } from './class-group-title.js';
export { PACKAGE_STROKE_WIDTH } from './class-group-legacy.js';
export {
  measureEmptyPackageLeafDim,
  renderEmptyPackageIcon,
  type EmptyPackageLeafDim,
  type EmptyPackageLeafExtras,
} from './class-empty-package.js';

const TOP = TITLE_LOCAL_TOP_OFFSET; // the `2` of both `asBig` stereo/title translates

/** One group's draw: its geometry, its scaled looks and the diagram's theme. */
interface GroupDraw {
  readonly geo: NamespaceGeo;
  readonly looks: GroupLooks;
  readonly theme: ScaledTheme;
  readonly measurer: StringMeasurer | undefined;
}

/** Where the title's text block sits: its left, width, top and the single line's baseline. */
interface TitleBox {
  readonly x: number;
  /** `undefined` for an empty label, which writes no `textLength`. */
  readonly width: number | undefined;
  readonly top: number;
  readonly baseline: number;
}

/** `ClusterHeader#getTitleBlock`'s text: each line aligned inside the block (`SheetBlock1`), over the cluster's own back,
 *  which `symbolContext.apply(ug)` set before it (`USymbolFolder.java:224,228-229`). */
function drawTitle({ geo, looks, measurer }: GroupDraw, at: TitleBox): string {
  const { title } = looks;
  return renderNamespaceTitleAuto(
    { label: geo.label, title, measurer, blockTopY: at.top, back: looks.back },
    { x: at.x, y: at.baseline, textLength: at.width },
    (line) => alignedX(at.x, at.width ?? line.width, line.width, title.alignment),
  );
}

export function renderNamespaceFolder(geo: NamespaceGeo, theme: ScaledTheme, measurer?: StringMeasurer): string {
  const k = theme.scaleK;
  const looks = drawnClusterLooks(geo, theme);
  const { outline, hline } = renderFolderTabShape(geo, {
    ...groupOutlinePaint(looks),
    roundCorner: looks.roundCorner,
    marginX3: MARGIN_TITLE_X3 * k,
  });
  // cdd6-T3d: the visibility icon sits at the title block's left, the text after it (`ClusterHeader.java:138` mergeLR);
  // `wtitle` (= the block's width + X1 + X2) includes the icon.
  const blockX = geo.x + TITLE_X_OFFSET * k;
  const vis = renderTitleVisibility(geo, blockX, geo.y, theme, looks);
  const label = drawTitle(
    { geo, looks, theme, measurer },
    {
      x: blockX + vis.dx,
      width: geo.label.length > 0 ? geo.wtitle - (MARGIN_TITLE_X1 + MARGIN_TITLE_X2) * k - vis.dx : undefined,
      top: geo.y + TOP * k,
      baseline: geo.y + geo.baselineOffset,
    },
  );
  // cdd2-T19b: `stereotype.drawU(ug.apply(new UTranslate(4 + posStereo, 2 + getHTitle(dimTitle))))`, `posStereo =
  // (width - dimStereo.w) / 2` (`USymbolFolder.java:229-232`); `geo.htitle` IS `getHTitle`.
  const stereo = placeHeaderStereo(geo, blockX, geo.y + TOP * k + geo.htitle, k);
  return outline + hline + vis.icon + label + stereo.body;
}

/**
 * G2 N59: `skinparam packageStyle rect|rectangle` -- `PackageStyle
 * .RECTANGLE#asBig` (`decoration/symbol/USymbolRectangle.java`), NOT
 * `USymbolFolder#asBig` (`renderNamespaceFolder`'s own doc comment): a
 * plain outline (`URectangle`, no tab notch, no hline) with the title placed
 * by its style's `HorizontalAlignment` ({@link rectTitleX}: 3 from the left,
 * 3 from the right, or centred, `USymbolRectangle.java:125-131`). The skin
 * centres it: `posTitle = (width - rawTextWidth) / 2` (jar-verified against `mucuxi-36-beku683`: box
 * `x=7 width=48`, title `"a"` `x=27.1063`, `rawTextWidth=7.7875`,
 * `(48-7.7875)/2=20.10625` local -> `7+20.10625=27.10625` matches exactly).
 * The vertical baseline offset is the SAME `geo.baselineOffset`
 * `renderNamespaceFolder` uses -- jar-verified identical local Y (`12.8889`)
 * for BOTH styles, confirming the footprint/`topPad` formula
 * (`class-geo-builders.ts#buildNamespaceGeos`) is style-agnostic (only the
 * DRAWN shape differs, not the reserved box).
 *
 * cdd3-T21 (E3-4): `rounded = style.value(RoundCorner)`, forced to 0 only
 * under `skinParam.strictUmlStyle()` (`Cluster.java:321-324`), reaches
 * `USymbolRectangle#drawRect`'s `rect.rounded(roundCorner)` (`:65-71`);
 * `DriverRectangleSvg` writes `rx = roundCorner / 2` (`:78`). mucuxi-36 is
 * strictuml (no rx); nijeli-04 is not (`rx="2.5"`).
 */
export function renderNamespaceRect(geo: NamespaceGeo, theme: ScaledTheme, measurer?: StringMeasurer): string {
  const k = theme.scaleK;
  const looks = drawnClusterLooks(geo, theme);
  const outline = renderGroupRect(geo, looks);
  // cdd2-T19b: `USymbolRectangle#asBig`: stereo at `((width - w) / 2, 2)`
  // BEFORE the title, title at `2 + dimStereo.getHeight()`.
  const stereo = placeHeaderStereo(geo, geo.x, geo.y + TOP * k, k);
  if (geo.label.length === 0) return outline + stereo.body;
  // cdd6-T3d: the merged icon+text block; the text follows the icon.
  const blockWidth = geo.wtitle - (MARGIN_TITLE_X1 + MARGIN_TITLE_X2) * k;
  const blockX = geo.x + rectTitleX(geo.width, blockWidth, looks.title.alignment, k);
  const vis = renderTitleVisibility(geo, blockX, geo.y + stereo.height, theme, looks);
  const label = drawTitle(
    { geo, looks, theme, measurer },
    {
      x: blockX + vis.dx,
      width: blockWidth - vis.dx,
      top: geo.y + stereo.height + TOP * k,
      baseline: geo.y + stereo.height + geo.baselineOffset,
    },
  );
  return outline + stereo.body + vis.icon + label;
}

/**
 * cdd6-T3d (topave-65-ceso890): `ClusterHeader#getTitleBlock`'s
 * `modifier.getUBlock(size, fore, back, false)` -- the METHOD icon variant
 * (`isField` false), drawn at the title block's left edge `blockX`, its top
 * `TOP + visibilityIconDy` below `blockTopY` (`asBig`'s `(4, 2)`/`(x, 2)`
 * title translate). `dx` is the icon block's width, the text's offset.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterHeader.java:130-138
 */
function renderTitleVisibility(
  geo: NamespaceGeo,
  blockX: number,
  blockTopY: number,
  theme: ScaledTheme,
  looks: GroupLooks,
): { icon: string; dx: number } {
  const v = geo.visibilityBlock;
  if (v === undefined) return { icon: '', dx: 0 };
  const k = theme.scaleK;
  const y = blockTopY + (TOP + (geo.visibilityIconDy ?? 0)) * k;
  // The icon inherits the cluster ug's stroke (USymbolFolder.java:224 before
  // :228) -- the same thickness the outline draws with, unscaled here.
  const strokeWidth = looks.stroke.getThickness() / k;
  const icon = renderVisibilityIconAt(v.modifier, false, { x: blockX, y }, { theme, strokeWidth });
  return { icon, dx: v.width * k };
}

/** cdd2-T19b: the pre-built `ClusterHeader` stereo block
 *  (`class-cluster-header.ts`) centred in the box from `x0`: `posStereo =
 *  (width - dimStereo.w) / 2` in both `asBig`s above. */
function placeHeaderStereo(geo: NamespaceGeo, x0: number, y: number, k: number): { body: string; height: number } {
  const h = geo.clusterHeaderStereo;
  if (h === undefined) return { body: '', height: 0 };
  // ugs T1c (#149): `geo`, `x0` and `y` are pre-scaled, the header is in layout units; upstream places it in layout
  // units and the scaled `UGraphic` multiplies (`ClusterHeader.java:173-220`, `SvgGraphics.java:467-474`).
  const dx = x0 / k + (geo.width / k - h.width) / 2;
  return { body: placedClusterHeaderBody(h, dx, y / k, k), height: h.height * k };
}
