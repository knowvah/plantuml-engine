/** Builders for the tests of the xdot export (#420): layers as the xdot backend records them, and layout elements. */
import type { LinkPart } from '../../src/core/klimt/drawing/link-part.js';
import type { XdotLayer } from '../../src/core/klimt/drawing/xdot/xdot-graphics.js';
import { UGroupType } from '../../src/core/klimt/shape/UGroup.js';
import type { XdotElement, XdotLink } from '../../src/core/xdot-export/xdot-picture.js';
import type { XdotBezierStep, XdotPolygonStep, XdotStep } from '../../src/core/xdot/xdot-types.js';
import { THIN_PEN } from './xdot-graph.js';

/** A leaf 20 wide and 10 high whose path is its uid, or a container of `children`. */
export function element(uid: string, over: Partial<XdotElement> = {}): XdotElement {
  return { uid, path: uid, x: 0, y: 0, width: 20, height: 10, order: 0, attributes: {}, children: [], ...over };
}

/** A triangle, told from another by where it starts. */
export function shape(x: number): XdotPolygonStep {
  return { op: 'polygon', points: [x, 0, x + 2, 0, x, 2], pen: THIN_PEN };
}

/** One curve from the first point to the second. */
export function curve(x0: number, y0: number, x1: number, y1: number): XdotBezierStep {
  return { op: 'bezier', points: [x0, y0, x0, y0, x1, y1, x1, y1], pen: THIN_PEN };
}

/** A layer of shapes that are in no group. */
export function pageLayer(steps: XdotStep[]): XdotLayer {
  return { group: undefined, steps, parts: [] };
}

/** The layer of the entity or the cluster `uid`. */
export function elementLayer(uid: string, steps: XdotStep[]): XdotLayer {
  return { group: new Map([[UGroupType.DATA_UID, uid]]), steps, parts: [] };
}

/** A link of the diagram for every link layer, in drawing order, without attributes. */
export function linksOf(layers: readonly XdotLayer[]): XdotLink[] {
  const drawn = layers.filter((layer) => layer.group?.has(UGroupType.DATA_ENTITY_1_UID) === true);
  return drawn.map((layer) => ({ uid: layer.group!.get(UGroupType.DATA_UID)!, attributes: {} }));
}

/**
 * The layer of a link from `tail` to `head`: `parts` names the part of each run of steps, in order. Its uid is
 * `uid`, or made of its ends.
 */
export function linkLayer(
  tail: string,
  head: string,
  parts: readonly (readonly [LinkPart, XdotStep[]])[],
  uid = `lnk_${tail}_${head}`,
): XdotLayer {
  const group = new Map([
    [UGroupType.DATA_UID, uid],
    [UGroupType.DATA_ENTITY_1_UID, tail],
    [UGroupType.DATA_ENTITY_2_UID, head],
  ]);
  const layer: XdotLayer = { group, steps: [], parts: [] };
  for (const [part, steps] of parts) {
    layer.parts.push({ part, from: layer.steps.length });
    layer.steps.push(...steps);
  }
  return layer;
}

/** One step of a written drawing: its letter, the numbers before its string, and the string if it has one. */
export interface WrittenOp {
  readonly op: string;
  /** Empty for a step with points. */
  readonly numbers: readonly number[];
  /** The coordinates of a step with points: x and y in turn, y up. */
  readonly points?: readonly number[];
  readonly text?: string;
}

/** How many numbers follow the letter of a step before its string, or before its points. */
const NUMBERS_BEFORE: Readonly<Record<string, number>> = { E: 4, e: 4, T: 4, t: 1, F: 1, I: 4, C: 0, c: 0, S: 0 };
const WITH_POINTS = new Set(['P', 'p', 'L', 'B', 'b']);
const WITHOUT_STRING = new Set(['E', 'e', 't']);
const UTF8 = new TextEncoder();

/**
 * Reads the steps of a `_draw_` attribute as the writer writes them (`core/xdot/xdot-steps.ts`): a letter, its
 * numbers, and for some a string counted in bytes, in which a backslash is written twice and counted once.
 * @see https://graphviz.org/docs/outputs/canon/#xdot
 */
export function writtenOps(drawing: string): WrittenOp[] {
  const ops: WrittenOp[] = [];
  let at = 0;
  const word = (): string => {
    const end = drawing.indexOf(' ', at);
    const token = drawing.slice(at, end);
    at = end + 1;
    return token;
  };
  const counted = (): string => {
    const bytes = Number(word());
    at += 1; // the `-` before the string
    let text = '';
    while (UTF8.encode(text).length < bytes) {
      if (drawing[at] === '\\') at += 1;
      const char = String.fromCodePoint(drawing.codePointAt(at)!);
      text += char;
      at += char.length;
    }
    at += 1; // the space after the string
    return text;
  };
  while (at < drawing.length) {
    const op = word();
    if (WITH_POINTS.has(op)) {
      const points = Array.from({ length: Number(word()) * 2 }, () => Number(word()));
      ops.push({ op, numbers: [], points });
      continue;
    }
    const count = NUMBERS_BEFORE[op];
    if (count === undefined) throw new Error(`not an xdot step: ${op} at ${at} of ${drawing}`);
    const numbers = Array.from({ length: count }, () => Number(word()));
    ops.push(WITHOUT_STRING.has(op) ? { op, numbers } : { op, numbers, text: counted() });
  }
  return ops;
}

/** The places that the steps of one drawing name, as points with y up: the points of a shape, the anchor of the rest. */
export function placesOf(drawing: string): [number, number][] {
  return writtenOps(drawing).flatMap(({ numbers, points = numbers.slice(0, 2) }) => {
    const places: [number, number][] = [];
    for (let i = 0; i + 1 < points.length; i += 2) places.push([points[i]!, points[i + 1]!]);
    return places;
  });
}

/** The attributes that draw or place: the `_draw_` family, the position and size, and the hint for the outline. */
const DRAWN_ATTRIBUTE = /^(?:_\w+_|pos|width|height|shape)$/;

/** What a reader can ask of a node or an edge (#422): its attributes without those that draw or place it. */
export function askedOf(attributes: Readonly<Record<string, string>>): Record<string, string> {
  return Object.fromEntries(Object.entries(attributes).filter(([name]) => !DRAWN_ATTRIBUTE.test(name)));
}
