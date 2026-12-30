/**
 * Note-body polygon primitives -- split out of `activity-renderer-
 * shapes.ts` (500-line cap, add3-T3d) purely mechanically: no behavior
 * change, every function moved verbatim. `drawNote` (that file) is the
 * only caller. add4-T1c added {@link noteFillOf} (the Opale's fill).
 */
import { UPath } from '../../core/klimt/shape/UPath.js';
import { NOTE_CORNER_SIZE, NOTE_SPIKE_DELTA } from './activity-layout-constants.js';
import type { ActivityNodeGeo } from './activity-geometry.types.js';
import type { Theme } from '../../core/theme.js';
import { parseColor, type Paint } from '../../core/paint.js';
import { stereotypeLineThickness } from '../../core/theme-element-resolve.js';
import { noteStyleFactsOf } from '../../core/note-style-facts.js';
import { NOTE_LINE_THICKNESS } from './activity-style-defaults.js';
import { scopedBack, scopedLine, stereotypeBack, stereotypeLine } from './activity-scoped-colors.js';

/** add4-T1c: the Opale's own `BackGroundColor` -- the note's `#color` when
 *  its wrap overrode the style with it (`Style#eventuallyOverride(Colors)`,
 *  `style/Style.java:195-200`, called by `FtileWithNoteOpale.java:137-139`
 *  and `FtileWithNotes.java:109-111`; `walk-with-notes.ts` sets
 *  `node.color` only on those wraps), else the theme's note background.
 *  `parseColor` keeps a `#a-b` gradient whole, as `HColorSet` splits it
 *  (`core/paint.ts#parseColor`). */
export function noteFillOf(node: ActivityNodeGeo, theme: Theme): Paint {
  if (node.color !== undefined) return parseColor(node.color);
  // `FtileWithNoteOpale.java:89,136-139`: the merged style's `BackGroundColor`, T2a's bucket (D2).
  return stereotypeBack(theme, 'note', node.stereotype) ?? scopedBack(theme, 'note') ?? theme.colors.noteBackground;
}

/** The Opale's line: the stereotype's style (`FtileWithNoteOpale.java:137`), the merged `LineColor` (`:141`). */
export function noteLineOf(node: Pick<ActivityNodeGeo, 'stereotype'>, theme: Theme): Paint {
  return stereotypeLine(theme, 'note', node.stereotype) ?? scopedLine(theme, 'note') ?? theme.colors.border;
}

/** The Opale's `style.getStroke()` thickness (`FtileWithNoteOpale.java:143`): the merged `note` style's, else the flat
 *  tiers' `plantuml.skin:325`. */
export function noteLineThickness(theme: Theme, stereotype?: string): number {
  // The stereotype's style (`FtileWithNoteOpale.java:137`) over the merged one.
  const tagged = stereotype === undefined ? undefined : stereotypeLineThickness(theme, 'note', [stereotype]);
  return tagged ?? noteStyleFactsOf(theme)?.thickness ?? NOTE_LINE_THICKNESS;
}

/** `Opale#getCorner` (`:134-147`, `roundCorner=0`): the fold triangle,
 *  identical for every body variant (`getPolygonNormal`/`Left`/`Right`) --
 *  `Opale#drawU` (`:126`) draws it unconditionally, as its own filled
 *  `<path>`, never as unfilled border lines. */
export function noteFoldPath(x: number, y: number, w: number): UPath {
  const d = NOTE_CORNER_SIZE;
  const path = UPath.none();
  path.moveTo(x + w - d, y);
  path.lineTo(x + w - d, y + d);
  path.lineTo(x + w, y + d);
  path.lineTo(x + w - d, y);
  return path;
}

/** `Opale#getPolygonNormal` (`:149-157`, no link, `roundCorner=0`): top-left
 *  -> bottom-left -> bottom-right -> right-edge-below-fold -> fold-top ->
 *  close. Was top-left -> fold-top -> right-edge-below-fold -> bottom-right
 *  -> bottom-left -> close, the opposite traversal (T2f mechanism 3). */
export function noteBodyNormal(x: number, y: number, w: number, h: number): UPath {
  const d = NOTE_CORNER_SIZE;
  const path = UPath.none();
  path.moveTo(x, y);
  path.lineTo(x, y + h);
  path.lineTo(x + w, y + h);
  path.lineTo(x + w, y + d);
  path.lineTo(x + w - d, y);
  path.lineTo(x, y);
  return path;
}

/** A degenerate `arcTo(point, roundCorner/2=0, 0, 0)` -- `Opale
 *  #getPolygonLeft`/`Right` ALWAYS emit an `A` command there, even at
 *  radius 0 (T2f mechanism 3, verified byte-exact against `cubida-55-
 *  meku256`'s jar SVG: `A0,0 0 0 0 <samepoint>` immediately follows the
 *  `L` that already reached that point). */
function zeroArc(path: UPath, x: number, y: number): void {
  path.arcTo({ x, y }, 0, 0, 0);
}

/** `Opale#getPolygonRight` (`:198-219`): spike on the RIGHT edge (the
 *  note sits LEFT of its target). `y1`'s floor is `cornersize` (`:208`)
 *  -- the spike may not rise into the fold's own corner. */
export function noteBodySpikeRight(x: number, y: number, w: number, h: number, spike: { x: number; y: number }): UPath {
  const d = NOTE_CORNER_SIZE;
  const y1 = Math.max(d, Math.min(spike.y - y - NOTE_SPIKE_DELTA, h - 2 * NOTE_SPIKE_DELTA));
  const path = UPath.none();
  path.moveTo(x, y);
  path.lineTo(x, y + h);
  zeroArc(path, x, y + h);
  path.lineTo(x + w, y + h);
  zeroArc(path, x + w, y + h);
  path.lineTo(x + w, y + y1 + 2 * NOTE_SPIKE_DELTA);
  path.lineTo(spike.x, spike.y);
  path.lineTo(x + w, y + y1);
  path.lineTo(x + w, y + d);
  path.lineTo(x + w - d, y);
  path.lineTo(x, y);
  zeroArc(path, x, y);
  return path;
}

/** `Opale#getPolygonLeft` (`:175-196`): spike on the LEFT edge (the note
 *  sits RIGHT of its target). `y1`'s floor is `0` (`:180`), not
 *  `cornersize` -- the fold is on the OPPOSITE (right) edge here. */
export function noteBodySpikeLeft(x: number, y: number, w: number, h: number, spike: { x: number; y: number }): UPath {
  const d = NOTE_CORNER_SIZE;
  const y1 = Math.max(0, Math.min(spike.y - y - NOTE_SPIKE_DELTA, h - 2 * NOTE_SPIKE_DELTA));
  const path = UPath.none();
  path.moveTo(x, y);
  path.lineTo(x, y + y1);
  path.lineTo(spike.x, spike.y);
  path.lineTo(x, y + y1 + 2 * NOTE_SPIKE_DELTA);
  path.lineTo(x, y + h);
  zeroArc(path, x, y + h);
  path.lineTo(x + w, y + h);
  zeroArc(path, x + w, y + h);
  path.lineTo(x + w, y + d);
  path.lineTo(x + w - d, y);
  path.lineTo(x, y);
  zeroArc(path, x, y);
  return path;
}
