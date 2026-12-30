/**
 * `ConcurrentStates` — the image of a composite state's concurrent regions: each region's image laid side by side
 * (`||`, `VERTICAL` separator) or stacked (`--`, `HORIZONTAL`), with no gap, and a dashed separator drawn across the
 * whole between neighbours. `GroupMakerState#getImage` builds it when the group's children are concurrent states.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ConcurrentStates.java:55-165
 */
import type { HColor } from '../abel/Colors.js';
import type { IEntityImage } from '../abel/IEntityImage.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { XDimension2D } from '../klimt/geom/XDimension2D.js';
import { TextBlockMemoized } from '../klimt/shape/TextBlockMemoized.js';
import { ULine } from '../klimt/shape/ULine.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import { UStroke } from '../klimt/UStroke.js';
import { UTranslate } from '../klimt/UTranslate.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import { StyleQueries } from '../style/StyleQueries.js';
import { Margins } from './image/EntityImageDescriptionSupport.js';
import { applyFore, mergedStyleOf, styleColor } from './image/leaf-image-support.js';
import { ShapeType } from './ShapeType.js';
import { closeElement, startElement } from '../klimt/drawing/element-mark.js';
import type { SvekNodeImage } from './SvekNode.js';
import type { SvekSkinParam } from './svek-skin-param.js';
import { IllegalArgumentException } from '../real/AbstractReal.js';

/** `Separator`: which axis the regions run along. @see ConcurrentStates.java:62 */
export const Separator = {
  VERTICAL: 'VERTICAL',
  HORIZONTAL: 'HORIZONTAL',
} as const;
export type Separator = (typeof Separator)[keyof typeof Separator];

/** `Separator.drawSeparator`'s dash and thickness. @see ConcurrentStates.java:91-92 */
const THICKNESS_BORDER = 1.5;
const DASH = 8;
/** `new UStroke(DASH, 10, THICKNESS_BORDER)`'s gap. @see ConcurrentStates.java:93 */
const DASH_SPACE = 10;

/** @see ConcurrentStates.java:65-73 */
export function separatorFromChar(sep: string): Separator {
  if (sep === '|') return Separator.VERTICAL;
  if (sep === '-') return Separator.HORIZONTAL;
  throw new IllegalArgumentException(`concurrent separator ${sep}`);
}

/** @see ConcurrentStates.java:75-80 */
function move(separator: Separator, dim: XDimension2D): UTranslate {
  if (separator === Separator.VERTICAL) return UTranslate.dx(dim.getWidth());
  return UTranslate.dy(dim.getHeight());
}

/** @see ConcurrentStates.java:82-88 */
export function separatorAdd(separator: Separator, orig: XDimension2D, other: XDimension2D): XDimension2D {
  if (separator === Separator.VERTICAL)
    return new XDimension2D(orig.getWidth() + other.getWidth(), Math.max(orig.getHeight(), other.getHeight()));
  return new XDimension2D(Math.max(orig.getWidth(), other.getWidth()), orig.getHeight() + other.getHeight());
}

/** @see ConcurrentStates.java:90-99 */
function drawSeparator(separator: Separator, ug0: UGraphic, dimTotal: XDimension2D): void {
  const ug = ug0.apply(new UStroke(DASH, DASH_SPACE, THICKNESS_BORDER));
  if (separator === Separator.VERTICAL) ug.draw(ULine.vline(dimTotal.getHeight() + DASH));
  else ug.draw(ULine.hline(dimTotal.getWidth() + DASH));
}

/** @see ConcurrentStates.java:55 */
export class ConcurrentStates extends TextBlockMemoized implements IEntityImage, SvekNodeImage {
  readonly __iEntityImageBrand?: never;
  private readonly inners: readonly SvekNodeImage[];
  private readonly separator: Separator;
  private readonly skinParam: SvekSkinParam;
  /** Kept as upstream keeps it; no member reads it (`ConcurrentStates.java:60`). */
  readonly stereotype: Stereotype | undefined;
  /** Port-only (`element-mark.ts`): the uid of the region each inner is the pass of; undefined for one that is none. */
  private readonly regions: readonly (string | undefined)[];

  /** @see ConcurrentStates.java:102-108 */
  constructor(
    inners: readonly SvekNodeImage[],
    concurrentSeparator: string,
    skinParam: SvekSkinParam,
    stereotype: Stereotype | undefined,
    regions: readonly (string | undefined)[] = [],
  ) {
    super();
    this.regions = regions;
    this.separator = separatorFromChar(concurrentSeparator);
    this.skinParam = skinParam;
    this.stereotype = stereotype;
    this.inners = inners;
  }

  /** `getStyle()` over `getStyleSignature()`, `StyleQueries.STATEDIAG_STATE`. @see ConcurrentStates.java:110-116 */
  private getStyle() {
    return mergedStyleOf(StyleQueries.STATEDIAG_STATE, this.skinParam.getCurrentStyleBuilder());
  }

  /**
   * Port-only (`element-mark.ts`): a region is where its pass is drawn. The dimension is the one `drawU` asked every
   * inner for already, through `calculateDimension`.
   */
  private markRegion(ug: UGraphic, index: number, stringBounder: StringBounder): void {
    const uid = this.regions[index];
    if (uid === undefined) return;
    const dim = this.inners[index]!.calculateDimension(stringBounder);
    startElement(ug, { uid, width: dim.getWidth(), height: dim.getHeight() });
  }

  /** @see ConcurrentStates.java:118-133 */
  drawU(ug0: UGraphic): void {
    const borderColor = styleColor(this.getStyle(), 'LineColor', this.skinParam.getIHtmlColorSet());
    const stringBounder = ug0.getStringBounder();
    const dimTotal = this.calculateDimension(stringBounder);

    let ug = ug0;
    for (let i = 0; i < this.inners.length; i++) {
      const inner = this.inners[i]!;
      this.markRegion(ug, i, stringBounder);
      inner.drawU(ug);
      if (this.regions[i] !== undefined) closeElement(ug);
      const dim = inner.calculateDimension(stringBounder);
      ug = ug.apply(move(this.separator, dim));
      if (i < this.inners.length - 1) drawSeparator(this.separator, applyFore(ug, borderColor), dimTotal);
    }
  }

  /** @see ConcurrentStates.java:135-143 */
  protected calculateDimensionSlow(stringBounder: StringBounder): XDimension2D {
    let result = new XDimension2D(0, 0);
    for (const inner of this.inners)
      result = separatorAdd(this.separator, result, inner.calculateDimension(stringBounder));
    return result;
  }

  /** @see ConcurrentStates.java:145-147 */
  getBackcolor(): HColor {
    return this.skinParam.getBackgroundColor();
  }

  /** @see ConcurrentStates.java:149-151 */
  getOverscanX(_stringBounder: StringBounder): number {
    return 0;
  }

  /** @see ConcurrentStates.java:153-155 */
  isHidden(): boolean {
    return false;
  }

  /** @see ConcurrentStates.java:157-159 */
  getShield(_stringBounder: StringBounder): Margins {
    return Margins.NONE;
  }

  /** @see ConcurrentStates.java:161-163 */
  getShapeType(): ShapeType {
    return ShapeType.RECTANGLE;
  }
}
