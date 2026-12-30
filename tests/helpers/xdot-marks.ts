/**
 * Compares the xdot steps of a drawing with the SVG of the same drawing (ADR-004, #419).
 *
 * Both are read as marks: one for each fill, each stroke and each run of text, in drawing order, with the
 * element that owns it, its paint and a measure of its geometry (the box it covers, and its area or its
 * length). The measure does not depend on how a shape is cut into steps, so an arc that became four curves,
 * or two outlines that became one, still compares. The SVG arcs are flattened here by a construction of
 * their own, not by the conversion under test.
 */
import { DOMParser } from '@xmldom/xmldom';
import type { XdotLayer } from '../../src/core/klimt/drawing/xdot/xdot-graphics.js';
import { XmlDocument } from '../../src/core/klimt/drawing/svg/xml-writer.js';
import {
  XDOT_FONT_FLAG,
  type XdotLinearGradient,
  type XdotPaint,
  type XdotStep,
} from '../../src/core/xdot/xdot-types.js';

type Point = readonly [number, number];
type Ring = Point[];

interface Measure {
  readonly box: readonly [number, number, number, number];
  /** The area inside the rings for a fill, the length of the rings for a stroke. */
  readonly size: number;
}

export type Mark =
  | ({ readonly kind: 'fill'; readonly owner: string; readonly paint: XdotPaint } & Measure)
  | ({
      readonly kind: 'stroke';
      readonly owner: string;
      readonly color: string;
      readonly width: number;
      readonly dashed: boolean;
    } & Measure)
  | {
      readonly kind: 'text';
      readonly owner: string;
      readonly text: string;
      readonly x: number;
      readonly y: number;
      readonly color: string;
      readonly family: string;
      readonly size: number;
      readonly flags: number;
      /** Undefined when the SVG states no `textLength`. */
      readonly width: number | undefined;
    }
  | {
      readonly kind: 'image';
      readonly owner: string;
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      /** The `data:` URI of the image. */
      readonly data: string;
    };

const SAMPLES = 64;
const TRANSPARENT = '#00000000';
const PAGE = '(page)';

// -- geometry ---------------------------------------------------------------------------------------------

function cubic(p0: Point, p1: Point, p2: Point, p3: Point): Point[] {
  const points: Point[] = [];
  for (let step = 1; step <= SAMPLES; step++) {
    const t = step / SAMPLES;
    const u = 1 - t;
    const at = (i: 0 | 1): number =>
      u * u * u * p0[i] + 3 * u * u * t * p1[i] + 3 * u * t * t * p2[i] + t * t * t * p3[i];
    points.push([at(0), at(1)]);
  }
  return points;
}

function quadratic(p0: Point, p1: Point, p2: Point): Point[] {
  const points: Point[] = [];
  for (let step = 1; step <= SAMPLES; step++) {
    const t = step / SAMPLES;
    const u = 1 - t;
    points.push([u * u * p0[0] + 2 * u * t * p1[0] + t * t * p2[0], u * u * p0[1] + 2 * u * t * p1[1] + t * t * p2[1]]);
  }
  return points;
}

function ellipseRing(cx: number, cy: number, rx: number, ry: number): Ring {
  const ring: Ring = [];
  for (let step = 0; step <= 4 * SAMPLES; step++) {
    const angle = (2 * Math.PI * step) / (4 * SAMPLES);
    ring.push([cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)]);
  }
  return ring;
}

/** How much shorter than the diameter the chord of a half turn can be printed: two ends, each rounded to 0.0005 a side. */
const HALF_TURN_LOSS = 0.002;

interface SvgArc {
  readonly rx: number;
  readonly ry: number;
  readonly rotation: number;
  readonly large: boolean;
  readonly sweep: boolean;
}

/**
 * An SVG arc as points, by construction: squeeze the plane so that the ellipse is the unit circle, where a
 * centre lies on the line at a right angle to the chord through its middle; take the one of the two centres
 * that gives the arc the flags ask for.
 */
