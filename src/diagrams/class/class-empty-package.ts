/**
 * class-empty-package.ts — `EntityImageEmptyPackage`: a collapsed-empty
 * `package`/`namespace` leaf (G2 N33, `class-magma.ts#isCollapsedGroup`).
 *
 * Split out of `class-namespace-shape.ts` (cdd3-T21, 500-line cap), which
 * re-exports every symbol below so no import path changed.
 *
 * cdd3-T21 (E3-6): the draw is now a `ClusterDecoration` port
 * (`EntityImageEmptyPackage#drawU`, `:147-171`): `new ClusterDecoration(
 * getSkinParam().packageStyle(), null, desc, stereoBlock, rectangleArea,
 * stroke)` -> `PackageStyle#toUSymbol` -> `USymbol#asBig(title, ...,
 * stereo, ...)`. It was a fixed folder that never drew the stereo block.
 * The two `PackageStyle`s this port models (`theme.packageStyle`) are
 * FOLDER (`USymbolFolder#asBig`) and RECTANGLE (`USymbolRectangle#asBig`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageEmptyPackage.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterDecoration.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/decoration/symbol/USymbolFolder.java:216-233
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/decoration/symbol/USymbolRectangle.java:65-71,103-131
 */
import type { StringMeasurer } from '../../core/measurer.js';
import type { Theme } from '../../core/theme.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import type { ScaledTheme } from './class-scale-geo.js';
import type { NamespaceGeo } from './layout.js';
import { text } from '../../core/svg.js';
import type { DisplayPositioned } from '../../core/annotations/index.js';
import { buildAnnotationBlock } from '../../core/annotations/index.js';
import { isDisplayPositionedNull } from '../../core/annotations/model.js';
import { resolveAnnotationStyles } from '../../core/annotations/style.js';
import { shiftFragmentBody } from '../../core/annotations/coord-shift.js';
import type { Classifier } from './ast.js';
import { atomFontSpec } from './class-member-creole-sea.js';
import { stereoBlockDim, wrapGuillemet } from './class-stereotype.js';
import { drawnEmptyPackageLooks, emptyPackageLooks, type GroupLooks } from './class-group-looks.js';
import {
  alignedX,
  getHTitle,
  getTitleBaselineOffset,
  getWTitle,
  MARGIN_TITLE_X1,
  MARGIN_TITLE_X2,
  MARGIN_TITLE_X3,
} from './class-group-title.js';
import { groupOutlinePaint, renderFolderTabShape, renderGroupRect } from './class-namespace-folder-outline.js';
import { namespaceTitleInk, folderTitlePlacement, rectTitlePlacement } from './class-namespace-title-ink.js';
import type { LeafSymbolInk } from '../../core/svek/image/leaf-sizing-entity.js';
import {
  renderNamespaceTitleAuto,
  TITLE_LOCAL_TOP_OFFSET,
  TITLE_LOCAL_LEFT_OFFSET as TITLE_X_OFFSET,
  namespaceTitleWidth,
  namespaceTitleHeight,
} from './class-namespace-title-runs.js';
import { isNoPaint } from './class-package-style.js';
import { fontAttrs } from './class-paint.js';
import { resolveGuillemetOption } from './class-layout-fonts.js';

/** `EntityImageEmptyPackage#calculateDimensionSlow`'s own MARGIN constant
 *  (`:73`), applied on both axes. */
const EMPTY_PACKAGE_MARGIN = 10;

/** `TextBlockUtils.withMargin(stereo, 1, 0)` (`EntityImageEmptyPackage
 *  .java:133-136`) -- the stereo block's own X margin. */
const STEREO_BLOCK_MARGIN_X = 1;

/** One stereotype line of the leaf's `stereoBlock`, relative to the block's
 *  own top-left (margin included). */
export interface EmptyPackageStereoLine {
  readonly content: string;
  readonly x: number;
  readonly baseline: number;
  readonly width: number;
}

/** Box + title/stereo geometry for a collapsed-empty package leaf. */
export interface EmptyPackageLeafDim {
  /** What the leaf is drawn with, in the layout's units (`class-group-looks.ts`); absent on hand-built geometry. */
  looks?: GroupLooks;
  width: number;
  height: number;
  wtitle: number;
  htitle: number;
  baselineOffset: number;
  /** cdd3-T21 (E3-6): the leaf's `stereoBlock`; absent == `empty(0, 0)`. */
  stereo?: {
    readonly width: number;
    readonly height: number;
    readonly lines: readonly EmptyPackageStereoLine[];
    /** cdd6-T3d (bijufi): a legend stereo block's pre-rendered SVG fragment,
     *  local to the block's top-left (`lines` is then empty). */
    readonly body?: string;
  };
  /** cdd3-T31 (E1-2): the title `UText` ink (`LimitFinder.java:217-224`),
   *  local to the leaf -- `class-namespace-title-ink.ts#namespaceTitleInk`
   *  at the leaf's own folder/rect title placement. Absent for an empty
   *  label. */
  titleInk?: LeafSymbolInk;
  /** cdd3-T21 (E3-6): `skinparam packageStyle rect` -- the leaf draws
   *  `USymbolRectangle#asBig` (a `URectangle`, `LimitFinder`'s inset rect
   *  ink rule) instead of the folder `UPath`. */
  rect?: true;
}

