/**
 * `EntityImagePseudoState` — a history pseudo-state (`[H]`, `state h <<history>>`): a circle of `SIZE` with its letter
 * centred, styled by `DIAMOND.add(<diagram>)` with the entity's stereotype and the implicit `history` one.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImagePseudoState.java:60-137
 */
import type { Colors } from '../../abel/Colors.js';
import type { Entity } from '../../abel/Entity.js';
import { Display } from '../../klimt/creole/Display.js';
import { bridgeFontConfiguration } from '../../klimt/font/FontConfigurationBridge.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../../klimt/geom/HorizontalAlignment.js';
import { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import type { TextBlock } from '../../klimt/shape/TextBlock.js';
import { UEllipse } from '../../klimt/shape/UEllipse.js';
import type { UGraphic } from '../../klimt/UGraphic.js';
import { UTranslate } from '../../klimt/UTranslate.js';
import type { Style } from '../../style/Style.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import { getStyleName } from '../diagram-type-style-name.js';
import { ShapeType } from '../ShapeType.js';
import { AbstractEntityImage, type LeafImageSkinParam } from './AbstractEntityImage.js';
import { applyBack, applyFore, colorsGetColor, mergedStyleOf } from './leaf-image-support.js';

/** `H`, the shallow history's letter. @see EntityImagePseudoState.java:67-69 */
export const HISTORY_TEXT = 'H';

/** @see EntityImagePseudoState.java:60 */
export class EntityImagePseudoState extends AbstractEntityImage {
  /** @see EntityImagePseudoState.java:62 */
  static readonly SIZE = 22;

  /** @see EntityImagePseudoState.java:63 */
  private readonly desc: TextBlock;
  /** @see EntityImagePseudoState.java:64 */
  private readonly style: Style;
  /** @see EntityImagePseudoState.java:65 */
  private readonly colors: Colors;

  /**
   * The query with the entity's stereotype, then each implicit stereotype; the style merged from the current builder.
   * @see EntityImagePseudoState.java:67-69,88-102
   */
  constructor(entity: Entity, skinParam: LeafImageSkinParam, historyText: string = HISTORY_TEXT) {
    super(entity, skinParam);
    let query = this.getStyleQuery().withStereotype(entity.getStereotype());
    for (const implicit of this.getImplicitStereotypes()) query = query.withStereotype(implicit);

    this.style = mergedStyleOf(query, skinParam.getCurrentStyleBuilder());
    this.colors = entity.getColors();

    const fontConfiguration = this.style.getFontConfiguration(skinParam.getIHtmlColorSet(), this.colors);
    this.desc = Display.create(historyText).create(
      {
        fontConfiguration: bridgeFontConfiguration(fontConfiguration),
        spriteContainer: skinParam,
        atomOps: skinParam.atomOps,
      },
      HorizontalAlignment.CENTER,
    );
  }

  /** `DIAMOND.add(getStyleName())`. @see EntityImagePseudoState.java:71-74 */
  override getStyleQuery(): StyleQuery {
    return StyleQueries.DIAMOND.add(getStyleName(this.getEntity().getDiagramType()));
  }

  /**
   * Every history pseudo-state answers to `history`, so `.history { … }` reaches `[H]`, `<<history>>` and the deep
   * variant alike. @see EntityImagePseudoState.java:76-86
   */
  protected getImplicitStereotypes(): readonly string[] {
    return ['history'];
  }

  /** @see EntityImagePseudoState.java:104-107 */
  protected calculateDimensionSlow(_stringBounder: StringBounder): XDimension2D {
    return new XDimension2D(EntityImagePseudoState.SIZE, EntityImagePseudoState.SIZE);
  }

  /** @see EntityImagePseudoState.java:109-132 */
  drawU(ug0: UGraphic): void {
    const size = EntityImagePseudoState.SIZE;
    const circle = UEllipse.build(size, size);
    const set = this.getSkinParam().getIHtmlColorSet();

    const borderColor = colorsGetColor(this.colors, this.style, 'LineColor', set);
    const backgroundColor = colorsGetColor(this.colors, this.style, 'BackGroundColor', set);
    circle.setDeltaShadow(this.style.getShadowing());
    const ug = applyFore(applyBack(ug0.apply(this.style.getStroke(this.colors)), backgroundColor), borderColor);
    ug.draw(circle);

    const dimDesc = this.desc.calculateDimension(ug.getStringBounder());
    const x = (size - dimDesc.getWidth()) / 2;
    const y = (size - dimDesc.getHeight()) / 2;
    this.desc.drawU(ug.apply(new UTranslate(x, y)));
  }

  /** @see EntityImagePseudoState.java:134-136 */
  getShapeType(): ShapeType {
    return ShapeType.CIRCLE;
  }
}
