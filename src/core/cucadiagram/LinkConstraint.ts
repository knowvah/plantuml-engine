import type { Link } from '../abel/Link.js';
import type { Display } from '../klimt/creole/Display.js';
import { HColors } from '../klimt/color/HColors.js';
import { Fore } from '../klimt/Fore.js';
import { HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import type { XPoint2D } from '../klimt/geom/XPoint2D.js';
import { ULine } from '../klimt/shape/ULine.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import { UStroke } from '../klimt/UStroke.js';
import { UTranslate } from '../klimt/UTranslate.js';
import { arrowFontConfiguration } from '../skin/SkinParamFont.js';
import type { LeafImageSkinParam } from '../svek/image/AbstractEntityImage.js';

/** `new UStroke(3, 3, 1)`. @see LinkConstraint.java:94 */
const DASH = 3;

/**
 * LinkConstraint — the paired-link `{constraint}` label drawn between
 * two links. `CucaDiagram#constraintOnLinks` constructs one and hangs
 * it on both links; the svek assembly later positions (`setPosition`)
 * and draws (`drawMe`) it.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/cucadiagram/LinkConstraint.java:53
 */
export class LinkConstraint {
  /** @see cucadiagram/LinkConstraint.java:55-57 */
  private readonly link1: Link;
  private readonly link2: Link;
  private readonly display: Display;

  /** @see cucadiagram/LinkConstraint.java:59-62 */
  private x1 = 0;
  private y1 = 0;
  private x2 = 0;
  private y2 = 0;

  /** @see cucadiagram/LinkConstraint.java:64-68 */
  constructor(link1: Link, link2: Link, display: Display) {
    this.link1 = link1;
    this.link2 = link2;
    this.display = display;
  }

  /** @see cucadiagram/LinkConstraint.java:70-80 */
  setPosition(link: Link, pt: XPoint2D): void {
    if (link === this.link1) {
      this.x1 = pt.getX();
      this.y1 = pt.getY();
    } else if (link === this.link2) {
      this.x2 = pt.getX();
      this.y2 = pt.getY();
    } else {
      throw new Error('IllegalArgumentException');
    }
  }

  /** Port-only: both ends as they stand, to be put back before the pass is drawn again (`svek-draw-state.ts`). */
  keepPosition(): () => void {
    const { x1, y1, x2, y2 } = this;
    return () => {
      this.x1 = x1;
      this.y1 = y1;
      this.x2 = x2;
      this.y2 = y2;
    };
  }

  /**
   * The dashed line between the two positions and the label centred on it; nothing while either is still (0, 0). The
   * positions outlive a drawing: the first of the two links draws to where the last pass left the other.
   * @see cucadiagram/LinkConstraint.java:82-104
   */
  drawMe(ug: UGraphic, skinParam: LeafImageSkinParam): void {
    if (this.x1 === 0 && this.y1 === 0) return;
    if (this.x2 === 0 && this.y2 === 0) return;

    const dashed = ug.apply(new Fore(HColors.BLACK)).apply(new UStroke(DASH, DASH, 1));
    dashed.apply(new UTranslate(this.x1, this.y1)).draw(new ULine(this.x2 - this.x1, this.y2 - this.y1));

    const label = this.display.create(
      { fontConfiguration: arrowFontConfiguration(skinParam), spriteContainer: skinParam, atomOps: skinParam.atomOps },
      HorizontalAlignment.CENTER,
    );
    const dimLabel = label.calculateDimension(ug.getStringBounder());
    const x = (this.x1 + this.x2) / 2 - dimLabel.getWidth() / 2;
    const y = (this.y1 + this.y2) / 2 - dimLabel.getHeight() / 2;
    label.drawU(dashed.apply(new UTranslate(x, y)));
  }
}
