/**
 * The plain data the xdot writer turns into text (ADR-004, #418). It knows nothing about PlantUML: a caller
 * lowers its own drawing to these steps and hands them over.
 *
 * Every coordinate is in the SVG frame: pixels, x to the right, y down, origin at the top left of the page.
 * The writer flips y on {@link XdotGraph.height} and treats one pixel as one point, so the text is in
 * graphviz's frame (points, y up).
 *
 * Upstream PlantUML has no such output; the format is graphviz's.
 * @see https://graphviz.org/docs/outputs/canon/#xdot
 */

/** Bits of the `t` step. @see https://graphviz.org/docs/outputs/canon/#xdot (`t f`) */
export const XDOT_FONT_FLAG = {
  BOLD: 1,
  ITALIC: 2,
  UNDERLINE: 4,
  SUPERSCRIPT: 8,
  SUBSCRIPT: 16,
  STRIKE_THROUGH: 32,
  OVERLINE: 64,
} as const;

/** One stop of a gradient: `at` runs from 0 to 1. */
export interface XdotGradientStop {
  readonly at: number;
  readonly color: string;
}

/** A linear gradient between two points of the page. */
export interface XdotLinearGradient {
  readonly x0: number;
  readonly y0: number;
  readonly x1: number;
  readonly y1: number;
  readonly stops: readonly XdotGradientStop[];
}

/** A color as graphviz writes one (`#rrggbb`, `#rrggbbaa` or a name), or a linear gradient. */
export type XdotPaint = string | XdotLinearGradient;

/** A line style that xdot's `S` step can state. */
export type XdotLineStyle = 'solid' | 'dashed' | 'dotted';

/** The outline of a shape. */
export interface XdotPen {
  readonly color: string;
  /** Line width, in points. */
  readonly width: number;
  readonly style: XdotLineStyle;
}

/** `E` or `e`. */
export interface XdotEllipseStep {
  readonly op: 'ellipse';
  readonly cx: number;
  readonly cy: number;
  readonly rx: number;
  readonly ry: number;
  readonly pen: XdotPen;
  /** Absent for an outline only. */
  readonly fill?: XdotPaint;
}

/** `P` or `p`: a closed polygon. `points` is `x0, y0, x1, y1, ...`. */
export interface XdotPolygonStep {
  readonly op: 'polygon';
  readonly points: readonly number[];
  readonly pen: XdotPen;
  readonly fill?: XdotPaint;
}

/** `L`: an open run of straight lines. */
export interface XdotPolylineStep {
  readonly op: 'polyline';
  readonly points: readonly number[];
  readonly pen: XdotPen;
}

/** `B` or `b`: a cubic B-spline of `3n + 1` points. */
export interface XdotBezierStep {
  readonly op: 'bezier';
  readonly points: readonly number[];
  readonly pen: XdotPen;
  readonly fill?: XdotPaint;
}

/** The font of a text step. */
export interface XdotFont {
  readonly family: string;
  /** Size in points. */
  readonly size: number;
  /** A sum of {@link XDOT_FONT_FLAG} bits. */
  readonly flags: number;
}

/** Which point of the text `x` names. */
export type XdotTextAlign = 'left' | 'center' | 'right';

/** `T`: one line of text, with `y` on its baseline. */
export interface XdotTextStep {
  readonly op: 'text';
  readonly x: number;
  readonly y: number;
  readonly align: XdotTextAlign;
  /** The width the text was measured at. */
  readonly width: number;
  readonly text: string;
  readonly color: string;
  readonly font: XdotFont;
}

/** `I`: an image in a box whose top left corner is `x`, `y`. `name` says which image. */
export interface XdotImageStep {
  readonly op: 'image';
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly name: string;
}

/** One drawing step. */
export type XdotStep =
  XdotEllipseStep | XdotPolygonStep | XdotPolylineStep | XdotBezierStep | XdotTextStep | XdotImageStep;

/**
 * Attributes written as they are. The writer's own (`pos`, `width`, `height`, `bb`, `xdotversion` and the
 * `_draw_` family) replace an entry of the same name.
 */
export type XdotAttributes = Readonly<Record<string, string>>;

/** A node: its box, and what is drawn for it. */
export interface XdotNode {
  readonly name: string;
  /** Left edge of the box. */
  readonly x: number;
  /** Top edge of the box. */
  readonly y: number;
  readonly width: number;
  readonly height: number;
  /** Further attributes, such as `shape` and `label`. */
  readonly attributes: XdotAttributes;
  /** `_draw_`. */
  readonly draw: readonly XdotStep[];
  /** `_ldraw_`. */
  readonly label: readonly XdotStep[];
}

/** A cluster: a subgraph with a box. graphviz treats a subgraph as a cluster if its name starts with `cluster`. */
export interface XdotCluster {
  /** The whole name of the subgraph, such as `cluster_web`. */
  readonly name: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly attributes: XdotAttributes;
  readonly draw: readonly XdotStep[];
  readonly label: readonly XdotStep[];
  readonly clusters: readonly XdotCluster[];
  readonly nodes: readonly XdotNode[];
}

/** An edge from `tail` to `head`, both names of nodes. */
export interface XdotEdge {
  readonly tail: string;
  readonly head: string;
  /** The route as a cubic spline of `3n + 1` points, `x0, y0, x1, y1, ...`. Empty if there is none. */
  readonly route: readonly number[];
  readonly attributes: XdotAttributes;
  /** `_draw_`: the line. */
  readonly draw: readonly XdotStep[];
  /** `_hdraw_`: the arrowhead at the head. */
  readonly headDraw: readonly XdotStep[];
  /** `_tdraw_`: the arrowhead at the tail. */
  readonly tailDraw: readonly XdotStep[];
  /** `_ldraw_`: the label. */
  readonly label: readonly XdotStep[];
  /** `_hldraw_`: the label at the head. */
  readonly headLabel: readonly XdotStep[];
  /** `_tldraw_`: the label at the tail. */
  readonly tailLabel: readonly XdotStep[];
}

/** One page: a directed graph. */
export interface XdotGraph {
  /** Page width. */
  readonly width: number;
  /** Page height: y is flipped on it. */
  readonly height: number;
  readonly attributes: XdotAttributes;
  /** `_draw_`: the background, and anything else that belongs to the page. */
  readonly draw: readonly XdotStep[];
  /** `_ldraw_`. */
  readonly label: readonly XdotStep[];
  readonly clusters: readonly XdotCluster[];
  /** The nodes that are in no cluster. */
  readonly nodes: readonly XdotNode[];
  readonly edges: readonly XdotEdge[];
}