/** {@link measureEmptyPackageLeafDim}'s leaf inputs beyond the label and stereotype. */
export interface EmptyPackageLeafInputs {
  /** cdd6-T3d (bijufi): the group legend is the stereo block (java:121-124). */
  readonly legend?: DisplayPositioned | undefined;
  /** The leaf's own colours and merged style; absent asks the theme alone. */
  readonly leaf?: Pick<Classifier, 'color' | 'emptyPackageStyles'> | undefined;
  /** Its style-matching stereotype labels, which only the theme's own tiers ask. */
  readonly tags?: readonly string[] | undefined;
}

/**
 * The leaf's `stereoBlock` (`EntityImageEmptyPackage.java:126-137`):
 * `withMargin(Display.create(labels).create(PACKAGE_STEREOTYPE font,
 * titleHorizontalAlignment), 1, 0)` -- one line per label, each aligned in
 * the block by the title's alignment.
 */
function buildStereo(
  measurer: StringMeasurer,
  theme: Theme,
  looks: GroupLooks,
  labels: readonly string[],
): EmptyPackageLeafDim['stereo'] {
  if (labels.length === 0) return undefined;
  const font = atomFontSpec(looks.stereo);
  const g = resolveGuillemetOption(theme);
  const measured = labels.map((l) => {
    const content = wrapGuillemet(l, g);
    return { content, width: measurer.measure(content, font).width, descent: measurer.getDescent(font, content) };
  });
  const dim = stereoBlockDim(
    measured.map((m) => m.width),
    font.size,
  );
  const inner = dim.width - STEREO_BLOCK_MARGIN_X * 2;
  const lineHeight = dim.height / labels.length;
  const lines = measured.map((m, i) => ({
    content: m.content,
    x: alignedX(STEREO_BLOCK_MARGIN_X, inner, m.width, looks.title.alignment),
    baseline: i * lineHeight + lineHeight - m.descent,
    width: m.width,
  }));
  return { width: dim.width, height: dim.height, lines };
}

/**
 * cdd6-T3d (bijufi-98-xafa015): `if (legend != null) stereoBlock =
 * EntityImageLegend.create(legend.getDisplay(), getSkinParam())` -- the
 * group's own legend REPLACES the stereotype block. `EntityImageLegend
 * .create` is the bordered legend block the root legend draws, the same
 * `buildAnnotationBlock` `class-cluster-header.ts` uses for a titled
 * cluster's legend.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageEmptyPackage.java:121-124
 */
function buildLegendStereo(
  legend: DisplayPositioned,
  theme: Theme,
  measurer: StringMeasurer,
): EmptyPackageLeafDim['stereo'] {
  if (isDisplayPositionedNull(legend)) return undefined;
  const style = resolveAnnotationStyles(theme, new Map(), new Map()).legend;
  const block = buildAnnotationBlock('legend', legend.display!, style, measurer);
  return { width: block.width, height: block.height, lines: [], body: (block.extraDefs ?? '') + block.body };
}

/** The leaf's `stereoBlock`: the legend when present, else the stereotype
 *  labels (`EntityImageEmptyPackage.java:121-137`). */
function leafStereoBlock(
  measurer: StringMeasurer,
  theme: Theme,
  looks: GroupLooks,
  labels: readonly string[],
  legend: DisplayPositioned | undefined,
): EmptyPackageLeafDim['stereo'] {
  return legend !== undefined
    ? buildLegendStereo(legend, theme, measurer)
    : buildStereo(measurer, theme, looks, labels);
}

/**
 * `SkinParam#getHorizontalAlignment(packageTitleAlignment)`: the block's place in a rectangle, which the title style's
 * alignment does not move (`EntityImageEmptyPackage.java:174-175`, `AlignmentParam.java:44`).
 */
const PACKAGE_TITLE_ALIGNMENT = HorizontalAlignment.CENTER;

