/**
 * A self message's drawn edges in the participant row, as offsets from its
 * participant's `posC`: the bare loop's `CommunicationTileSelf#getDrawnMinX`/
 * `#getDrawnMaxX`, and the outermost note wrapper's once notes fold onto it
 * (`TileBuilder.java:102-121`), which `GroupingTile#stableMinX`/`#stableMaxX`
 * read (`GroupingTile.java:538-590`). Split out of
 * `sequence-layout-group-clearance.ts` (500-line cap); like that module, every
 * import here is a leaf the participant row may reach.
 */
import type { MessageEvent, NoteEvent } from './ast.js';
import type { Scan } from './sequence-layout-participant-constraints.js';
import { selfDrawnWidth } from './sequence-layout-frame-extent.js';
import { noteComponentWidth } from './sequence-note-width.js';
import { LIVE_DELTA_SIZE } from './sequence-layout-shared.js';
import {
  noteWrapperSide,
  selfCompWidth,
  wrapExtent,
  WRAPPER_NOTE_COMPONENT,
  type TileExtent,
} from './sequence-note-anchor.js';

type Side = 'min' | 'max';

/** A bare self message's drawn edge from `posC`: right, `posC2 +
 *  getDrawnWidth` (reverse: `getMaxX`, `posC2`; `CommunicationTileSelf.java
 *  :296-299`); left, see {@link reverseLoopReach}. */
export function selfLoopOffset(ev: MessageEvent, side: Side, scan: Scan): number {
  if (side === 'min') return -reverseLoopReach(ev, scan);
  const loop = ev.arrow.reverseDefine === true ? 0 : selfDrawnWidth(ev, scan);
  // A self message's participant is in the row, and every one has a max position.
  return scan.maxPosition.get(ev.from)! + loop;
}

/** A self message's outermost wrapper: its `getDrawnMaxX` (or
 *  `getDrawnMinX`), each wrapper reading the tile it wraps from the bare
 *  loop out ({@link wrapExtent}) -- so a `top`/`bottom` wrapper in the chain
 *  hands the next one its layout `getMaxX` (`Tile.java:85-91`). An offset from
 *  `posC`. Every note is measured whichever side is asked for: an opposite-side
 *  wrapper moves the `getMinX`/`getMaxX` a later `top`/`bottom` one reads. */
export function selfWrapperOffset(ev: MessageEvent, side: Side, notes: readonly NoteEvent[], scan: Scan): number {
  let extent = selfLoopExtent(ev, scan);
  for (const note of notes) {
    const wrapper = noteWrapperSide(note);
    if (wrapper !== undefined)
      extent = wrapExtent(extent, wrapper, noteComponentWidth(note, scan, WRAPPER_NOTE_COMPONENT));
  }
  return side === 'min' ? extent.drawnMinX : extent.drawnMaxX;
}

/** The bare loop from `posC`: `CommunicationTileSelf#getMinX`/`#getMaxX`
 *  (`:256-270`), forward `[0, maxPosition + getCompWidth]`, reverse
 *  `[-getCompWidth - adjustment, maxPosition]`, and its drawn extent
 *  ({@link selfLoopOffset}). */
function selfLoopExtent(ev: MessageEvent, scan: Scan): TileExtent {
  // Code review: the self-loop extent and its live-level adjustment are also computed in
  // sequence-tile-margins.ts loopOf, sequence-note-anchor.ts selfMinX/selfMaxX and
  // sequence-layout-parallel-disjoint.ts selfFootprint. Revisit if CommunicationTileSelf
  // geometry changes upstream: update all four together.
  const compWidth = selfCompWidth(ev, scan);
  // A self message's participant is in the row, and every one has a max position
  // (`selfWrapperOffset`'s caller has found it there).
  const maxPosition = scan.maxPosition.get(ev.from)!;
  const reverse = ev.arrow.reverseDefine === true;
  return {
    minX: reverse ? -compWidth - reverseLoopAdjustment(ev, scan) : 0,
    maxX: maxPosition + (reverse ? 0 : compWidth),
    drawnMinX: selfLoopOffset(ev, 'min', scan),
    drawnMaxX: selfLoopOffset(ev, 'max', scan),
  };
}

/** How far left of `posC` a self loop's drawn extent starts: 0 forward;
 *  reverse, `getDrawnWidth + (getLevelAt(this, IGNORE_FUTURE_ACTIVATE) > 0 ?
 *  LIVE_DELTA_SIZE : 0)` (`CommunicationTileSelf.java:286-290`). */
function reverseLoopReach(ev: MessageEvent, scan: Scan): number {
  if (ev.arrow.reverseDefine !== true) return 0;
  return selfDrawnWidth(ev, scan) + reverseLoopAdjustment(ev, scan);
}

/** `liveDeltaWidthAdjustment` (`CommunicationTileSelf.java:258-259,
 *  288-289`): `LIVE_DELTA_SIZE` when `getLevelAt(this,
 *  IGNORE_FUTURE_ACTIVATE) > 0`. */
function reverseLoopAdjustment(ev: MessageEvent, scan: Scan): number {
  const message = scan.live.ofSource.get(ev);
  const level =
    message === undefined ? 0 : (scan.boxes.get(ev.from)?.getLevelAt(message, 'IGNORE_FUTURE_ACTIVATE') ?? 0);
  return level > 0 ? LIVE_DELTA_SIZE : 0;
}
