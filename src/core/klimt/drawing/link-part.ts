/**
 * The parts of a link's drawing (ADR-004, decision 7). Graphviz keeps an edge's line, its two arrowheads and its
 * three labels apart (`_draw_`, `_hdraw_`, `_tdraw_`, `_ldraw_`, `_hldraw_`, `_tldraw_`); a link draws them as
 * shapes without a name. So the link says which part comes next, to a graphic that listens.
 *
 * Port-only: upstream has no xdot output, and no such call. Only the recording backends have the method, and
 * `UGraphicSvg` does not, so the SVG cannot change. Named in `DIVERGENCES.md` with the output itself.
 * @see https://graphviz.org/docs/outputs/canon/#xdot
 */
import type { UGraphic } from '../UGraphic.js';

/** A part of a link. The tail is the end the link starts from, the head the end it points to. */
export type LinkPart = 'line' | 'tail' | 'head' | 'label' | 'tailLabel' | 'headLabel';

/** A graphic that keeps the parts of a link apart. */
export interface LinkPartSink {
  /** The shapes up to the next call, or to the end of the link's group, are `part`. */
  linkPart(part: LinkPart): void;
}

/** Tells `ug` that `part` comes next. A graphic that does not keep parts apart is not told. */
export function markLinkPart(ug: UGraphic, part: LinkPart): void {
  (ug as Partial<LinkPartSink>).linkPart?.(part);
}