function arc(from: Point, to: Point, a: SvgArc): Point[] {
  if (a.rx === 0 || a.ry === 0 || (from[0] === to[0] && from[1] === to[1])) return [to];
  const phi = (a.rotation * Math.PI) / 180;
  const [cos, sin] = [Math.cos(phi), Math.sin(phi)];
  const squeeze = (p: Point): Point => [(cos * p[0] + sin * p[1]) / a.rx, (-sin * p[0] + cos * p[1]) / a.ry];
  let [u0, u1] = [squeeze(from), squeeze(to)];
  const chord = Math.hypot(u1[0] - u0[0], u1[1] - u0[1]);
  const grow = Math.max(1, chord / 2); // radii too small to reach are scaled up until they do
  [u0, u1] = [
    [u0[0] / grow, u0[1] / grow],
    [u1[0] / grow, u1[1] / grow],
  ];
  const half = chord / grow / 2;
  // A half turn: the chord is the diameter, and the ends as printed, at three decimals, make it a little shorter.
  // The centre would then stand off the chord by the root of that loss (0.06 for a radius of 5), which nothing drew.
  const halfTurn = 1 - half <= HALF_TURN_LOSS / Math.min(a.rx, a.ry);
  const height = halfTurn ? 0 : Math.sqrt(Math.max(0, 1 - half * half));
  const middle: Point = [(u0[0] + u1[0]) / 2, (u0[1] + u1[1]) / 2];
  const normal: Point = [-(u1[1] - u0[1]) / (2 * half), (u1[0] - u0[0]) / (2 * half)];
  for (const side of [1, -1]) {
    const centre: Point = [middle[0] + side * height * normal[0], middle[1] + side * height * normal[1]];
    const start = Math.atan2(u0[1] - centre[1], u0[0] - centre[0]);
    let turn = Math.atan2(u1[1] - centre[1], u1[0] - centre[0]) - start;
    if (a.sweep && turn < 0) turn += 2 * Math.PI;
    if (!a.sweep && turn > 0) turn -= 2 * Math.PI;
    if (Math.abs(turn) > Math.PI + 1e-9 !== a.large && height > 1e-9) continue;
    const points: Point[] = [];
    for (let step = 1; step <= 4 * SAMPLES; step++) {
      const angle = start + (turn * step) / (4 * SAMPLES);
      const [x, y] = [(centre[0] + Math.cos(angle)) * grow * a.rx, (centre[1] + Math.sin(angle)) * grow * a.ry];
      points.push([cos * x - sin * y, sin * x + cos * y]);
    }
    return points;
  }
  throw new Error('no centre gives the arc its flags');
}

const COMMAND = /([MLQCAZ])([^MLQCAZ]*)/g;

/** The sub-paths of an SVG path, each as points. */
function pathRings(d: string): Ring[] {
  const rings: Ring[] = [];
  for (const [, code, args] of d.matchAll(COMMAND)) {
    const n = (args ?? '')
      .split(/[\s,]+/)
      .filter((token) => token !== '')
      .map(Number);
    if (code === 'M') {
      rings.push([[n[0]!, n[1]!]]);
      continue;
    }
    const ring = rings[rings.length - 1];
    if (ring === undefined) throw new Error(`path does not start with M: ${d}`);
    const from = ring[ring.length - 1]!;
    if (code === 'L') ring.push([n[0]!, n[1]!]);
    else if (code === 'Q') ring.push(...quadratic(from, [n[0]!, n[1]!], [n[2]!, n[3]!]));
    else if (code === 'C') ring.push(...cubic(from, [n[0]!, n[1]!], [n[2]!, n[3]!], [n[4]!, n[5]!]));
    else if (code === 'A') {
      ring.push(
        ...arc(from, [n[5]!, n[6]!], { rx: n[0]!, ry: n[1]!, rotation: n[2]!, large: n[3] === 1, sweep: n[4] === 1 }),
      );
    } else ring.push(ring[0]!);
  }
  return rings.filter((ring) => ring.length > 1);
}

function pairs(numbers: readonly number[]): Ring {
  const ring: Ring = [];
  for (let index = 0; index + 1 < numbers.length; index += 2) ring.push([numbers[index]!, numbers[index + 1]!]);
  return ring;
}

const closedRing = (ring: Ring): Ring => [...ring, ring[0]!];

function chainRing(chain: readonly number[]): Ring {
  const points = pairs(chain);
  const ring: Ring = [points[0]!];
  for (let index = 0; index + 3 < points.length; index += 3) {
    ring.push(...cubic(points[index]!, points[index + 1]!, points[index + 2]!, points[index + 3]!));
  }
  return ring;
}

function boxOf(rings: readonly Ring[]): Measure['box'] {
  const xs = rings.flatMap((ring) => ring.map((p) => p[0]));
  const ys = rings.flatMap((ring) => ring.map((p) => p[1]));
  return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
}

