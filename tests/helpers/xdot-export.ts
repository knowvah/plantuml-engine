/** Builders for the tests of the xdot export (#420): layers as the xdot backend records them, and layout elements. */
import type { LinkPart } from '../../src/core/klimt/drawing/link-part.js';
import type { XdotLayer } from '../../src/core/klimt/drawing/xdot/xdot-graphics.js';
import { UGroupType } from '../../src/core/klimt/shape/UGroup.js';
import type { XdotElement } from '../../src/core/xdot-export/xdot-picture.js';
import type { XdotBezierStep, XdotPolygonStep, XdotStep } from '../../src/core/xdot/xdot-types.js';
import { THIN_PEN } from './xdot-graph.js';

/** A leaf 20 wide and 10 high whose path is its uid, or a container of `children`. */
export function element(uid: string, over: Partial<XdotElement> = {}): XdotElement {
  return { uid, path: uid, x: 0, y: 0, width: 20, height: 10, children: [], ...over };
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

/** The layer of a link from `tail` to `head`: `parts` names the part of each run of steps, in order. */
export function linkLayer(tail: string, head: string, parts: readonly (readonly [LinkPart, XdotStep[]])[]): XdotLayer {
  const group = new Map([
    [UGroupType.DATA_UID, `lnk_${tail}_${head}`],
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

/** One step of a written drawing: its letter, and the string of a step that has one. */
export interface WrittenOp {
  readonly op: string;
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
      for (let n = Number(word()) * 2; n > 0; n--) word();
      ops.push({ op });
      continue;
    }
    const numbers = NUMBERS_BEFORE[op];
    if (numbers === undefined) throw new Error(`not an xdot step: ${op} at ${at} of ${drawing}`);
    for (let n = 0; n < numbers; n++) word();
    ops.push(WITHOUT_STRING.has(op) ? { op } : { op, text: counted() });
  }
  return ops;
}
