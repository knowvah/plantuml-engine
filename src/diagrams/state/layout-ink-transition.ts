/**
 * layout-ink-transition.ts — the `InkBox` accumulator primitives
 * `layout-ink-extent.ts`'s per-shape node adders share, and the fold of a
 * pass's line ink.
 *
 * Split out of `layout-ink-extent.ts` (500-line cap; the same reported-split
 * convention the class engine's own `class-ink-shapes.ts` / `class-ink-box.ts`
 * pair follows), so it can be imported without an import cycle.
 *
 * A pass's lines are drawn by core `SvekEdge` (ssd T9/T10): their ink is the
 * `LimitFinder` walk of the line loop `SvekResult#calculateDimension` runs
 * (`state-svek-lines.ts#flatLinesOf`), folded here as one box.
 */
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

/**
 * ssd T9/T10: what an ink walk folds for a pass's lines: their own `LimitFinder` ink, core `SvekEdge` drawing every
 * line (`state-svek-lines.ts`), `undefined` when they draw nothing.
 */
export interface InkLines {
  readonly linesInk: InkBox | undefined;
}

export function addLinesInk(box: InkBox, lines: InkLines): void {
  const { linesInk } = lines;
  if (linesInk === undefined) return;
  addPoint(box, linesInk.minX, linesInk.minY);
  addPoint(box, linesInk.maxX, linesInk.maxY);
}
