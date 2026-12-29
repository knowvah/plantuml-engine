/**
 * `EntityImageState2` — a `<<sdlreceive>>` state: the `frame` symbol's small form around the display, with an empty
 * stereotype block and no name. It opens no group and asks its style without the stereotype.
 *
 * `BodyFactory.create2` runs through {@link buildCreate2Name}, the construction `EntityImageDescription` gives its own
 * `create2` (one resolved font for the body's three slots, the style's `MinimumWidth` and wrap width).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageState2.java:58-110
 */
import type { Entity } from '../../abel/Entity.js';
import { SymbolContext } from '../../decoration/symbol/SymbolContext.js';
import { FRAME } from '../../decoration/symbol/USymbols.js';
import { bridgeFontConfiguration } from '../../klimt/font/FontConfigurationBridge.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { HorizontalAlignment, horizontalAlignmentFromString } from '../../klimt/geom/HorizontalAlignment.js';
import type { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import type { TextBlock } from '../../klimt/shape/TextBlock.js';
import { TextBlockUtils } from '../../klimt/shape/TextBlockUtils.js';
import type { UGraphic, UGraphicWithUrl } from '../../klimt/UGraphic.js';
import type { Style } from '../../style/Style.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import type { Url } from '../../url/Url.js';
import { ShapeType } from '../ShapeType.js';
import { AbstractEntityImage, type LeafImageSkinParam } from './AbstractEntityImage.js';
import { buildCreate2Name } from './EntityImageDescriptionName.js';
import { asPaintColor, mergedStyleOf } from './leaf-image-support.js';

/** The stereotype label that selects this image. @see GeneralImageBuilder.java:138-140 */
export const SDL_RECEIVE_LABEL = '<<sdlreceive>>';

/** @see EntityImageState2.java:58 */
export class EntityImageState2 extends AbstractEntityImage {
  private readonly url: Url | undefined;
  private readonly asSmall: TextBlock;

  /** @see EntityImageState2.java:64-80 */
  constructor(entity: Entity, skinParam: LeafImageSkinParam) {
    super(entity, skinParam);
    const symbol = FRAME;
    const style = this.getStyle();
    const set = skinParam.getIHtmlColorSet();
    // `getStyle().getSymbolContext(set)`: Style.java:281-292.
    const ctx = new SymbolContext(
      asPaintColor(style.value('BackGroundColor').asColor(set)),
      asPaintColor(style.value('LineColor').asColor(set)),
    )
      .withStroke(style.getStroke())
      .withShadow(style.getShadowing())
      .withCorner(style.value('RoundCorner').asDouble(), style.value('DiagonalCorner').asDouble());

    this.url = entity.getUrl99();
    const stereo = TextBlockUtils.empty(0, 0);

    const desc = buildCreate2Name(
      entity.getDisplay(),
      bridgeFontConfiguration(style.getFontConfiguration(set, entity.getColors())),
      skinParam.atomOps,
      undefined,
      { minimumWidth: style.value('MinimumWidth').asDouble(), wrapWidth: style.wrapWidth().getMaxWidth() },
    );

    const stereoAlignment =
      horizontalAlignmentFromString(skinParam.getValue('stereotypealignment')) ?? HorizontalAlignment.CENTER;
    this.asSmall = symbol.asSmall(TextBlockUtils.empty(0, 0), desc, stereo, ctx, stereoAlignment);
  }

  /** @see EntityImageState2.java:82-84 */
  private getStyle(): Style {
    return mergedStyleOf(this.getStyleQuery(), this.getSkinParam().getCurrentStyleBuilder());
  }

  /** @see EntityImageState2.java:86-89 */
  override getStyleQuery(): StyleQuery {
    return StyleQueries.STATE.add(this.getStyleName());
  }

  /** @see EntityImageState2.java:91-93 */
  getShapeType(): ShapeType {
    return ShapeType.RECTANGLE;
  }

  /** @see EntityImageState2.java:95-98 */
  protected calculateDimensionSlow(stringBounder: StringBounder): XDimension2D {
    return this.asSmall.calculateDimension(stringBounder);
  }

  /** @see EntityImageState2.java:100-108 */
  drawU(ug: UGraphic): void {
    const withUrl = ug as UGraphicWithUrl<Url>;
    if (this.url !== undefined) withUrl.startUrl?.(this.url);

    this.asSmall.drawU(ug);

    if (this.url !== undefined) withUrl.closeUrl?.();
  }
}
