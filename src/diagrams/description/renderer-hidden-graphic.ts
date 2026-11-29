/**
 * cmde T9 (#272): what a hidden leaf writes. `SvekResult#drawU` draws every node, a hidden one through
 * `ug.apply(UHidden.HIDDEN)` (`svek/SvekResult.java:84`); `AbstractUGraphic#draw` writes a `UComment` before it tests
 * the hidden flag (`klimt/drawing/AbstractUGraphic.java:199-202`, the test at `:217`), so every other shape is
 * suppressed; and the entity's `<g>` stays empty, which `SvgGraphics#closeTopPendingElement` never appends
 * (`klimt/drawing/svg/SvgGraphics.java:1197-1202`). A hidden leaf therefore leaves exactly its image's
 * `<!--entity X-->` comment, or nothing (a note's image writes none).
 *
 * Core klimt has no `UHidden` (`UParam.ts`), so this graphic stands for `ug.apply(UHidden.HIDDEN)` on the real pass:
 * it passes comments through and drops every other shape, group and link, as the drivers would.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/drawing/AbstractUGraphic.java:189-220
 */
import type { UChange } from '../../core/klimt/UChange.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import type { UShape } from '../../core/klimt/UShape.js';
import { UGraphicDelegator } from '../../core/klimt/drawing/UGraphicDelegator.js';
import { UComment } from '../../core/klimt/shape/UComment.js';

/** A graphic whose param is hidden: only comments reach the wrapped graphic. */
export class UGraphicHidden extends UGraphicDelegator {
  constructor(ug: UGraphic) {
    super(ug);
  }

  apply(change: UChange): UGraphic {
    return new UGraphicHidden(this.getUg().apply(change));
  }

  override draw(shape: UShape): void {
    if (shape instanceof UComment) super.draw(shape);
  }

  /** An empty `<g>` is never appended (`SvgGraphics.java:1197-1202`). */
  override startGroup(): void {}

  override closeGroup(): void {}

  /** A hidden leaf's link wraps nothing visible; its `<a>` is empty and dropped like the group. */
  override startUrl(): void {}

  override closeUrl(): void {}
}
