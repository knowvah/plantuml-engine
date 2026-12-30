/**
 * The xdot drawing device (ADR-004, #419): what `SvgGraphics` is to the SVG backend. The drivers set the
 * fill and the stroke and then name a shape; the device writes the xdot steps that show what the SVG
 * element would show, in the layer of the group that is open.
 *
 * Upstream PlantUML has no xdot output. The state rules are those of `SvgGraphics`, because a driver that
 * leaves a paint alone gets the one an earlier driver set, in both backends:
 * `klimt/drawing/svg/svg-graphics-core.ts` (`setFillColor`, `setStrokeColor`, `setStrokeWidth`, `fillMe`,
 * `styleMe`) and `svg-graphics-elements.ts` (one method for each element).
 */
import type { LinkPart } from '../link-part.js';
import { UGroupType } from '../../shape/UGroup.js';
import { resolveColorToSvgHex } from '../../color/HColorSet.js';
import { xdotNumber } from '../../../xdot/xdot-text.js';
import type { XdotLineStyle, XdotPaint, XdotPen, XdotStep, XdotTextStep } from '../../../xdot/xdot-types.js';
import { TransparentFillBehavior } from '../svg/svg-graphics-core.js';
import type { RectangleGeometry } from '../svg/svg-graphics-elements.js';
import { chainBounds, joinOutlines, roundedRectangle, type Box } from './xdot-geometry.js';
import { cornersOf, type Outline } from './xdot-outline.js';
import { placeGradient, slants, xdotColor, XDOT_TRANSPARENT, type XdotGradientFill } from './xdot-paint.js';

/** The steps of one owner, drawn without a break: a group, an element that draws in no group, or the page. */
export interface XdotLayer {
  /**
   * What `UGroup#asMap` gave for the group the steps are shown in; undefined for the page. It is the nearest
   * group that owns shapes: the outermost one, or one that names an element or a link ({@link UGroupType.DATA_UID}).
   */
  readonly group: ReadonlyMap<UGroupType, string> | undefined;
  /**
   * The uid of the element that drew the steps, where its pass named it and no group of its own does
   * (`element-mark.ts`), or of the link that drew them in no group (`link-part.ts#startLink`). It is then the
   * owner, whatever `group` names.
   */
  readonly element?: string;
  readonly steps: XdotStep[];
  /**
   * Where each part of a link starts in `steps`, in drawing order (ADR-004, decision 7). Empty for a layer
   * that is no link, and for a link that was drawn without naming its parts: all of it is then the line.
   */
  readonly parts: XdotLinkPartStart[];
}

/** The steps from `from` on, up to the next start, are `part`. */
export interface XdotLinkPartStart {
  readonly part: LinkPart;
  readonly from: number;
}

/** What the SVG shows and xdot has no way to state. */
export type XdotLossKind =
  | 'color'
  | 'dash-pattern'
  | 'font-weight'
  | 'gradient-angle'
  | 'image-source'
  | 'shadow'
  | 'stroke-gradient'
  | 'text-attributes'
  | 'text-background'
  | 'text-rotation'
  | 'wavy-underline';

/** One kind of loss with one value, and how many shapes had it. */
export interface XdotLoss {
  readonly kind: XdotLossKind;
  /** The value that was lost, as the SVG states it. */
  readonly detail: string;
  count: number;
}

/** A text run as the text driver hands it over; its colour is the fill that is set. */
export type XdotTextRun = Omit<XdotTextStep, 'op' | 'color' | 'align'>;

const NONE = 'none';

/** How the data of an image is given. */
const DATA_URI_SCHEME = 'data:';

/** An image is the graph attribute `_image_<n>_` (ADR-004, decision 4). */
const IMAGE_NAME_PREFIX = '_image_';
/** The pen of a shape that is filled and not stroked: xdot draws every outline, so this one draws nothing. */
const NO_PEN: XdotPen = { color: XDOT_TRANSPARENT, width: 1, style: 'solid' };
/** An outline has a start and at least one curve: 2 + 6 numbers. */
const SHORTEST_OUTLINE = 8;

