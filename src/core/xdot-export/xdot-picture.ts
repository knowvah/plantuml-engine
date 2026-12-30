/**
 * What an engine hands the xdot export (ADR-004, decision 1): its drawing, and the boxes and names of what it
 * drew. An engine supports xdot by implementing `xdotPicture` on its plugin; one without it is `unsupported`.
 *
 * Upstream PlantUML has no such output.
 */
import type { InkBox } from '../annotations/body-ink.js';
import type { DocumentMargin } from '../document-margin.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import type { XdotGraphicOption } from '../klimt/drawing/xdot/u-graphic-xdot.js';
import type { XdotAttributes } from './xdot-attributes.js';

/**
 * One element of the layout: a leaf, or a container with the elements inside it. A leaf is written as a node
 * and a container as a cluster (`xdot-graph.ts`).
 */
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
  /** When the element was made, among the elements of the diagram: the earlier of two has the smaller number. */
  readonly order: number;
  /** What a reader can ask of the element (`xdot-attributes.ts`). */
  readonly attributes: XdotAttributes;
  /** Empty for a leaf. */
  readonly children: readonly XdotElement[];
}

/**
 * A link that its note draws. The outline of a note with one link reaches the other end
 * (`EntityImageNote#drawOpale`, `EntityImageNote.java:237-265`), and the link has no line of its own
 * (`SvekEdge#drawU` returns at once, `SvekEdge.java:884-885`). The edge is written from this (#431).
 */
export interface XdotConnector {
  /** The uid of the element at each end. */
  readonly tail: string;
  readonly head: string;
  /** The path the layout solved between them, as a curve of `3n + 1` points in the frame of the drawing. */
  readonly points: readonly number[];
}

/** One link of the diagram. */
export interface XdotLink {
  /** The `DATA_UID` of the group that the link is drawn in. */
  readonly uid: string;
  /** What a reader can ask of the link (`xdot-attributes.ts`). */
  readonly attributes: XdotAttributes;
  /** Present for a link that is drawn as part of its note, and in no group of its own. */
  readonly connector?: XdotConnector;
}

/**
 * The diagram without the margin of its page: what the page parts go around (`RenderFragment.preChromeWidth`,
 * `core/annotations/chrome-export.ts`).
 */
export interface XdotBlock {
  readonly width: number;
  readonly height: number;
  /** The margin the picture drew the block inside: its corner is at `margin.left`, `margin.top`. */
  readonly margin: DocumentMargin;
  /** The type a legend's style is read for (`RenderFragment.diagramType`). */
  readonly diagramType: string;
  /** The ink a mainframe is sized from, where the block's dimension is not it (`RenderFragment.frameInk`). */
  readonly ink?: InkBox;
  /** The mainframe's `ww` by `hh` where they are not the extent of `ink` (`RenderFragment.frameExtent`). */
  readonly extent?: { readonly width: number; readonly height: number };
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
  /** Every link, in the order of the source. One that is not drawn (a hidden one) may be among them. */
  readonly links: readonly XdotLink[];
  /**
   * Present when the page has parts that the engine leaves to its caller (`xdot-page.ts`): title, header,
   * footer, caption, legend and mainframe, and the border of the page, which goes around them. `draw` then
   * draws no border.
   */
  readonly block?: XdotBlock;
}
