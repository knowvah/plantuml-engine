/**
 * EntityImageProtected: a class image with a clear border around it, which its {@link Neighborhood} draws in
 * (`skinparam groupInheritance`).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/EntityImageProtected.java:47-108
 */
import type { ContactLines, Neighborhood } from '../dot/Neighborhood.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { XDimension2D } from '../klimt/geom/XDimension2D.js';
import { XRectangle2D } from '../klimt/geom/XRectangle2D.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import { UTranslate } from '../klimt/UTranslate.js';
import { ClassCastException, NullPointerException } from '../real/AbstractReal.js';
import type { Margins } from './image/EntityImageDescriptionSupport.js';
import type { Ports } from './Ports.js';
import type { ShapeType } from './ShapeType.js';
import type { SvekNodeImage } from './SvekNode.js';

/** `TextBlock#getInnerPosition`, which the port's `SvekNodeImage` does not declare. */
interface WithInnerPosition {
  getInnerPosition?(member: string, stringBounder: StringBounder): XRectangle2D | undefined;
}

/** It answers no magnetic border of its own (`IEntityImage`'s default), whatever the wrapped image has. */
export class EntityImageProtected implements SvekNodeImage {
  private readonly orig: SvekNodeImage;
  private readonly border: number;
  private readonly bibliotekon: ContactLines;
  private readonly neighborhood: Neighborhood;

  /** @see EntityImageProtected.java:61-66 */
  constructor(orig: SvekNodeImage, border: number, neighborhood: Neighborhood, bibliotekon: ContactLines) {
    this.orig = orig;
    this.border = border;
    this.bibliotekon = bibliotekon;
    this.neighborhood = neighborhood;
  }

  /**
   * The wrapped image's, moved by the border. A member the image does not hold has none, which upstream dereferences.
   * @see EntityImageProtected.java:55-59
   */
  getInnerPosition(member: string, stringBounder: StringBounder): XRectangle2D {
    const result = (this.orig as WithInnerPosition).getInnerPosition?.(member, stringBounder);
    if (result === undefined)
      throw new NullPointerException(`NullPointerException: the protected image holds no member ${member}`);
    return new XRectangle2D(
      result.getMinX() + this.border,
      result.getMinY() + this.border,
      result.getWidth(),
      result.getHeight(),
    );
  }

  /** @see EntityImageProtected.java:68-70 */
  isHidden(): boolean {
    return this.orig.isHidden();
  }

  /** @see EntityImageProtected.java:76-80 */
  calculateDimension(stringBounder: StringBounder): XDimension2D {
    const dim = this.orig.calculateDimension(stringBounder);
    return new XDimension2D(dim.getWidth() + 2 * this.border, dim.getHeight() + 2 * this.border);
  }

  /** @see EntityImageProtected.java:82-84 */
  drawU(ug: UGraphic): void {
    this.orig.drawU(ug.apply(new UTranslate(this.border, this.border)));
  }

  /** The neighbourhood of the node standing at (`minX`, `minY`). @see EntityImageProtected.java:86-89 */
  drawUntranslated(ug: UGraphic, minX: number, minY: number): void {
    const dim = this.orig.calculateDimension(ug.getStringBounder());
    this.neighborhood.drawU(ug, minX + this.border, minY + this.border, this.bibliotekon, dim);
  }

  /** @see EntityImageProtected.java:91-93 */
  getShapeType(): ShapeType {
    return this.orig.getShapeType();
  }

  /** @see EntityImageProtected.java:95-97 */
  getShield(stringBounder: StringBounder): Margins {
    return this.orig.getShield(stringBounder);
  }

  /** @see EntityImageProtected.java:99-101 */
  getOverscanX(stringBounder: StringBounder): number {
    return this.orig.getOverscanX(stringBounder);
  }

  /** `((WithPorts) orig).getPorts(stringBounder)`: the wrapped image's, unshifted. @see EntityImageProtected.java:103-106 */
  getPorts(stringBounder: StringBounder): Ports {
    if (this.orig.getPorts === undefined) throw new ClassCastException('ClassCastException: the image has no ports');
    return this.orig.getPorts(stringBounder);
  }
}
