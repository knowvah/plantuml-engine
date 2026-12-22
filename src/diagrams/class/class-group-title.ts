/**
 * A group title as it is measured and drawn, and the folder tab's metrics over it (`USymbolFolder#getWTitle` and
 * `#getHTitle`). The sizer builds one {@link GroupTitle} per group (`class-group-looks.ts`), and the renderer draws the
 * one the geometry carries.
 *
 * Upstream: `svek/ClusterHeader.java:117-131`, `svek/image/EntityImageEmptyPackage.java:114-119`,
 * `decoration/symbol/USymbolFolder.java:119-143`.
 */
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import type { FontConfiguration } from '../../core/klimt/shape/UText.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { SpriteRegistry } from '../../core/sprite-commands.js';
import { atomFontSpec } from './class-member-creole-sea.js';
import { namespaceTitleHeight, namespaceTitleWidth, TITLE_LOCAL_TOP_OFFSET } from './class-namespace-title-runs.js';

/** `label.create9(fontConfiguration, alignment, g.getSkinParam(), style.wrapWidth())`'s inputs beside the label. */
export interface GroupTitle {
  readonly font: FontConfiguration;
  /** `style.getHorizontalAlignment()`: each line inside the block, and the block inside a rectangle. */
  readonly alignment: HorizontalAlignment;
  /** `style.wrapWidth().getMaxWidth()`; 0 for none. */
  readonly wrapWidth: number;
  /** `skinParam.getSprite` (`StripeSimple.java:229`). */
  readonly sprites?: SpriteRegistry | undefined;
}

// marginTitleX1/X2/X3/Y1/Y2 -- upstream's own field names (USymbolFolder.java:60-65).
export const MARGIN_TITLE_X1 = 3;
export const MARGIN_TITLE_X2 = 3;
export const MARGIN_TITLE_X3 = 7;
const MARGIN_TITLE_Y1 = 3;
const MARGIN_TITLE_Y2 = 3;

/** Where a block of `width` starts in `[x, x + available]` under `alignment`. */
export function alignedX(x: number, available: number, width: number, alignment: HorizontalAlignment): number {
  if (alignment === HorizontalAlignment.LEFT) return x;
  if (alignment === HorizontalAlignment.RIGHT) return x + available - width;
  return x + (available - width) / 2;
}

/** `USymbolRectangle#asBig`'s margin beside a title that is not centred (`USymbolRectangle.java:122-128`). */
const RECT_TITLE_MARGIN = 3;

/** `USymbolRectangle#asBig`'s `posTitle` at document scale `k`, from the rectangle's left (`USymbolRectangle.java:122-128`). */
export function rectTitleX(width: number, blockWidth: number, alignment: HorizontalAlignment, k: number): number {
  const margin = alignment === HorizontalAlignment.CENTER ? 0 : RECT_TITLE_MARGIN * k;
  return alignedX(margin, width - 2 * margin, blockWidth, alignment);
}

/**
 * `USymbolFolder#getHTitle`: `measuredHeight + marginTitleY1 + marginTitleY2`, or 10 for a title without width --
 * jar-verified at 14pt (`finono-05-cuvu171`: 20) and 40pt (`pixexi-81-sete111`: 46). An empty label is one " " atom
 * (`StripeSimple.java:125-126`), 3.85 wide at 14pt, so it takes the first branch (jar probe `package "" as p`).
 */
export function getHTitle(measurer: StringMeasurer, title: GroupTitle, label: string): number {
  if (namespaceTitleWidth(measurer, title, label) === 0) return 10;
  return namespaceTitleHeight(measurer, title, label) + MARGIN_TITLE_Y1 + MARGIN_TITLE_Y2;
}

/** `USymbolFolder#getWTitle`: the title's width plus X1/X2, or `max(30, width / 4)` for a title without width. */
export function getWTitle(measurer: StringMeasurer, title: GroupTitle, label: string, width: number): number {
  const titleWidth = namespaceTitleWidth(measurer, title, label);
  if (titleWidth === 0) return Math.max(30, width / 4);
  return titleWidth + MARGIN_TITLE_X1 + MARGIN_TITLE_X2;
}

/**
 * The title baseline's Y offset from the box top: `USymbolFolder#asBig` draws the title at local `(4, 2)`, and the
 * glyph baseline is the ascent below that (`finono-05-cuvu171`: `y=18.8889` = 6 + 2 + 10.8889).
 */
export function getTitleBaselineOffset(measurer: StringMeasurer, title: GroupTitle, label: string): number {
  const font = atomFontSpec(title.font);
  return TITLE_LOCAL_TOP_OFFSET + font.size - measurer.getDescent(font, label);
}
