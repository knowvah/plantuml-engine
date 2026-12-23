/**
 * `TextBlockBordered` — a text block inside a padded, optionally filled and rounded rectangle.
 *
 * Port notes: `withShadow` is always false upstream, so its arm has nothing to draw. The `id` upstream hands to
 * `withCommentAndCodeLine` is never read back (`DriverRectangleSvg.java:71`), so it is dropped.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/shape/TextBlockBordered.java:50-152
 */
import { Back } from '../Back.js';
import { Fore } from '../Fore.js';
import { HColorSimple } from '../color/HColorSimple.js';
import { HColors } from '../color/HColors.js';
import type { HColorOrPaint } from '../color/ColorMapper.js';
import { SheetBlock2 } from '../creole/SheetBlock2.js';
import type { StringBounder } from '../font/StringBounder.js';
import type { ClockwiseTopRightBottomLeft } from '../geom/ClockwiseTopRightBottomLeft.js';
import { XDimension2D } from '../geom/XDimension2D.js';
import type { UGraphic } from '../UGraphic.js';
import type { UStroke } from '../UStroke.js';
import { UTranslate } from '../UTranslate.js';
import type { TextBlock } from './TextBlock.js';
import { URectangle } from './URectangle.js';

/** The rectangle around the block. `undefined` is upstream's `null`. */
export interface TextBlockBorder {
  readonly stroke: UStroke | undefined;
  readonly borderColor: HColorOrPaint | undefined;
  readonly backgroundColor: HColorOrPaint | undefined;
  readonly cornersize: number;
}

/** `ug.getDefaultBackground()`: `UGraphicNo` answers black, a drawing one what it was made with. @see UGraphicNo.java:91-93 */
function defaultBackgroundOf(ug: UGraphic): HColorOrPaint | undefined {
  const candidate = ug as Partial<{ getDefaultBackground(): HColorOrPaint | undefined }>;
  return typeof candidate.getDefaultBackground === 'function' ? candidate.getDefaultBackground() : HColors.BLACK;
}

/** `HColor#isTransparent`; only an `HColorSimple` can be. @see HColor.java:137-139 */
function isTransparent(color: HColorOrPaint): boolean {
  return color === 'none' || (color instanceof HColorSimple && color.isTransparent());
}

/** `HColor#equals`: by value for an `HColorSimple`, by identity for any other. @see HColorSimple.java:84-89 */
function sameColor(color: HColorOrPaint, other: HColorOrPaint | undefined): boolean {
  return color instanceof HColorSimple ? color.equals(other) : color === other;
}

export class TextBlockBordered implements TextBlock {
  constructor(
    private readonly textBlock: TextBlock,
    private readonly border: TextBlockBorder,
    private readonly margins: ClockwiseTopRightBottomLeft,
  ) {}

  /** @see TextBlockBordered.java:79-82 */
  private getTextHeight(stringBounder: StringBounder): number {
    const size = this.textBlock.calculateDimension(stringBounder);
    return size.getHeight() + this.margins.getTop() + this.margins.getBottom();
  }

  /** @see TextBlockBordered.java:84-91 */
  private getTextWidth(stringBounder: StringBounder): number {
    const size = this.textBlock.calculateDimension(stringBounder);
    return size.getWidth() + this.margins.getLeft() + this.margins.getRight();
  }

  /** One larger each way than the rectangle it draws. @see TextBlockBordered.java:93-99 */
  calculateDimension(stringBounder: StringBounder): XDimension2D {
    return new XDimension2D(this.getTextWidth(stringBounder) + 1, this.getTextHeight(stringBounder) + 1);
  }

  /** @see TextBlockBordered.java:108-113 */
  private noBorder(): boolean {
    return this.border.stroke !== undefined && this.border.stroke.getThickness() === 0;
  }

  /** The `back` local: none where the fill is absent, transparent or the canvas's own. @see TextBlockBordered.java:122-127 */
  private backOn(ug: UGraphic): HColorOrPaint {
    const back = this.border.backgroundColor;
    if (back === undefined || isTransparent(back) || sameColor(back, defaultBackgroundOf(ug))) return HColors.none();
    return back;
  }

  /** @see TextBlockBordered.java:115-144 */
  drawU(ug: UGraphic): void {
    const back = this.backOn(ug);
    const color = (this.noBorder() ? back : this.border.borderColor) ?? HColors.none();
    if (!isTransparent(back) || !isTransparent(color)) {
      let boxed = ug.apply(new Back(back)).apply(new Fore(color));
      if (this.border.stroke !== undefined) boxed = boxed.apply(this.border.stroke);
      boxed.draw(this.getPolygonNormal(ug.getStringBounder()));
    }
    const left = this.margins.getLeft();
    const toDraw =
      this.textBlock instanceof SheetBlock2 ? this.textBlock.enlargeMe(left, this.margins.getRight()) : this.textBlock;
    toDraw.drawU(ug.apply(new Fore(color)).apply(new UTranslate(left, this.margins.getTop())));
  }

  /** @see TextBlockBordered.java:146-150 */
  private getPolygonNormal(stringBounder: StringBounder): URectangle {
    return URectangle.build(this.getTextWidth(stringBounder), this.getTextHeight(stringBounder)).rounded(
      this.border.cornersize,
    );
  }
}