/** A group, or the scope of an element or of a link, that is open. */
interface Open {
  /** `UGroup#asMap`; undefined for a scope. */
  readonly group: ReadonlyMap<UGroupType, string> | undefined;
  /** The uid of a scope's element or link; undefined for a group. */
  readonly element: string | undefined;
  /** Set for the scope of a link (`link-part.ts#startLink`). */
  readonly link?: true;
  /** Whether the group owns the shapes drawn in it. A scope owns through {@link XdotLayer.element}. */
  readonly owns: boolean;
  /** The layer that was made as an owning group opened. */
  opened: XdotLayer | undefined;
  /** Whether a hidden shape was drawn in the group. */
  hidden: boolean;
}

const isGroup = (open: Open): boolean => open.group !== undefined;
const namesOwner = (open: Open): boolean => open.group?.has(UGroupType.DATA_UID) === true;

/** The innermost of `open` that `test` holds for. */
function nearest(open: readonly Open[], test: (entry: Open) => boolean): Open | undefined {
  for (let index = open.length - 1; index >= 0; index--) if (test(open[index]!)) return open[index];
  return undefined;
}

export class XdotGraphics {
  /** `SvgGraphicsCore`'s first values: `fillColor = 'black'`, `stroke = 'black'`, `strokeWidth = format(1)`. */
  private fill: string | XdotGradientFill = 'black';
  private stroke = 'black';
  private strokeWidth = 1;
  private dash: readonly [number, number] | null = null;

  private readonly layers: XdotLayer[] = [];
  private readonly losses = new Map<string, XdotLoss>();
  /** The name of each image, by its data. */
  private readonly imageNames = new Map<string, string>();
  /** The layer the next step goes to; undefined when the owner has changed and nothing was drawn since. */
  private current: XdotLayer | undefined;
  /** Every group and scope that is open, outermost first. */
  private readonly open: Open[] = [];

  // -- state, as SvgGraphicsCore ---------------------------------------------------------------------------

  /** `SvgGraphicsCore#fixColor`: no colour and full transparency are both `none`. */
  private static fixColor(color: string | null): string {
    if (color === null) return NONE;
    const resolved = resolveColorToSvgHex(color);
    return resolved === '#00000000' ? NONE : resolved;
  }

  setFillColor(fill: string | null, behaviour: TransparentFillBehavior = TransparentFillBehavior.WITH_FILL_NONE): void {
    if (behaviour === TransparentFillBehavior.WITH_FILL_OPACITY) this.fill = fill ?? NONE;
    else this.fill = XdotGraphics.fixColor(fill);
  }

  /** The SVG backend sets `url(#id)` here; xdot has no definitions, so the gradient itself is kept. */
  setFillGradient(gradient: XdotGradientFill): void {
    this.fill = gradient;
  }

  setStrokeColor(stroke: string | null): void {
    this.stroke = XdotGraphics.fixColor(stroke);
  }

  /** A stroke that is a gradient in the SVG: an xdot pen has one colour, so the first one is used. */
  setStrokeGradient(firstColor: string): void {
    this.loss('stroke-gradient', firstColor);
    this.setStrokeColor(firstColor);
  }

  setStrokeWidth(width: number, dash: readonly [number, number] | null): void {
    this.strokeWidth = width;
    this.dash = dash;
  }

  // -- groups ----------------------------------------------------------------------------------------------

  /**
   * The outermost group owns its shapes, and so does a group at any depth that names an element or a link: a
   * composite state draws the pass inside it in its own group (`InnerStateAutonom.java:165`). Any other group is
   * a part of what is around it.
   */
  startGroup(group: ReadonlyMap<UGroupType, string>): void {
    const owns = !this.open.some(isGroup) || group.has(UGroupType.DATA_UID);
    const entry: Open = { group, element: undefined, owns, opened: undefined, hidden: false };
    this.open.push(entry);
    if (owns) entry.opened = this.newLayer();
  }