/** The leaf title's `UText` ink at its folder/rect title placement (`class-namespace-title-ink.ts`). */
function leafTitleInk(
  measurer: StringMeasurer,
  theme: Theme,
  label: string,
  looks: GroupLooks,
  box: {
    readonly width: number;
    readonly wtitle: number;
    readonly stereoHeight: number;
    readonly baselineOffset: number;
  },
): LeafSymbolInk | undefined {
  const { alignment } = looks.title;
  const place =
    theme.packageStyle === 'rect'
      ? rectTitlePlacement(box, box.stereoHeight, { block: PACKAGE_TITLE_ALIGNMENT, line: alignment })
      : folderTitlePlacement(box.baselineOffset, box.wtitle - (MARGIN_TITLE_X1 + MARGIN_TITLE_X2), alignment);
  return namespaceTitleInk(measurer, looks.title, label, place);
}

/** The leaf's parts that may be absent. */
function optionalParts(
  stereo: EmptyPackageLeafDim['stereo'],
  titleInk: LeafSymbolInk | undefined,
  theme: Theme,
): Pick<EmptyPackageLeafDim, 'stereo' | 'titleInk' | 'rect'> {
  return {
    ...(stereo !== undefined ? { stereo } : {}),
    ...(titleInk !== undefined ? { titleInk } : {}),
    ...(theme.packageStyle === 'rect' ? { rect: true as const } : {}),
  };
}

/**
 * `EntityImageEmptyPackage#calculateDimensionSlow` (G2 N33; A2s F-D A8):
 * `mergeTB(desc, stereoBlock, LEFT).atLeast(0, 2*dimDesc.height)
 * .delta(2*MARGIN)` -- jar-verified `gatula-10-bifu561` ("foo" 39.425x48)
 * and `dojanu-92-vizo468` p3 (`<<Dummy>>` 85.7875 wide).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageEmptyPackage.java:140-145
 */
export function measureEmptyPackageLeafDim(
  measurer: StringMeasurer,
  theme: Theme,
  label: string,
  stereotypeLabels: readonly string[] = [],
  leaf: EmptyPackageLeafInputs = {},
): EmptyPackageLeafDim {
  // unwind2-S11: `desc = entity.getDisplay().create9(titleFontConfiguration,
  // ..., style.wrapWidth())` (`EntityImageEmptyPackage.java:118-119`) is a creole block --
  // a `<$sprite>` is its own atom, not literal glyphs -- so it is the title
  // block's width/height, not one raw-string measure.
  const looks = emptyPackageLooks(leaf.leaf ?? {}, leaf.tags ?? [], theme);
  const { title } = looks;
  const dim = {
    width: namespaceTitleWidth(measurer, title, label),
    height: namespaceTitleHeight(measurer, title, label),
  };
  const stereo = leafStereoBlock(measurer, theme, looks, stereotypeLabels, leaf.legend);
  const sh = stereo?.height ?? 0;
  const width = Math.max(dim.width, stereo?.width ?? 0) + EMPTY_PACKAGE_MARGIN * 2;
  const wtitle = getWTitle(measurer, title, label, 0);
  const baselineOffset = getTitleBaselineOffset(measurer, title, label);
  const titleInk = leafTitleInk(measurer, theme, label, looks, { width, wtitle, stereoHeight: sh, baselineOffset });
  return {
    looks,
    width,
    height: Math.max(dim.height + sh, dim.height * 2) + EMPTY_PACKAGE_MARGIN * 2,
    wtitle,
    htitle: getHTitle(measurer, title, label),
    baselineOffset,
    ...optionalParts(stereo, titleInk, theme),
  };
}

/** The leaf entity's own draw inputs beyond its box: the measured stereo
 *  block + symbol + looks ({@link EmptyPackageLeafDim}) and, for hand-built
 *  geometry, its style-matching stereotype tags. */
export interface EmptyPackageLeafExtras {
  readonly tab?: Pick<EmptyPackageLeafDim, 'stereo' | 'rect' | 'looks'>;
  readonly tags?: readonly string[];
}

interface EmptyPackageLeafDraw {
  readonly geo: NamespaceGeo;
  readonly tab: Pick<EmptyPackageLeafDim, 'stereo' | 'rect'>;
  /** At the document's scale. */
  readonly looks: GroupLooks;
  readonly k: number;
  readonly measurer: StringMeasurer | undefined;
}

/** `stereotype.drawU(ug.apply(new UTranslate(x0, y0)))` for the pre-built
 *  block. Transparent ink draws nothing (`DriverTextSvg.java:92-94`). */
