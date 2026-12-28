/**
 * `AbstractEntityImageBorder` — the image of a leaf that sits on its parent group's border (an entry or exit point, a
 * pin, an expansion node, a port): sized by its `EntityPosition`, with a centred label its subclass places.
 *
 * `fontParam` is taken and not read, as upstream: `getDesc` builds the font from the style.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/AbstractEntityImageBorder.java:55-93
 */
import type { Entity } from '../../abel/Entity.js';
import { fontConfigurationOf } from '../../abel/entity-state-description.js';
import { EntityPosition, getDimension, getShapeType } from '../../abel/EntityPosition.js';
import type { StringBounder } from '../../klimt/font/StringBounder.js';
import { HorizontalAlignment } from '../../klimt/geom/HorizontalAlignment.js';
import type { Rankdir } from '../../klimt/geom/Rankdir.js';
import type { XDimension2D } from '../../klimt/geom/XDimension2D.js';
import type { TextBlock } from '../../klimt/shape/TextBlock.js';
import type { Style } from '../../style/Style.js';
import type { ClusterLayout } from '../cluster-layout.js';
import type { ShapeType } from '../ShapeType.js';
import { AbstractEntityImage, type LeafImageSkinParam } from './AbstractEntityImage.js';
import { mergedStyleOf } from './leaf-image-support.js';

/** The slice of `Bibliotekon` a border image reads: the solved corner of its own node. */
export interface NodeCorners {
  getNode(entity: Entity): { getMinY(): number } | undefined;
}

/** @see AbstractEntityImageBorder.java:55 */
export abstract class AbstractEntityImageBorder extends AbstractEntityImage {
  /** @see AbstractEntityImageBorder.java:56-59 */
  readonly entityPosition: EntityPosition;
  protected readonly parent: ClusterLayout | undefined;
  protected readonly bibliotekon: NodeCorners;
  protected readonly rankdir: Rankdir;

  /** @see AbstractEntityImageBorder.java:66-76 */
  constructor(
    leaf: Entity,
    parent: ClusterLayout | undefined,
    bibliotekon: NodeCorners,
    skinParam: LeafImageSkinParam,
  ) {
    super(leaf, skinParam);
    this.parent = parent;
    this.bibliotekon = bibliotekon;
    this.entityPosition = leaf.getEntityPosition();
    this.rankdir = skinParam.getRankdir();

    if (this.entityPosition === EntityPosition.NORMAL) throw new Error('IllegalArgumentException');
  }

  /** @see AbstractEntityImageBorder.java:61-64 */
  protected getStyle(): Style {
    const stereotype = this.getEntity().getStereotype();
    return mergedStyleOf(this.getStyleQuery().withStereotype(stereotype), this.getSkinParam().getCurrentStyleBuilder());
  }

  /** `FontConfiguration.create(getSkinParam(), getStyle())`, centred. @see AbstractEntityImageBorder.java:78-82 */
  protected getDesc(): TextBlock {
    const skinParam = this.getSkinParam();
    const fontConfiguration = fontConfigurationOf(skinParam, this.getStyle());
    return this.getEntity()
      .getDisplay()
      .create(
        { fontConfiguration, spriteContainer: skinParam, atomOps: skinParam.atomOps },
        HorizontalAlignment.CENTER,
      );
  }

  /** @see AbstractEntityImageBorder.java:84-87 */
  protected calculateDimensionSlow(_stringBounder: StringBounder): XDimension2D {
    return getDimension(this.entityPosition, this.rankdir);
  }

  /** @see AbstractEntityImageBorder.java:89-91 */
  getShapeType(): ShapeType {
    return getShapeType(this.entityPosition);
  }
}