  /** The scope of an element whose pass names it (`element-mark.ts`): it owns what no group inside it does. */
  startElement(uid: string): void {
    this.open.push({ group: undefined, element: uid, owns: false, opened: undefined, hidden: false });
    this.current = undefined;
  }

  closeElement(): void {
    const top = this.open.at(-1);
    if (top === undefined || isGroup(top) || top.link === true)
      throw new Error('xdot: closeElement without an element that is open');
    this.open.pop();
    this.current = undefined;
  }

  /** The scope of a link that is drawn in no group: its uid owns the shapes, as an element's does. */
  startLink(uid: string): void {
    this.open.push({ group: undefined, element: uid, link: true, owns: false, opened: undefined, hidden: false });
    this.current = undefined;
  }

  closeLink(): void {
    if (this.open.at(-1)?.link !== true) throw new Error('xdot: closeLink without a link that is open');
    this.open.pop();
    this.current = undefined;
  }

  /** Outside a group and the scope of a link there is no link to have parts. */
  linkPart(part: LinkPart): void {
    if (!this.open.some((entry) => isGroup(entry) || entry.link === true)) return;
    const layer = this.current ?? this.newLayer();
    layer.parts.push({ part, from: layer.steps.length });
  }

  /** A shape that was drawn hidden: the group that owns it is the hidden element's or the hidden link's. */
  hiddenShape(): void {
    const owner = nearest(this.open, (entry) => entry.owns);
    if (owner !== undefined) owner.hidden = true;
  }

  /**
   * The group of a hidden element or link, with nothing drawn in it, is not kept: the SVG keeps no `<g>` without a
   * child (`SvgGraphics#closeTopPendingElement`). Any other group with nothing in it still has a layer.
   */
  closeGroup(): void {
    const top = this.open.at(-1);
    if (top === undefined || !isGroup(top)) throw new Error('xdot: closeGroup without a group that is open');
    this.open.pop();
    if (!top.owns) return;
    if (top.hidden && top.opened?.steps.length === 0) this.layers.splice(this.layers.indexOf(top.opened), 1);
    this.current = undefined;
  }

  /** A layer for what is open now, as the last one. */
  private newLayer(): XdotLayer {
    const group = nearest(this.open, (entry) => entry.owns)?.group;
    // The nearest scope, unless a group that names its own owner is nearer.
    const element = nearest(this.open, (entry) => !isGroup(entry) || namesOwner(entry))?.element;
    this.current = { group, ...(element === undefined ? {} : { element }), steps: [], parts: [] };
    this.layers.push(this.current);
    return this.current;
  }

  // -- results ---------------------------------------------------------------------------------------------

  getLayers(): readonly XdotLayer[] {
    return this.layers;
  }

  getLosses(): readonly XdotLoss[] {
    return [...this.losses.values()];
  }

  loss(kind: XdotLossKind, detail: string): void {
    const key = `${kind}\n${detail}`;
    const known = this.losses.get(key);
    if (known === undefined) this.losses.set(key, { kind, detail, count: 1 });
    else known.count++;
  }

  // -- images ----------------------------------------------------------------------------------------------

  /**
   * An image in `box` (ADR-004, decision 4). The step names the image; its data is kept once, under a name that
   * counts from 0 in the order of first use. Two images are the same when their data is the same text.
   * A file holds no URL and no path, so an image that is not given as data is left out and counted as lost.
   */
  image(box: Box, href: string): void {
    if (!href.startsWith(DATA_URI_SCHEME)) {
      this.loss('image-source', 'not a data: URI');
      return;
    }
    let name = this.imageNames.get(href);
    if (name === undefined) {
      name = `${IMAGE_NAME_PREFIX}${this.imageNames.size}_`;
      this.imageNames.set(href, name);
    }
    this.emit({ op: 'image', ...box, name });
  }

  /** The data of each image that a step names, by that name, in the order of first use. */
  getImages(): ReadonlyMap<string, string> {
    return new Map([...this.imageNames].map(([href, name]) => [name, href]));
  }

