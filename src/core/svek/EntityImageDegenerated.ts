/**
 * `EntityImageDegenerated`: what `GraphvizImageBuilder#buildImage` returns for a diagram with exactly one leaf, no
 * link and no group: the leaf's own image, translated by `delta` and padded by `delta` on every side, with no
 * graphviz pass. The draw ends with an invisible `UEmpty(delta, delta)` at the far corner, which the ink measure
 * sees.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/EntityImageDegenerated.java:46-111
 */
import { closeElement, startElement } from '../klimt/drawing/element-mark.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { XDimension2D } from '../klimt/geom/XDimension2D.js';
import { UEmpty } from '../klimt/shape/UEmpty.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import { UTranslate } from '../klimt/UTranslate.js';

/** `delta`. @see EntityImageDegenerated.java:49 */
export const DEGENERATED_DELTA = 7;

/** @see EntityImageDegenerated.java:46 */
export class EntityImageDegenerated implements TextBlock {
  private readonly orig: TextBlock;
  private readonly uid: string;

  /**
   * `uid` is port-only: the uid of the leaf, which `drawU` names to a graphic that keeps the elements of a drawing
   * apart (`klimt/drawing/element-mark.ts`), as `SvekResult` names the leaves of a pass.
   * @see EntityImageDegenerated.java:51-54
   */
  constructor(orig: TextBlock, uid: string) {
    this.orig = orig;
    this.uid = uid;
  }

  /**
   * Port-only: the wrapped image, which description's lone-leaf page draws at `delta` itself. No upstream member:
   * `drawU` is the only reader there.
   */
  getOrig(): TextBlock {
    return this.orig;
  }

  /** `orig.calculateDimension(stringBounder).delta(delta * 2, delta * 2)`. @see EntityImageDegenerated.java:66-69 */
  calculateDimension(stringBounder: StringBounder): XDimension2D {
    const dim = this.orig.calculateDimension(stringBounder);
    return new XDimension2D(dim.getWidth() + DEGENERATED_DELTA * 2, dim.getHeight() + DEGENERATED_DELTA * 2);
  }

  private sizeOfOrig(stringBounder: StringBounder): { width: number; height: number } {
    const dim = this.orig.calculateDimension(stringBounder);
    return { width: dim.getWidth(), height: dim.getHeight() };
  }

  /** @see EntityImageDegenerated.java:83-88 */
  drawU(ug: UGraphic): void {
    const at = ug.apply(new UTranslate(DEGENERATED_DELTA, DEGENERATED_DELTA));
    startElement(at, { uid: this.uid, ...this.sizeOfOrig(ug.getStringBounder()) });
    this.orig.drawU(at);
    closeElement(ug);

    const dim = this.calculateDimension(ug.getStringBounder());
    ug.apply(new UTranslate(dim.getWidth() - DEGENERATED_DELTA, dim.getHeight() - DEGENERATED_DELTA)).draw(
      new UEmpty(DEGENERATED_DELTA, DEGENERATED_DELTA),
    );
  }
}
