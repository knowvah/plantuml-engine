/**
 * Where an element is drawn, said by the pass that draws it (ADR-004, decisions 1 and 6; #429). The xdot export
 * needs two things the drawing calls do not carry:
 *
 * - **Whose a shape is**, where no group says so. A pseudo state (fork, join, history, an entry or exit point)
 *   draws its shapes in no group (`EntityImageSynchroBar.java:74-85`, `EntityImagePseudoState.java:110-134`,
 *   `EntityImageStateBorder.java:79-104`), so nothing names their owner.
 * - **The box of each element on the page.** An image that holds a pass of its own (`InnerStateAutonom`,
 *   `ConcurrentStates`) translates it as it draws; the graphic already has the sum of those translations.
 *
 * So `SvekResult` tells the graphic which element comes next and how large it is, and a note's link its path, to
 * a graphic that listens. The box is at the graphic's origin: the caller translates first.
 *
 * Port-only: upstream has no xdot output, and no such call. Only the recording backends have the methods, and
 * `UGraphicSvg` does not, so the SVG cannot change. Named in `DIVERGENCES.md` with the output itself.
 */
import type { DotPath } from '../shape/DotPath.js';
import type { UGraphic } from '../UGraphic.js';

/** An element whose shapes come next: its uid (`Entity#getUid`) and the size of its box. */
export interface ElementMark {
  readonly uid: string;
  readonly width: number;
  readonly height: number;
}

/**
 * A link that is drawn as part of its note (`SvekEdge#drawU` returns at once, `SvekEdge.java:884-885`): the uid
 * of the link and of each end, and the solved path as a curve of `3n + 1` points, x and y in turn.
 */
export interface ConnectorMark {
  readonly uid: string;
  readonly tail: string;
  readonly head: string;
  readonly points: readonly number[];
}

/** The control points of a path as one curve of `3n + 1` points, x and y in turn; none for a path without a curve. */
export function curvePointsOf(path: DotPath): number[] {
  const beziers = path.getBeziers();
  const first = beziers[0];
  if (first === undefined) return [];
  const points = [first.x1, first.y1];
  for (const b of beziers) points.push(b.ctrlx1, b.ctrly1, b.ctrlx2, b.ctrly2, b.x2, b.y2);
  return points;
}

/** A graphic that keeps the elements of a drawing apart. */
export interface ElementSink {
  /** The shapes up to `closeElement` are the element's, unless a group inside names another owner. */
  startElement(mark: ElementMark): void;
  closeElement(): void;
  connector(mark: ConnectorMark): void;
}

/** Tells `ug` that the element of `mark` is drawn next, with its corner at the origin of `ug`. */
export function startElement(ug: UGraphic, mark: ElementMark): void {
  (ug as Partial<ElementSink>).startElement?.(mark);
}

/** Tells `ug` that the element {@link startElement} named is drawn. */
export function closeElement(ug: UGraphic): void {
  (ug as Partial<ElementSink>).closeElement?.();
}

/** Tells `ug` where the link of `mark` runs, in the frame of `ug`. */
export function markConnector(ug: UGraphic, mark: ConnectorMark): void {
  (ug as Partial<ElementSink>).connector?.(mark);
}
