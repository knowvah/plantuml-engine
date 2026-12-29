/**
 * `EntityImageStateBorder` — a state's entry point, exit point, pin or expansion node: the position's mark at the
 * node's corner and its label centred above or below it, above when the node sits in the upper half of its parent.
 * It opens no group.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageStateBorder.java:58-116
 */
import { ColorType } from '../../abel/ColorType.js';
import type { Entity } from '../../abel/Entity.js';
import { drawSymbol, RADIUS } from '../../abel/EntityPosition.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import type { UGraphic } from '../../klimt/UGraphic.js';
import { UStroke } from '../../klimt/UStroke.js';
import { UTranslate } from '../../klimt/UTranslate.js';
import { StyleQueries } from '../../style/StyleQueries.js';
import type { StyleQuery } from '../../style/StyleQuery.js';
import type { ClusterLayout } from '../cluster-layout.js';
import { AbstractEntityImageBorder, type NodeCorners } from './AbstractEntityImageBorder.js';
import type { LeafImageSkinParam } from './AbstractEntityImage.js';
import { applyBack, applyFore, asPaintColor, isPaintColorTransparent, styleColor } from './leaf-image-support.js';

/** `getUStroke`. @see EntityImageStateBorder.java:106-108 */
const BORDER_THICKNESS = 1.5;

/** @see EntityImageStateBorder.java:58 */
export class EntityImageStateBorder extends AbstractEntityImageBorder {
  /** `super(leaf, stateParent, bibliotekon, FontParam.STATE)`. @see EntityImageStateBorder.java:60-62 */
  constructor(
    leaf: Entity,
    stateParent: ClusterLayout | undefined,
    bibliotekon: NodeCorners,
    skinParam: LeafImageSkinParam,
  ) {
    super(leaf, stateParent, bibliotekon, skinParam);
  }

  /** @see EntityImageStateBorder.java:64-67 */
  override getStyleQuery(): StyleQuery {
    return StyleQueries.STATEDIAG_STATE;
  }

  /** @see EntityImageStateBorder.java:69-76 */
  private upPosition(): boolean {
    const area = this.parent?.getRectangleArea();
    if (this.parent === undefined) return false;
    // `parent.getRectangleArea().getPointCenter()`: upstream dereferences both.
    if (area === undefined) throw new Error('NullPointerException: the parent cluster has no area');
    const node = this.bibliotekon.getNode(this.getEntity());
    if (node === undefined) throw new Error('NullPointerException: the border leaf has no node');
    return node.getMinY() < area.y + area.height / 2;
  }

  /** @see EntityImageStateBorder.java:78-104 */
  drawU(ug: UGraphic): void {
    const desc = this.getDesc();
    const dimDesc = desc.calculateDimension(ug.getStringBounder());
    const x = 0 - (dimDesc.getWidth() - 2 * RADIUS) / 2;
    const y = this.upPosition() ? 0 - (2 * RADIUS + dimDesc.getHeight()) : 2 * RADIUS;
    desc.drawU(ug.apply(new UTranslate(x, y)));

    const style = this.getStyle();
    const skinParam = this.getSkinParam();
    const set = skinParam.getIHtmlColorSet();
    const borderColor = styleColor(style, 'LineColor', set);
    const own = this.getEntity().getColors().getColor(ColorType.BACK);
    let backcolor = own === undefined ? styleColor(style, 'BackGroundColor', set) : asPaintColor(own);
    if (isPaintColorTransparent(backcolor)) backcolor = asPaintColor(skinParam.getBackgroundColor());

    const symbolUg = applyBack(applyFore(ug.apply(UStroke.withThickness(BORDER_THICKNESS)), borderColor), backcolor);
    drawSymbol(this.entityPosition, symbolUg, this.rankdir);
  }

  /** @see EntityImageStateBorder.java:110-114 */
  getMaxWidthFromLabelForEntryExit(stringBounder: StringBounder): number {
    return this.getDesc().calculateDimension(stringBounder).getWidth();
  }
}
