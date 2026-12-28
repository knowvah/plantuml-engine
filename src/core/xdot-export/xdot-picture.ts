/**
 * What an engine hands the xdot export (ADR-004, decision 1): its drawing, and the boxes and names of what it
 * drew. An engine supports xdot by implementing `xdotPicture` on its plugin; one without it is `unsupported`.
 *
 * Upstream PlantUML has no such output.
 */
import type { UGraphic } from '../klimt/UGraphic.js';
import type { XdotGraphicOption } from '../klimt/drawing/xdot/u-graphic-xdot.js';

/** One element of the layout: a leaf, or a container with the elements inside it. */
export interface XdotElement {
  /** The `DATA_UID` of the group that the element's shapes are drawn in: it joins the drawing to this box. */
  readonly uid: string;
  /** The element's path in the namespace tree, joined with `.`: `fe`, or `web.fe` inside `web` (decision 2). */
  readonly path: string;
  /** The box, in the frame of the drawing: pixels, y down, from the top left corner of the page. */
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Empty for a leaf. */
  readonly children: readonly XdotElement[];
}

/** A laid-out diagram, ready to be drawn into any backend. */
export interface XdotPicture {
  /** The size of the page. */
  readonly width: number;
  readonly height: number;
  /** What decides colours: the background of the page, and the diagram's colour mapper. */
  readonly option: XdotGraphicOption;
  /** Draws the page into `ug`, as the engine draws it into the SVG backend. */
  draw(ug: UGraphic): void;
  /** Every element that is drawn, outermost first; one that is hidden is left out. */
  readonly elements: readonly XdotElement[];
}
