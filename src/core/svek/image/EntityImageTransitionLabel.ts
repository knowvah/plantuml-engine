/**
 * `EntityImageTransitionLabel` — a `STATE_TRANSITION_LABEL` leaf (`stateDiagramEdgeLabelStyle node`, #235): the
 * transition's label drawn as a node. Its size is the label's text block plus {@link TRANSITION_LABEL_MARGIN} on every
 * side; it draws an unfilled, unstroked rectangle rounded {@link TRANSITION_LABEL_ROUND_CORNER}, then the text block
 * centred inside it. `drawU` opens no group, and the shape type is a plain rectangle ({@link TRANSITION_LABEL_SHAPE_TYPE}).
 *
 * {@link EntityImageTransitionLabel} is that image, which a description diagram draws (its node-style link labels are
 * the
 * same leaf type, `CommandLinkElement.java:462`). State still draws its own text block through
 * {@link drawTransitionLabel} until #303.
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
import { rect } from '../../svg-shapes.js';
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

/** A width and a height (`XDimension2D`). */
export interface TransitionLabelDim {
  readonly width: number;
  readonly height: number;
}

/**
 * `calculateDimensionSlow`: the text block plus the margin on every side. @see EntityImageTransitionLabel.java:83-93
 */
export function transitionLabelDimension(text: TransitionLabelDim): TransitionLabelDim {
  return { width: text.width + TRANSITION_LABEL_MARGIN * 2, height: text.height + TRANSITION_LABEL_MARGIN * 2 };
}

/**
 * `drawU` at the node's top-left `(x, y)`: the rectangle (no colour applied, so no fill and no stroke), then the text
 * block at the centred offset, drawn by `drawText(left, top)`. @see EntityImageTransitionLabel.java:95-108
 */
export function drawTransitionLabel(
  x: number,
  y: number,
  text: TransitionLabelDim,
  drawText: (left: number, top: number) => string,
): string {
  const total = transitionLabelDimension(text);
  const half = TRANSITION_LABEL_ROUND_CORNER / 2;
  const frame = rect(x, y, total.width, total.height, { fill: 'none', stroke: 'none', rx: half, ry: half });
  const xText = (total.width - text.width) / 2;
  const yText = (total.height - text.height) / 2;
  return frame + drawText(x + xText, y + yText);
}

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