function drawStereo({ tab: { stereo }, looks }: EmptyPackageLeafDraw, x0: number, y0: number): string {
  // cdd6-T3d: a legend block draws itself (its own style colours).
  if (stereo?.body !== undefined) return shiftFragmentBody(stereo.body, x0, y0);
  const fill = looks.stereo.color;
  if (stereo === undefined || fill === null || isNoPaint(fill)) return '';
  return stereo.lines
    .map((l) =>
      text(x0 + l.x, y0 + l.baseline, l.content, {
        ...fontAttrs(atomFontSpec(looks.stereo)),
        fill,
        textLength: l.width,
      }),
    )
    .join('');
}

/** The leaf title (`desc`), single- or multi-line, in the block whose left is `x` and whose top is `top`. */
function drawTitle(draw: EmptyPackageLeafDraw, x: number, top: number): string {
  const { geo, looks, k, measurer } = draw;
  const blockWidth = geo.wtitle - (MARGIN_TITLE_X1 + MARGIN_TITLE_X2) * k;
  return renderNamespaceTitleAuto(
    // unwind2-S11: `ClusterDecoration#drawU(ug, back, ...)` draws the title
    // over the leaf's back (`EntityImageEmptyPackage#drawU`) -- a sprite's
    // tint start.
    {
      label: geo.label,
      title: looks.title,
      measurer,
      blockTopY: top + TITLE_LOCAL_TOP_OFFSET * k,
      back: looks.back,
    },
    { x, y: top + geo.baselineOffset, textLength: geo.label.length > 0 ? blockWidth : undefined },
    (line) => alignedX(x, blockWidth, line.width, looks.title.alignment),
  );
}

/**
 * `USymbolFolder#asBig` (`:216-233`): the folder shape, title at `(4, 2)`,
 * stereo at `(4 + (width - dimStereo.w) / 2, 2 + getHTitle(dimTitle))`.
 */
function renderFolderLeaf(draw: EmptyPackageLeafDraw): string {
  const { geo, looks, k } = draw;
  // cdd6-T3d (fokudi-24-limo685): `style.getStroke(colors)`'s LineStyle
  // dash (EntityImageEmptyPackage.java:108) reaches the tab too.
  const { outline, hline } = renderFolderTabShape(geo, {
    ...groupOutlinePaint(looks),
    roundCorner: looks.roundCorner,
    marginX3: MARGIN_TITLE_X3 * k,
  });
  const titleX = geo.x + TITLE_X_OFFSET * k;
  const sw = draw.tab.stereo?.width ?? 0;
  const stereo = drawStereo(draw, titleX + (geo.width - sw) / 2, geo.y + TITLE_LOCAL_TOP_OFFSET * k + geo.htitle);
  return outline + hline + drawTitle(draw, titleX, geo.y) + stereo;
}

/**
 * `USymbolRectangle#asBig` (`:103-131`): the rectangle, stereo at `((width -
 * dimStereo.w) / 2, 2)`, title at `((width - dimTitle.w) / 2, 2 +
 * dimStereo.h)` -- the CENTER `packageTitleAlignment` default (jar nijeli-04
 * `DCN WAN`: title x = box x + 10).
 */
function renderRectLeaf(draw: EmptyPackageLeafDraw): string {
  const { geo, looks, k } = draw;
  const { stereo } = draw.tab;
  const drawnStereo = drawStereo(
    draw,
    geo.x + (geo.width - (stereo?.width ?? 0)) / 2,
    geo.y + TITLE_LOCAL_TOP_OFFSET * k,
  );
  const blockWidth = geo.wtitle - (MARGIN_TITLE_X1 + MARGIN_TITLE_X2) * k;
  const titleX = alignedX(geo.x, geo.width, blockWidth, PACKAGE_TITLE_ALIGNMENT);
  const title = geo.label.length === 0 ? '' : drawTitle(draw, titleX, geo.y + (stereo?.height ?? 0));
  return renderGroupRect(geo, looks) + drawnStereo + title;
}

/** `EntityImageEmptyPackage#drawU` -> `ClusterDecoration#drawU` with
 *  `packageStyle().toUSymbol()` (`ClusterDecoration.java:66-71`). */
export function renderEmptyPackageIcon(
  geo: NamespaceGeo,
  theme: ScaledTheme,
  measurer?: StringMeasurer,
  extras: EmptyPackageLeafExtras = {},
): string {
  const tab = extras.tab ?? {};
  const looks = drawnEmptyPackageLooks(tab.looks, { colors: geo, tags: extras.tags ?? [] }, theme);
  const draw: EmptyPackageLeafDraw = { geo, tab, looks, k: theme.scaleK, measurer };
  return tab.rect === true ? renderRectLeaf(draw) : renderFolderLeaf(draw);
}
