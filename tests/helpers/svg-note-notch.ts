/**
 * Reads a drawn note's opale notch back from its SVG outline: core's `EntityImageNote` draws either the plain
 * folded-corner box (`EntityImageNote.java:224-242`) or, once its one link is folded into it, the same box with a
 * three-point notch towards the other entity (`Opale.java:144-199`).
 */
export type NotchSide = 'left' | 'right' | 'up' | 'down';

interface Point {
  readonly x: number;
  readonly y: number;
}

/** The end point of every `M`, `L` and `A` command of a path's `d`. */
function pathPoints(d: string): Point[] {
  return [...d.matchAll(/[MLA]([^MLA]*)/g)].map((m) => {
    const nums = m[1]!.trim().split(/[ ,]+/).map(Number);
    return { x: nums.at(-2)!, y: nums.at(-1)! };
  });
}

function sideOf(tip: Point, box: { x0: number; y0: number; x1: number; y1: number }): NotchSide {
  if (tip.x < box.x0) return 'left';
  if (tip.x > box.x1) return 'right';
  return tip.y < box.y0 ? 'up' : 'down';
}

/** A note's second path is its folded corner: a closed triangle (`Opale.java:134-147`). */
function isFoldTriangle(path: Point[] | undefined): path is Point[] {
  return path?.length === 4 && path[0]!.x === path[3]!.x && path[0]!.y === path[3]!.y;
}

/**
 * The side each note of `svg` is notched on, keyed by the note's `data-qualified-name` (a note is an entity group whose second path is the folded corner); `undefined` for a note drawn
 * as the plain box. The box is the outline's first edge (its left side) and the fold triangle's right corner.
 */
export function noteNotches(svg: string): Map<string, NotchSide | undefined> {
  const out = new Map<string, NotchSide | undefined>();
  const groups = svg.matchAll(/<g class="entity" data-qualified-name="([^"]*)"[^>]*>(.*?)<\/g>/gs);
  for (const [, name, body] of groups) {
    const [outline, fold] = [...body!.matchAll(/<path d="([^"]*)"/g)].map((m) => pathPoints(m[1]!));
    if (!isFoldTriangle(fold)) continue;
    const box = {
      x0: outline![0]!.x,
      y0: outline![0]!.y,
      x1: Math.max(...fold.map((p) => p.x)),
      y1: outline![1]!.y,
    };
    const tip = outline!.find((p) => p.x < box.x0 || p.x > box.x1 || p.y < box.y0 || p.y > box.y1);
    out.set(name!, tip === undefined ? undefined : sideOf(tip, box));
  }
  return out;
}
