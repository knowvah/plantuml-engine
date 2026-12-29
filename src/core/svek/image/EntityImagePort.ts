/**
 * `EntityImagePort` — a component's port: a fixed square on its parent's border and its label centred above or below
 * it, above when the node sits in the upper half of the parent.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImagePort.java:64-143
 */
import type { Entity } from '../../abel/Entity.js';
import { RADIUS } from '../../abel/EntityPosition.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import { URectangle } from '../../klimt/shape/URectangle.js';
import type { UGraphic } from '../../klimt/UGraphic.js';
import { UStroke } from '../../klimt/UStroke.js';
import { UTranslate } from '../../klimt/UTranslate.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import type { ClusterLayout } from '../cluster-layout.js';
import { ShapeType } from '../ShapeType.js';
import { AbstractEntityImageBorder, type NodeCorners } from './AbstractEntityImageBorder.js';
import type { LeafImageSkinParam } from './AbstractEntityImage.js';
import { applyBack, applyFore, colorsGetColor, entityGroup, inGroup } from './leaf-image-support.js';

/** `getUStroke`. @see EntityImagePort.java:136-138 */
const PORT_THICKNESS = 1.5;

/** @see EntityImagePort.java:64 */
export class EntityImagePort extends AbstractEntityImageBorder {
  /** `super(leaf, parent, bibliotekon, FontParam.BOUNDARY)`. @see EntityImagePort.java:66-68 */
  constructor(
    leaf: Entity,
    parent: ClusterLayout | undefined,
    bibliotekon: NodeCorners,
    skinParam: LeafImageSkinParam,
  ) {
    super(leaf, parent, bibliotekon, skinParam);
  }

  /** @see EntityImagePort.java:70-73 */
  override getStyleQuery(): StyleQuery {
    return StyleQueries.PORT.add(this.getStyleName());
  }

  /** @see EntityImagePort.java:75-81 */
  private upPosition(): boolean {
    if (this.parent === undefined) return false;
    // `parent.getRectangleArea().getPointCenter()`: upstream dereferences both.
    const area = this.parent.getRectangleArea();
    if (area === undefined) throw new Error('NullPointerException: the parent cluster has no area');
    const node = this.bibliotekon.getNode(this.getEntity());
    if (node === undefined) throw new Error('NullPointerException: the port has no node');
    return node.getMinY() < area.y + area.height / 2;
  }

  /** @see EntityImagePort.java:83-87 */
  protected override calculateDimensionSlow(_stringBounder: StringBounder): XDimension2D {
    const sp = RADIUS * 2;
    return new XDimension2D(sp, sp);
  }

  /** @see EntityImagePort.java:89-93 */
  getMaxWidthFromLabelForEntryExit(stringBounder: StringBounder): number {
    return this.getDesc().calculateDimension(stringBounder).getWidth();
  }

  /** @see EntityImagePort.java:95-98 */
  private drawSymbol(ug: UGraphic): void {
    ug.draw(URectangle.build(RADIUS * 2, RADIUS * 2));
  }

  /** @see EntityImagePort.java:100-134 */
  drawU(ug: UGraphic): void {
    const desc = this.getDesc();
    const dimDesc = desc.calculateDimension(ug.getStringBounder());
    const x = 0 - (dimDesc.getWidth() - 2 * RADIUS) / 2;
    const y = this.upPosition() ? 0 - (2 * RADIUS + dimDesc.getHeight()) : 2 * RADIUS;

    inGroup(ug, entityGroup(this.getEntity(), 'entity', true), () => {
      desc.drawU(ug.apply(new UTranslate(x, y)));

      const style = this.getStyle();
      const colors = this.getEntity().getColors();
      const set = this.getSkinParam().getIHtmlColorSet();
      // The entity's own `BACK` and `LINE` first, then the style's (`:119-126`).
      const backcolor = colorsGetColor(colors, style, 'BackGroundColor', set);
      const borderColor = colorsGetColor(colors, style, 'LineColor', set);

      const symbolUg = applyBack(applyFore(ug, borderColor).apply(UStroke.withThickness(PORT_THICKNESS)), backcolor);
      this.drawSymbol(symbolUg);
    });
  }

  /** @see EntityImagePort.java:140-142 */
  override getShapeType(): ShapeType {
    return ShapeType.RECTANGLE_PORT;
  }
}