/** The area inside the rings, each one closed as a fill closes it. Rings that turn opposite ways cancel. */
function areaOf(rings: readonly Ring[]): number {
  let twice = 0;
  for (const ring of rings) {
    for (let index = 0; index < ring.length; index++) {
      const [x0, y0] = ring[index]!;
      const [x1, y1] = ring[(index + 1) % ring.length]!;
      twice += x0 * y1 - x1 * y0;
    }
  }
  return Math.abs(twice) / 2;
}

function lengthOf(ring: Ring): number {
  let length = 0;
  for (let index = 0; index + 1 < ring.length; index++) {
    length += Math.hypot(ring[index + 1]![0] - ring[index]![0], ring[index + 1]![1] - ring[index]![1]);
  }
  return length;
}

// -- marks of the SVG -------------------------------------------------------------------------------------

/** `#abc`, `#AABBCC` and a colour with an opacity, as the `#rrggbb` or `#rrggbbaa` the xdot steps hold. */
function hex(color: string, opacity?: string | null): string {
  // `black` is the fill and the stroke `SvgGraphics` starts with, written as it is until a driver sets another.
  if (color === 'black') return '#000000';
  const long = /^#[0-9a-f]{3}$/i.test(color) ? `#${[...color.slice(1)].map((c) => c + c).join('')}` : color;
  if (opacity === undefined || opacity === null) return long.toLowerCase();
  const alpha = Math.round(Number(opacity) * 255);
  return `${long}${alpha.toString(16).padStart(2, '0')}`.toLowerCase();
}

/** What states a stroke. `SvgGraphics` writes it in `style`; the page parts are written as text, with attributes. */
const STROKE_ATTRIBUTES = ['stroke', 'stroke-width', 'stroke-dasharray'] as const;

function styleOf(element: Element): Map<string, string> {
  const style = new Map<string, string>();
  for (const name of STROKE_ATTRIBUTES) {
    const value = element.getAttribute(name);
    if (value !== null) style.set(name, value);
  }
  for (const part of (element.getAttribute('style') ?? '').split(';')) {
    const colon = part.indexOf(':');
    if (colon > 0) style.set(part.slice(0, colon), part.slice(colon + 1));
  }
  return style;
}

const percent = (value: string | null): number =>
  Number.parseFloat(value ?? '0') / (value?.endsWith('%') === true ? 100 : 1);

/** The gradient that `fill="url(#id)"` names, placed on `box` as xdot states it. */
function gradientOf(element: Element, id: string, box: Measure['box']): XdotLinearGradient {
  const document = element.ownerDocument;
  const gradient = Array.from(document.getElementsByTagName('linearGradient')).find((g) => g.getAttribute('id') === id);
  if (gradient === undefined) throw new Error(`no gradient ${id}`);
  const user = gradient.getAttribute('gradientUnits') === 'userSpaceOnUse';
  const [x, y, w, h] = user ? [0, 0, 1, 1] : [box[0], box[1], box[2] - box[0], box[3] - box[1]];
  return {
    x0: x + percent(gradient.getAttribute('x1')) * w,
    y0: y + percent(gradient.getAttribute('y1')) * h,
    x1: x + percent(gradient.getAttribute('x2')) * w,
    y1: y + percent(gradient.getAttribute('y2')) * h,
    stops: Array.from(gradient.getElementsByTagName('stop')).map((stop) => ({
      at: percent(stop.getAttribute('offset')),
      color: hex(stop.getAttribute('stop-color') ?? '', stop.getAttribute('stop-opacity')),
    })),
  };
}

/** The rings of a shape element; each says whether the SVG strokes it as closed. */
function ringsOf(element: Element): Ring[] {
  const n = (name: string): number => Number(element.getAttribute(name));
  switch (element.tagName) {
    case 'rect':
      return rectRings(
        n('x'),
        n('y'),
        n('width'),
        n('height'),
        element.hasAttribute('rx') ? [n('rx'), n('ry')] : undefined,
      );
    case 'ellipse':
      return [ellipseRing(n('cx'), n('cy'), n('rx'), n('ry'))];
    case 'line':
      return [
        [
          [n('x1'), n('y1')],
          [n('x2'), n('y2')],
        ],
      ];
    case 'polygon': {
      const ring = pairs(
        (element.getAttribute('points') ?? '')
          .split(',')
          .filter((t) => t !== '')
          .map(Number),
      );
      return ring.length === 0 ? [] : [closedRing(ring)];
    }
    case 'path':
      return pathRings(element.getAttribute('d') ?? '');
    default:
      throw new Error(`the comparison does not know the SVG element <${element.tagName}>`);
  }
}