  // -- shapes, as SvgGraphicsElements ----------------------------------------------------------------------

  ellipse(cx: number, cy: number, rx: number, ry: number, deltaShadow: number): void {
    this.shadow(deltaShadow);
    const box = { x: cx - rx, y: cy - ry, width: 2 * rx, height: 2 * ry };
    this.area(box, (pen, fill) => ({ op: 'ellipse', cx, cy, rx, ry, pen, ...fill }));
  }

  /** `svgRectangle`: nothing for an empty box, and round corners only when both radii are positive. */
  rectangle(rect: RectangleGeometry, deltaShadow: number): void {
    const { x, y, width, height, rx, ry } = rect;
    if (height <= 0 || width <= 0) return;
    this.shadow(deltaShadow);
    const box = { x, y, width, height };
    if (rx > 0 && ry > 0) {
      const points = roundedRectangle(box, rx, ry);
      this.area(box, (pen, fill) => ({ op: 'bezier', points, pen, ...fill }));
      return;
    }
    const points = [x, y, x + width, y, x + width, y + height, x, y + height];
    this.area(box, (pen, fill) => ({ op: 'polygon', points, pen, ...fill }));
  }

  /** `svgLine`: a stroke and never a fill. */
  line(x1: number, y1: number, x2: number, y2: number, deltaShadow: number): void {
    this.shadow(deltaShadow);
    const pen = this.pen();
    if (pen !== undefined) this.emit({ op: 'polyline', points: [x1, y1, x2, y2], pen });
  }

  polygon(points: readonly number[], deltaShadow: number): void {
    if (points.length === 0) return;
    this.shadow(deltaShadow);
    const corners = [...points];
    this.area(boxOfCorners(points), (pen, fill) => ({ op: 'polygon', points: corners, pen, ...fill }));
  }

  /**
   * `svgPath`: every outline filled as one shape and stroked as drawn. SVG fills an outline that is left
   * open as if it were closed and strokes only what was drawn; a filled xdot curve does the same.
   */
  path(outlines: readonly Outline[], deltaShadow: number): void {
    this.shadow(deltaShadow);
    this.outlines(outlines, this.pen());
  }

  /** `fill`, the end of the path builder that glyph outlines go through: a fill and no stroke. */
  fillOutlines(outlines: readonly Outline[]): void {
    this.outlines(outlines, undefined);
  }

  /** `text`: the fill that is set is the colour. Text with no characters draws nothing. */
  text(run: XdotTextRun): void {
    if (run.text === '') return;
    this.emit({ op: 'text', align: 'left', color: this.textColor(), ...run });
  }

  // -- how a shape becomes steps ---------------------------------------------------------------------------

  private outlines(outlines: readonly Outline[], pen: XdotPen | undefined): void {
    const drawn = outlines.filter((outline) => outline.chain.length >= SHORTEST_OUTLINE);
    if (drawn.length === 0) return;
    const fill = this.fillOn(chainBounds(drawn.map((outline) => outline.chain)));
    if (drawn.length === 1) {
      this.outline(drawn[0]!, pen, fill);
      return;
    }
    // xdot fills one outline at a time, so several become one. Its joins must not be stroked.
    if (fill !== undefined) {
      this.emit({ op: 'bezier', points: joinOutlines(drawn.map((outline) => outline.chain)), pen: NO_PEN, fill });
    }
    for (const outline of drawn) this.outline(outline, pen, undefined);
  }

  private outline(outline: Outline, pen: XdotPen | undefined, fill: XdotPaint | undefined): void {
    if (pen === undefined && fill === undefined) return;
    const stroke = pen ?? NO_PEN;
    if (!outline.straight) {
      this.emit({ op: 'bezier', points: outline.chain, pen: stroke, ...(fill === undefined ? {} : { fill }) });
      return;
    }
    const corners = cornersOf(outline);
    if (fill === undefined) {
      this.emit({ op: 'polyline', points: corners, pen: stroke });
      return;
    }
    // An xdot polygon is stroked all the way round, so it stands for an open outline only without a stroke.
    const ring = closedRing(corners);
    if (ring !== undefined) this.emit({ op: 'polygon', points: ring, pen: stroke, fill });
    else if (pen === undefined) this.emit({ op: 'polygon', points: corners, pen: stroke, fill });
    else this.emit({ op: 'bezier', points: outline.chain, pen: stroke, fill });
  }

