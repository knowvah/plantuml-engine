/**
 * `LimitFinder` shape rules for the class ink walk — the primitive
 * `InkBox` and one function per klimt shape the class engine draws, split
 * out of `class-ink-box.ts` when that module passed the 500-line cap.
 *
 * Every rule here is the jar's own, cited at its own definition;
 * `class-ink-box.ts` composes them into a classifier/namespace/edge walk and
 * owns the document-margin constants.
 */

/** `LimitFinder#drawUPolygon`'s own `x`-only padding quirk
 *  (`HACK_X_FOR_POLYGON = 10` upstream, `LimitFinder.java:169`) --
 *  duplicated here rather than imported (`core/klimt/drawing/LimitFinder.ts`
 *  keeps the SAME constant private), per this module's own klimt-free-module
 *  convention (see `JAR_INK_MARGIN`'s doc comment above). */
export const HACK_X_FOR_POLYGON = 10;

export interface InkBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export function newInkBox(): InkBox {
  return { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
}

export function addPoint(box: InkBox, x: number, y: number): void {
  if (x < box.minX) box.minX = x;
  if (y < box.minY) box.minY = y;
  if (x > box.maxX) box.maxX = x;
  if (y > box.maxY) box.maxY = y;
}

/** `LimitFinder#drawUPath` — plain bounding box, no inset. Used for
 *  namespace cluster outlines (rounded-corner `UPath`, not a `URectangle`
 *  upstream — `Cluster.java`/`svek/GroupPngMakerActivity`-family draw). */
export function addPlainInk(box: InkBox, x: number, y: number, w: number, h: number): void {
  addPoint(box, x, y);
  addPoint(box, x + w, y + h);
}

/**
 * G2 N60 (item 42): `LimitFinder#drawUPolygon` -- `x` padded by
 * `HACK_X_FOR_POLYGON` on BOTH sides, `y` unpadded. `USymbolFolder#asBig`
 * draws its outline as a `UPolygon` (not the default rounded-arc `UPath`)
 * whenever `roundCorner=0`, which `Cluster.java`'s own `strictUmlStyle()`
 * check forces unconditionally (`class-namespace-shape.ts#renderNamespaceFolder`'s
 * own `theme.strictUml === true` branch -- the `<polygon>` vs `<path>`
 * dispatch this ink rule must mirror). Jar-verified via a debug-instrumented
 * local oracle build (`SvekResult#calculateDimension`/`LimitFinder
 * #drawUPolygon` traced directly, `plans/g2-class-svg/ledger.md` N60):
 * `jinibe-02-tebi269`'s real `LimitFinder` ink walk gave `minX=6` (`16 -
 * HACK_X_FOR_POLYGON`), `maxX=74` (`64 + HACK_X_FOR_POLYGON`) against the
 * package cluster's own raw graphviz bbox `[16,64]` -- the SAME `[16,64]`
 * this port already computes correctly (this rule is a pure ink-EXTENT
 * correction; the namespace's own drawn `<polygon>` points are unaffected).
 */
export function addFolderPolygonInk(box: InkBox, x: number, y: number, w: number, h: number): void {
  addPoint(box, x - HACK_X_FOR_POLYGON, y);
  addPoint(box, x + w + HACK_X_FOR_POLYGON, y + h);
}
