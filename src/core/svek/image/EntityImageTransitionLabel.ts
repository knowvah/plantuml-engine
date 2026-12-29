/**
 * `EntityImageTransitionLabel` — a `STATE_TRANSITION_LABEL` leaf (`stateDiagramEdgeLabelStyle node`, #235): the
 * transition's label drawn as a node. Its size is the label's text block plus {@link TRANSITION_LABEL_MARGIN} on every
 * side; it draws an unfilled, unstroked rectangle rounded {@link TRANSITION_LABEL_ROUND_CORNER}, then the text block
 * centred inside it. `drawU` opens no group, and the shape type is a plain rectangle ({@link TRANSITION_LABEL_SHAPE_TYPE}).
 *
 * A state diagram and a description diagram both draw it (a description diagram's node-style link labels are the same
 * leaf type, `CommandLinkElement.java:462`).
 *
 * The dimension fallback (`:94-97`, 20 x 20 when measuring throws) is not ported: a measured text block cannot throw.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageTransitionLabel.java:55-114
 */
import type { Entity } from '../../abel/Entity.js';
import { Display } from '../../klimt/creole/Display.js';
import { bridgeFontConfiguration } from '../../klimt/font/FontConfigurationBridge.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../../klimt/geom/HorizontalAlignment.js';
import type { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import type { TextBlock } from '../../klimt/shape/TextBlock.js';
import { URectangle } from '../../klimt/shape/URectangle.js';
import type { UGraphic } from '../../klimt/UGraphic.js';
import { UTranslate } from '../../klimt/UTranslate.js';
import { ShapeType } from '../ShapeType.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import type { Stereotype } from '../../stereo/Stereotype.js';
import { AbstractEntityImage, type LeafImageSkinParam } from './AbstractEntityImage.js';
import { mergedStyleOf } from './leaf-image-support.js';

/**
 * The label's font query, merged over the skin param's current builder, so the label takes the arrow style's font as an
 * edge label does. It names `stateDiagram` whatever the diagram, a description one included.
 * @see EntityImageTransitionLabel.java:65-69
 */
export function transitionLabelStyleQuery(stereotype: Stereotype | undefined): StyleQuery {
  return StyleQueries.ARROW.add('stateDiagram').withStereotype(stereotype);
}

/** @see EntityImageTransitionLabel.java:58 */
export const TRANSITION_LABEL_MARGIN = 4;

/** `URectangle.build(w, h).rounded(5)` (`:101`); the SVG writes half of it as `rx`/`ry`. */
export const TRANSITION_LABEL_ROUND_CORNER = 5;

/** `getShapeType()` is `ShapeType.RECTANGLE` (`:110-112`): DOT `shape=rect`, not rounded. */
export const TRANSITION_LABEL_SHAPE_TYPE = ShapeType.RECTANGLE;

/** @see EntityImageTransitionLabel.java:55-114 */
export class EntityImageTransitionLabel extends AbstractEntityImage {
  private readonly textBlock: TextBlock;

  /** The display, else the entity's name, centred. @see EntityImageTransitionLabel.java:60-81 */
  constructor(entity: Entity, skinParam: LeafImageSkinParam) {
    super(entity, skinParam);

    const style = mergedStyleOf(transitionLabelStyleQuery(entity.getStereotype()), skinParam.getCurrentStyleBuilder());
    const fontConfiguration = bridgeFontConfiguration(style.getFontConfiguration(skinParam.getIHtmlColorSet()));
    const display = Display.isNull(entity.getDisplay()) ? Display.create(entity.getName()) : entity.getDisplay();
    this.textBlock = display.create(
      { fontConfiguration, spriteContainer: skinParam, atomOps: skinParam.atomOps },
      HorizontalAlignment.CENTER,
    );
  }

  /** @see EntityImageTransitionLabel.java:83-93 */
  protected calculateDimensionSlow(stringBounder: StringBounder): XDimension2D {
    return this.textBlock.calculateDimension(stringBounder).delta(TRANSITION_LABEL_MARGIN * 2);
  }

  /** @see EntityImageTransitionLabel.java:95-108 */
  drawU(ug: UGraphic): void {
    const stringBounder = ug.getStringBounder();
    const dimTotal = this.calculateDimension(stringBounder);
    const dimText = this.textBlock.calculateDimension(stringBounder);
    ug.draw(URectangle.build(dimTotal.getWidth(), dimTotal.getHeight()).rounded(TRANSITION_LABEL_ROUND_CORNER));

    const xText = (dimTotal.getWidth() - dimText.getWidth()) / 2;
    const yText = (dimTotal.getHeight() - dimText.getHeight()) / 2;
    this.textBlock.drawU(ug.apply(new UTranslate(xText, yText)));
  }

  getShapeType(): ShapeType {
    return TRANSITION_LABEL_SHAPE_TYPE;
  }
}
