/**
 * `EntityImageTips`: the member tips of one side of a class (`note left of A::member`), stacked in one node, each an
 * `Opale` whose notch points at its member's row in the host.
 *
 * `drawU` reads the registry it was built with: the host is `bibliotekon.getOnlyOther`, and each tip's anchor is the
 * host image's `getInnerPosition` of the member `getBestMatch` picks. A host with no node, a member that matches no
 * row and a row with no inner position each end the draw, the later tips with it.
 *
 * The two `System.err.println` of upstream's early returns are not ported: `src/` writes nothing to a console.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageTips.java:68-205
 */
import { ColorType } from '../../abel/ColorType.js';
import { Direction, getInv } from '../../abel/Direction.js';
import type { Entity } from '../../abel/Entity.js';
import { Position, reverseDirection } from '../../abel/Position.js';
import type { Tip } from '../../abel/Tip.js';
import { BodyFactory } from '../../cucadiagram/BodyFactory.js';
import { UGraphicStencil } from '../../klimt/drawing/UGraphicStencil.js';
import { bridgeFontConfiguration } from '../../klimt/font/FontConfigurationBridge.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../../klimt/geom/HorizontalAlignment.js';
import { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import { XPoint2D } from '../../klimt/geom/XPoint2D.js';
import type { XRectangle2D } from '../../klimt/geom/XRectangle2D.js';
import type { UGraphic } from '../../klimt/UGraphic.js';
import { UTranslate } from '../../klimt/UTranslate.js';
import type { Stereotype } from '../../stereo/Stereotype.js';
import type { Style } from '../../style/Style.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import { ShapeType } from '../ShapeType.js';
import { AbstractEntityImage, type LeafImageSkinParam } from './AbstractEntityImage.js';
import { asPaintColor, mergedStyleOf, styleColor, type PaintColor } from './leaf-image-support.js';
import { Opale } from './Opale.js';

/** A tips image's own node and the node its one link reaches. */
interface TipsNodes {
  readonly nodeMe: TipsNode;
  readonly nodeOther: TipsNode;
}

/** @see EntityImageTips.java:72 */
const Y_SPACING = 10;

/** The node of the host: where it is, the member a tip names, and that member's row in its image. */
export interface TipsNode {
  getPosition(): { readonly x: number; readonly y: number };
  getBestMatch(candidate: string): string | undefined;
  getImage(): { getInnerPosition?(member: string, stringBounder: StringBounder): XRectangle2D | undefined };
}

/** The slice of `Bibliotekon` this image reads. @see EntityImageTips.java:135-146 */
export interface TipsBibliotekon {
  getOnlyOther(entity: Entity): Entity | undefined;
  getNode(entity: Entity): TipsNode | undefined;
}

/** @see EntityImageTips.java:68 */
export class EntityImageTips extends AbstractEntityImage {
  /** @see EntityImageTips.java:74-77 */
  constructor(
    entity: Entity,
    skinParam: LeafImageSkinParam,
    private readonly bibliotekon: TipsBibliotekon,
  ) {
    super(entity, skinParam);
  }

  /** Each tip resolves its own style: one entity holds every tip of a side. @see EntityImageTips.java:86-88 */
  private getStyleFor(tip: Tip): Style {
    return mergedStyleOf(this.getStyleQueryFor(tip.getStereotype()), this.getSkinParam().getCurrentStyleBuilder());
  }

  /** @see EntityImageTips.java:90-92 */
  private getStyleQueryFor(stereotype: Stereotype | undefined): StyleQuery {
    return StyleQueries.NOTE.add(this.getStyleName()).withStereotype(stereotype);
  }

  /** @see EntityImageTips.java:94-100 */
  private getNoteBackgroundColor(tip: Tip, style: Style): PaintColor {
    const fromTip = tip.getColors().getColor(ColorType.BACK);
    if (fromTip === undefined) return styleColor(style, 'BackGroundColor', this.getSkinParam().getIHtmlColorSet());

    return asPaintColor(fromTip);
  }

  /** @see EntityImageTips.java:102-105 */
  override getStyleQuery(): StyleQuery {
    return this.getStyleQueryFor(this.getStereo());
  }

  /** @see EntityImageTips.java:107-112 */
  private getPosition(): Position {
    if (this.getEntity().getName().endsWith(Position.RIGHT)) return Position.RIGHT;

    return Position.LEFT;
  }

  /** @see EntityImageTips.java:114-116 */
  getShapeType(): ShapeType {
    return ShapeType.RECTANGLE;
  }

  /** @see EntityImageTips.java:118-130 */
  protected calculateDimensionSlow(stringBounder: StringBounder): XDimension2D {
    let width = 0;
    let height = 0;
    for (const tip of this.getEntity().getTips().values()) {
      const dim = this.getOpale(tip).calculateDimension(stringBounder);
      height += dim.getHeight();
      height += Y_SPACING;
      width = Math.max(width, dim.getWidth());
    }
    return new XDimension2D(width, height);
  }

  /** This image's node and the node of the entity its one link reaches. @see EntityImageTips.java:135-143 */
  private nodes(): TipsNodes | undefined {
    const tmp = this.getEntity();
    const other = this.bibliotekon.getOnlyOther(tmp);
    if (other === undefined) return undefined;

    // `nodeMe` is this image's own node: the registry that draws it holds it.
    const nodeMe = this.bibliotekon.getNode(this.getEntity())!;
    const nodeOther = this.bibliotekon.getNode(other);
    return nodeOther === undefined ? undefined : { nodeMe, nodeOther };
  }

  /** @see EntityImageTips.java:132-187 */
  drawU(ug: UGraphic): void {
    const stringBounder = ug.getStringBounder();
    const nodes = this.nodes();
    if (nodes === undefined) return;
    const { nodeMe, nodeOther } = nodes;

    const positionOther = nodeOther.getPosition();
    const position = this.getPosition();
    let direction = reverseDirection(position);
    const positionMe = nodeMe.getPosition();
    let height = 0;
    for (const [member, tip] of this.getEntity().getTips()) {
      const bestMatch = nodeOther.getBestMatch(member);
      if (bestMatch === undefined) return;
      const memberPosition = nodeOther.getImage().getInnerPosition?.(bestMatch, stringBounder);
      if (memberPosition === undefined) return;

      const opale = this.getOpale(tip);
      const dim = opale.calculateDimension(stringBounder);
      const pp1 = new XPoint2D(0, dim.getHeight() / 2);
      let x = positionOther.x - positionMe.x;
      if (direction === Direction.RIGHT && x < 0) direction = getInv(direction);

      if (direction === Direction.LEFT) x += memberPosition.getMaxX();
      else x += memberPosition.getMinX();

      const y = positionOther.y - positionMe.y - height + memberPosition.getCenterY();
      const pp2 = new XPoint2D(x, y);
      opale.setOpale(direction, pp1, pp2);
      opale.drawU(UGraphicStencil.create(ug, dim));
      ug = ug.apply(UTranslate.dy(dim.getHeight() + Y_SPACING));
      height += dim.getHeight();
      height += Y_SPACING;
    }
  }

  /** @see EntityImageTips.java:189-203 */
  private getOpale(tip: Tip): Opale {
    const skinParam = this.getSkinParam();
    const style = this.getStyleFor(tip);
    const noteBackgroundColor = this.getNoteBackgroundColor(tip, style);
    const borderColor = styleColor(style, 'LineColor', skinParam.getIHtmlColorSet());

    const shadowing = style.getShadowing();
    const fc = bridgeFontConfiguration(style.getFontConfiguration(skinParam.getIHtmlColorSet()));
    const stroke = style.getStroke();

    const textBlock = BodyFactory.create3(
      tip.getDisplay(),
      { skinParam, align: HorizontalAlignment.LEFT, titleConfig: fc, lineBreakStrategy: style.wrapWidth() },
      {
        defaultThickness: style.value('LineThickness').asDouble(),
        minimumWidth: style.value('MinimumWidth').asDoubleDefaultTo(0),
      },
      skinParam.atomOps,
    );
    return new Opale(shadowing, borderColor, noteBackgroundColor, textBlock, true, stroke);
  }
}