  /** A shape that has a fill and a stroke, `fillMe` and `styleMe`. Nothing when it has neither. */
  private area(box: Box, make: (pen: XdotPen, fill: { fill?: XdotPaint }) => XdotStep): void {
    const fill = this.fillOn(box);
    const pen = this.pen();
    if (fill === undefined && pen === undefined) return;
    this.emit(make(pen ?? NO_PEN, fill === undefined ? {} : { fill }));
  }

  /** `fillMe` on a shape that fills `box`. Undefined for `none`. */
  private fillOn(box: Box): XdotPaint | undefined {
    const fill = this.fill;
    if (typeof fill === 'string') return fill === NONE ? undefined : this.color(fill);
    if (slants(fill, box)) this.loss('gradient-angle', `${xdotNumber(box.width)}x${xdotNumber(box.height)}`);
    const placed = placeGradient(fill, box);
    return { ...placed, stops: placed.stops.map((stop) => ({ at: stop.at, color: this.color(stop.color) })) };
  }

  private textColor(): string {
    const fill = this.fill;
    const first = typeof fill === 'string' ? fill : (fill.stops[0]?.color ?? NONE);
    return first === NONE ? XDOT_TRANSPARENT : this.color(first);
  }

  /**
   * `styleMe`: no stroke when the width prints as `0` (the element then has no `style` at all, and the
   * default stroke of SVG is `none`) or when the colour is `none`.
   */
  private pen(): XdotPen | undefined {
    if (xdotNumber(this.strokeWidth) === '0' || this.stroke === NONE) return undefined;
    return { color: this.color(this.stroke), width: this.strokeWidth, style: this.lineStyle() };
  }

  /**
   * xdot names a line style and SVG gives lengths: `dashed` is `5,2` and `dotted` is `1,5` in Graphviz
   * (`plugin/core/gvrender_core_svg.c:53,55`). A pattern is `dotted` when its dash is no longer than the
   * line is wide, which is what a dot is, and `dashed` otherwise. The lengths are recorded as lost.
   */
  private lineStyle(): XdotLineStyle {
    if (this.dash === null) return 'solid';
    const [visible, space] = this.dash;
    this.loss('dash-pattern', `${xdotNumber(visible)},${xdotNumber(space)}`);
    return visible <= this.strokeWidth ? 'dotted' : 'dashed';
  }

  /** A colour as hex. One that names no colour is written as it is, and recorded. */
  private color(svgColor: string): string {
    const hex = xdotColor(svgColor);
    if (hex !== undefined) return hex;
    this.loss('color', svgColor);
    return svgColor;
  }

  /** `manageShadow`: the SVG shadow is a filter, which xdot does not have. */
  private shadow(deltaShadow: number): void {
    if (deltaShadow > 0) this.loss('shadow', xdotNumber(deltaShadow));
  }

  /** A shape outside every group belongs to the page. */
  private emit(step: XdotStep): void {
    (this.current ?? this.newLayer()).steps.push(step);
  }
}

/** The box of a list of corners. */
function boxOfCorners(points: readonly number[]): Box {
  const xs = points.filter((_, index) => index % 2 === 0);
  const ys = points.filter((_, index) => index % 2 === 1);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y };
}

/** The corners without the last one when it repeats the first; undefined when the outline is open. */
function closedRing(corners: readonly number[]): number[] | undefined {
  const end = corners.length - 2;
  if (end < 2 || corners[0] !== corners[end] || corners[1] !== corners[end + 1]) return undefined;
  return corners.slice(0, end);
}