function rectRings(x: number, y: number, w: number, h: number, radii: readonly [number, number] | undefined): Ring[] {
  if (radii === undefined)
    return [
      closedRing([
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ]),
    ];
  const [rx, ry] = [Math.min(radii[0], w / 2), Math.min(radii[1], h / 2)];
  const corner = `A${rx},${ry} 0 0 1`;
  return pathRings(
    `M${x + rx},${y} L${x + w - rx},${y} ${corner} ${x + w},${y + ry} L${x + w},${y + h - ry} ${corner} ${x + w - rx},${y + h} ` +
      `L${x + rx},${y + h} ${corner} ${x},${y + h - ry} L${x},${y + ry} ${corner} ${x + rx},${y}`,
  );
}

function shapeMarks(element: Element, owner: string): Mark[] {
  const rings = ringsOf(element);
  if (rings.length === 0) return [];
  const marks: Mark[] = [];
  const box = boxOf(rings);
  const fill = element.tagName === 'line' ? 'none' : (element.getAttribute('fill') ?? '#000000');
  if (fill !== 'none') {
    const url = /^url\(#(.+)\)$/.exec(fill);
    const paint = url === null ? hex(fill, element.getAttribute('fill-opacity')) : gradientOf(element, url[1]!, box);
    marks.push({ kind: 'fill', owner, paint, box, size: areaOf(rings) });
  }
  const style = styleOf(element);
  const stroke = style.get('stroke') ?? 'none';
  if (stroke !== 'none') {
    // An xdot pen has one colour: a stroke that is a gradient compares as its first colour (the loss `stroke-gradient`).
    const url = /^url\(#(.+)\)$/.exec(stroke);
    const color = url === null ? hex(stroke) : gradientOf(element, url[1]!, box).stops[0]!.color;
    const pen = { color, width: Number(style.get('stroke-width')), dashed: style.has('stroke-dasharray') };
    for (const ring of rings) marks.push({ kind: 'stroke', owner, ...pen, box: boxOf([ring]), size: lengthOf(ring) });
  }
  return marks;
}

function textMark(element: Element, owner: string): Mark[] {
  const text = element.textContent ?? '';
  if (text === '') return [];
  const fill = element.getAttribute('fill') ?? '#000000';
  const decoration = element.getAttribute('text-decoration') ?? '';
  const flags =
    (Number(element.getAttribute('font-weight') ?? 400) >= 700 ? XDOT_FONT_FLAG.BOLD : 0) |
    (element.hasAttribute('font-style') ? XDOT_FONT_FLAG.ITALIC : 0) |
    (decoration.includes('underline') ? XDOT_FONT_FLAG.UNDERLINE : 0) |
    (decoration.includes('line-through') ? XDOT_FONT_FLAG.STRIKE_THROUGH : 0);
  const mark: Mark = {
    kind: 'text',
    owner,
    text,
    x: Number(element.getAttribute('x')),
    y: Number(element.getAttribute('y')),
    color: fill === 'none' ? TRANSPARENT : hex(fill, element.getAttribute('fill-opacity')),
    family: element.getAttribute('font-family') ?? 'sans-serif',
    size: Number(element.getAttribute('font-size')),
    flags,
    width: element.hasAttribute('textLength') ? Number(element.getAttribute('textLength')) : undefined,
  };
  return [mark];
}

/** A group's attributes as one string; the same for the SVG `<g>` and for the xdot layer made from it. */
function signature(attributes: readonly (readonly [string, string])[]): string {
  return attributes
    .map(([name, value]) => `${name}=${value}`)
    .sort()
    .join(' ');
}

function imageMark(element: Element, owner: string): Mark {
  const number = (name: string): number => Number(element.getAttribute(name));
  const [x, y, width, height] = [number('x'), number('y'), number('width'), number('height')];
  return { kind: 'image', owner, x, y, width, height, data: element.getAttribute('xlink:href') ?? '' };
}

function walk(element: Element, owner: string | undefined, marks: Mark[]): void {
  for (const child of Array.from(element.childNodes)) {
    if (child.nodeType !== 1) continue;
    const node = child as Element;
    if (node.tagName === 'g') {
      const own = signature(Array.from(node.attributes).map((a) => [a.name, a.value] as const));
      // The outermost group owns its shapes, and so does one at any depth that names an element or a link: the
      // SVG writes `DATA_UID` as `id` (`xml-writer.ts#applyGroupAttribute`).
      walk(node, owner === undefined || node.hasAttribute('id') ? own : owner, marks);
    } else if (node.tagName === 'a') walk(node, owner, marks);
    else if (node.tagName === 'text') marks.push(...textMark(node, owner ?? PAGE));
    else if (node.tagName === 'image') marks.push(imageMark(node, owner ?? PAGE));
    else if (node.tagName !== 'title') marks.push(...shapeMarks(node, owner ?? PAGE));
  }
}

function bodyOf(svg: string): Element {
  const root = new DOMParser().parseFromString(svg, 'image/svg+xml').documentElement as unknown as Element;
  const body = Array.from(root.childNodes).find((child) => child.nodeType === 1 && (child as Element).tagName === 'g');
  if (body === undefined) throw new Error('the SVG has no root group');
  return body as Element;
}

/**
 * The rectangle `SvgGraphics` puts under a page whose background is not white (`svg-graphics-core.ts`,
 * `paintBackcolor`): the first element, with no stroke, as large as the view box. No drawing call makes it, so
 * it is not a mark; the xdot graph states the background itself. A shape that is drawn is always smaller than
 * the view box, which reaches the next whole number past it.
 */
function backgroundOf(body: Element): Element | undefined {
  const first = Array.from(body.childNodes).find((child) => child.nodeType === 1) as Element | undefined;
  // `stroke="none"` is how the shell writes it around page parts (`assemble-svg.ts#backcolorMarkup`).
  const unstroked = first?.getAttribute('style') === 'stroke:none;' || first?.getAttribute('stroke') === 'none';
  if (first?.tagName !== 'rect' || !unstroked) return undefined;
  const viewBox = (body.parentNode as unknown as Element).getAttribute('viewBox');
  const placed = ['x', 'y', 'width', 'height'].map((name) => first.getAttribute(name)).join(' ');
  return placed === viewBox ? first : undefined;
}

/** The paint of the page background of an SVG document, undefined when the page has none. */
export function svgPageBackground(svg: string): XdotPaint | undefined {
  const background = backgroundOf(bodyOf(svg));
  const fill = background === undefined ? undefined : shapeMarks(background, PAGE)[0];
  return fill?.kind === 'fill' ? fill.paint : undefined;
}

/** The marks of an SVG document that `UGraphicSvg` wrote at scale 1: what the drawing calls drew. */
export function svgMarks(svg: string): Mark[] {
  const body = bodyOf(svg);
  const background = backgroundOf(body);
  if (background !== undefined) body.removeChild(background);
  const marks: Mark[] = [];
  walk(body, undefined, marks);
  return marks;
}

// -- marks of the xdot steps ------------------------------------------------------------------------------

function stepRing(step: Exclude<XdotStep, { op: 'text' } | { op: 'image' }>): {
  ring: Ring;
  fill: XdotPaint | undefined;
} {
  if (step.op === 'ellipse') return { ring: ellipseRing(step.cx, step.cy, step.rx, step.ry), fill: step.fill };
  if (step.op === 'polygon') return { ring: closedRing(pairs(step.points)), fill: step.fill };
  if (step.op === 'polyline') return { ring: pairs(step.points), fill: undefined };
  return { ring: chainRing(step.points), fill: step.fill };
}

function stepMarks(step: XdotStep, owner: string, images: ReadonlyMap<string, string>): Mark[] {
  if (step.op === 'image') {
    const { x, y, width, height } = step;
    return [{ kind: 'image', owner, x, y, width, height, data: images.get(step.name) ?? `no image ${step.name}` }];
  }
  if (step.op === 'text') {
    const { family, size, flags } = step.font;
    return [
      {
        kind: 'text',
        owner,
        text: step.text,
        x: step.x,
        y: step.y,
        color: step.color,
        family,
        size,
        flags,
        width: step.width,
      },
    ];
  }
  const { ring, fill } = stepRing(step);
  const marks: Mark[] = [];
  if (fill !== undefined) marks.push({ kind: 'fill', owner, paint: fill, box: boxOf([ring]), size: areaOf([ring]) });
  if (step.pen.color !== TRANSPARENT) {
    const { color, width, style } = step.pen;
    marks.push({
      kind: 'stroke',
      owner,
      color,
      width,
      dashed: style !== 'solid',
      box: boxOf([ring]),
      size: lengthOf(ring),
    });
  }
  return marks;
}

/** The attributes `SvgGraphics#startGroup` writes for a group, so that a layer and its `<g>` have one name. */
function groupSignature(group: NonNullable<XdotLayer['group']>): string {
  const document = new XmlDocument();
  const g = document.createElement('g');
  for (const [type, value] of group) document.applyGroupAttribute(g, type, value);
  const parsed = new DOMParser().parseFromString(g.toXml(0), 'image/svg+xml').documentElement as unknown as Element;
  return signature(Array.from(parsed.attributes).map((a) => [a.name, a.value] as const));
}

/** The marks of the layers of `UGraphicXdot`; `images` is the data of each image that a step names. */
export function xdotMarks(layers: readonly XdotLayer[], images: ReadonlyMap<string, string> = new Map()): Mark[] {
  return layers.flatMap((layer) => {
    const owner = layer.group === undefined ? PAGE : groupSignature(layer.group);
    return layer.steps.flatMap((step) => stepMarks(step, owner, images));
  });
}

// -- comparison -------------------------------------------------------------------------------------------

/** A position: the SVG prints three decimals, the steps hold what was drawn. */
const AT = 0.002;
/** A side of a box: a curve stands in for an arc to within 0.03% of its radius, and the box is sampled. */
const BOX = 0.02;
/** An area or a length, as a share of itself. */
const SIZE = 0.001;

const at = (a: number, b: number): boolean => Math.abs(a - b) <= AT;
const sameSize = (a: number, b: number): boolean => Math.abs(a - b) <= BOX + SIZE * Math.max(Math.abs(a), Math.abs(b));

function samePaint(a: XdotPaint, b: XdotPaint): boolean {
  if (typeof a === 'string' || typeof b === 'string') return a === b;
  const vector =
    Math.abs(a.x0 - b.x0) <= BOX &&
    Math.abs(a.y0 - b.y0) <= BOX &&
    Math.abs(a.x1 - b.x1) <= BOX &&
    Math.abs(a.y1 - b.y1) <= BOX;
  return (
    vector &&
    a.stops.length === b.stops.length &&
    a.stops.every((stop, i) => stop.color === b.stops[i]!.color && at(stop.at, b.stops[i]!.at))
  );
}

function sameMark(svg: Mark, xdot: Mark): boolean {
  if (svg.kind !== xdot.kind || svg.owner !== xdot.owner) return false;
  if (svg.kind === 'text' && xdot.kind === 'text') {
    const font = svg.family === xdot.family && svg.size === xdot.size && svg.flags === xdot.flags;
    const width = svg.width === undefined || at(svg.width, xdot.width ?? Number.NaN);
    return (
      font && width && svg.text === xdot.text && svg.color === xdot.color && at(svg.x, xdot.x) && at(svg.y, xdot.y)
    );
  }
  if (svg.kind === 'image' && xdot.kind === 'image') {
    const box = at(svg.x, xdot.x) && at(svg.y, xdot.y) && at(svg.width, xdot.width) && at(svg.height, xdot.height);
    return box && svg.data === xdot.data;
  }
  if (svg.kind === 'text' || xdot.kind === 'text' || svg.kind === 'image' || xdot.kind === 'image') return false;
  const measure = svg.box.every((value, i) => Math.abs(value - xdot.box[i]!) <= BOX) && sameSize(svg.size, xdot.size);
  if (svg.kind === 'fill' && xdot.kind === 'fill') return measure && samePaint(svg.paint, xdot.paint);
  if (svg.kind === 'stroke' && xdot.kind === 'stroke') {
    return measure && svg.color === xdot.color && at(svg.width, xdot.width) && svg.dashed === xdot.dashed;
  }
  return false;
}

/** Where the marks of the xdot steps differ from the marks of the SVG. Empty when they show the same. */
export function markDifferences(svg: readonly Mark[], xdot: readonly Mark[]): string[] {
  const differences: string[] = [];
  if (svg.length !== xdot.length) differences.push(`the SVG has ${svg.length} marks and the xdot has ${xdot.length}`);
  for (let index = 0; index < Math.min(svg.length, xdot.length); index++) {
    if (!sameMark(svg[index]!, xdot[index]!)) {
      differences.push(`mark ${index}: SVG ${JSON.stringify(svg[index])} xdot ${JSON.stringify(xdot[index])}`);
    }
  }
  return differences;
}
