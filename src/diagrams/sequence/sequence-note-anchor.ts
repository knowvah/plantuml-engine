/**
 * Which lifeline a note on a message hangs from, and where a `right` note on
 * a `create` or self message starts (a `left` one on a self message ends) --
 * the inputs `TileBuilder.buildOne` (`teoz/TileBuilder.java:102-121`) and the
 * `CommunicationTile*Note*` wrappers give a note that the parser's
 * `[from, to]` pair does not.
 */
import type { MessageEvent, MessageExoEvent, NoteEvent } from './ast.js';
import type { NoteComponent } from './sequence-note-width.js';
import type { EventProcessingContext } from './sequence-layout-events.js';
import { activationLevel } from './sequence-layout-activation.js';
import { messagePaint } from './sequence-arrow-paint.js';
import { messageLabelWidth, numberTextOf } from './text-block-geo.js';
import type { MessageLabelEnv } from './text-block-geo.js';
import { ARROW_PADDING_X, LIVE_DELTA_SIZE } from './sequence-layout-shared.js';
import { ARROW_DELTA_X } from './sequence-arrowhead.js';

/** `ComponentRoseSelfArrow#arrowWidth` (`:59`) plus 5: the floor of
 *  `getPreferredWidth` (`:326-328`), `Math.max(getTextWidth, arrowWidth+5)`. */
export const SELF_ARROW_MIN_WIDTH = 50;

/** What {@link noteAnchor} resolved for one note. */
export interface NoteAnchor {
  /** The lifeline the note is placed against. */
  readonly participant: string | undefined;
  /** See `NoteTileInput.rightX`. */
  readonly rightX?: number;
  /** See `NoteTileInput.leftX`. */
  readonly leftX?: number;
}

/**
 * `reverse`: `CommunicationTile#isReverse` (`:125-132`), `posC(ls1) >
 * posC(ls2)`. `TileBuilder` evaluates it while the tiles are being built
 * (`:97`), when the participants still sit at their initial left-to-right
 * order, so the participant index decides it. A self message is never
 * reverse there (`:90-93`).
 */
function isReverse(owner: MessageEvent, ctx: EventProcessingContext): boolean {
  if (owner.from === owner.to) return false;
  const from = ctx.participantIndex.get(owner.from);
  const to = ctx.participantIndex.get(owner.to);
  return from !== undefined && to !== undefined && from > to;
}

/** `CommunicationTileSelf#getCompWidth` (`:272-275`): the loop component's
 *  preferred width, `max(getTextWidth, 50)` -- the text block and both
 *  `AbstractComponentRoseArrow` paddings of 7 (`:66`,
 *  `ComponentRoseSelfArrow.java:326-328`). */
export function selfCompWidth(
  owner: MessageEvent,
  env: Pick<MessageLabelEnv, 'measurer' | 'sprites' | 'padder'>,
): number {
  const paint = messagePaint(owner.styleBuilder, owner.stereotype, owner.arrow, true);
  const text =
    messageLabelWidth(owner.label, numberTextOf(owner), paint.font, env, paint.wrapWidth) + 2 * ARROW_PADDING_X;
  return Math.max(text, SELF_ARROW_MIN_WIDTH);
}

/** `CommunicationTileSelf#getMaxX` (`:265-270`): `livingSpace1.getPosC2()`
 *  plus {@link selfCompWidth}, or for a reverse loop (`A <- A`) `getPosC2()`
 *  alone (`:266-268`). `posC2 - posC` is `LiveBoxes#getMaxPosition`
 *  (`LivingSpace.java:235-238`, `LiveBoxes.java:367-372`), the participant's
 *  deepest activation over the whole diagram -- read off the walk's own
 *  `LiveBoxes` for that participant. */
export function selfMaxX(owner: MessageEvent, centerX: number, ctx: EventProcessingContext): number {
  const maxPosition = ctx.activationStart.live.boxes.get(owner.from)?.getMaxPosition() ?? 0;
  if (owner.arrow.reverseDefine === true) return centerX + maxPosition;
  return centerX + maxPosition + selfCompWidth(owner, ctx);
}

/** `CommunicationTileSelf#getMinX` (`:256-263`): `posC` for a forward loop;
 *  for a reverse one `posC - getCompWidth() - liveDeltaWidthAdjustment`,
 *  the adjustment `LIVE_DELTA_SIZE` when `getLevelAt(this,
 *  IGNORE_FUTURE_ACTIVATE) > 0`. `width` is the component's width
 *  (`getCompWidth`) or, for the drawn extent, its `getDrawnWidth`. */
export function selfMinX(
  owner: MessageEvent,
  centerX: number,
  ctx: EventProcessingContext,
  width: number = selfCompWidth(owner, ctx),
): number {
  if (owner.arrow.reverseDefine !== true) return centerX;
  return centerX - width - (activationLevel(ctx.activationStart, owner.from) > 0 ? LIVE_DELTA_SIZE : 0);
}

/**
 * The lifeline and start x of `note` on `owner`: `LEFT` is `reverse ? ls2 :
 * ls1`, `RIGHT` is `reverse ? ls1 : ls2` (`TileBuilder.java:108-115`); after
 * an exo arrow the one lifeline (`:128-136`). A `right` note on a `create`
 * message starts at that lifeline's `posD` (`CommunicationTileNoteRight
 * .java:122-124`). On a self message the note reads `inner`, the tile it wraps
 * -- the bare loop, or since `be41235dc` (#2939) the earlier note's wrapper
 * (`TileBuilder.java:102-121`): a `right` note starts at its `getMaxX`
 * (`CommunicationTileSelfNoteRight.java:111-113`, `tile.getMaxX()`), a `left`
 * note ends at its `getMinX` (`CommunicationTileSelfNoteLeft.java:111-116`,
 * `tile.getMinX().addFixed(-dim.getWidth())`).
 */
export function noteAnchor(
  owner: MessageEvent | MessageExoEvent,
  note: NoteEvent,
  position: 'left' | 'right',
  ctx: EventProcessingContext,
  inner: { readonly minX: number; readonly maxX: number },
): NoteAnchor {
  if (owner.kind === 'messageExo') return { participant: note.participants[0] };
  const reverse = isReverse(owner, ctx);
  const participant = (position === 'left') === reverse ? owner.to : owner.from;
  const geo = ctx.participantMap.get(participant);
  if (geo === undefined) return { participant };
  if (position === 'left') return owner.from === owner.to ? { participant, leftX: inner.minX } : { participant };
  if (owner.from === owner.to) return { participant, rightX: inner.maxX };
  if (owner.create === true) return { participant, rightX: geo.x + geo.width };
  return { participant };
}

/** A tile's layout x extent, `getMinX`/`getMaxX`, in whatever frame the
 *  caller folds it in: absolute x in the event walk
 *  (`sequence-layout-note.ts`), an offset from the participant's `posC` in the
 *  participant row (`sequence-tile-margins.ts`, `sequence-layout-self-reach.ts`). */
export interface LayoutExtent {
  readonly minX: number;
  readonly maxX: number;
}

/** A tile's x extent as the note wrapper around it reads it: `getMinX`/
 *  `getMaxX` and `getDrawnMinX`/`getDrawnMaxX` (`Tile.java:85-91`), all four
 *  in the one frame of {@link LayoutExtent}. */
export interface TileExtent extends LayoutExtent {
  readonly drawnMinX: number;
  readonly drawnMaxX: number;
}

/** The note wrapper `TileBuilder.buildOne` builds for a note on a message. */
export type WrapperSide = 'left' | 'right' | 'top' | 'bottom';

/** The wrapper a note on a message builds (`TileBuilder.java:102-121`): its
 *  `left`/`right` position, or for an `over` note the `top`/`bottom` it was
 *  written with. An `over` note folds onto a `message` only with a side
 *  (`sequence-note-folding.ts:57`); an exo message's notes take
 *  `exoNoteSide` instead, so `undefined` is the type's case alone. */
export function noteWrapperSide(note: NoteEvent): WrapperSide | undefined {
  return note.position === 'over' ? note.side : note.position;
}

/** The component every self-note and `top`/`bottom` wrapper draws, whatever
 *  the note's own keyword: `skin.createComponentNote(..., ComponentType.NOTE,
 *  ...)` (`CommunicationTileSelfNoteRight.java:105`, `...SelfNoteLeft.java:105`,
 *  `CommunicationTileNoteBottomTopAbstract.java:108`). */
export const WRAPPER_NOTE_COMPONENT: NoteComponent = 'note';

/** {@link wrapExtent}'s layout half, for a caller that reads no drawn extent
 *  (the box margins, `CommunicationTileSelfNote*#ensureOwnBoxClearsNote`). */
export function wrapLayoutExtent(inner: LayoutExtent, side: WrapperSide, width: number): LayoutExtent {
  if (side === 'right') return { minX: inner.minX, maxX: inner.maxX + width };
  if (side === 'left') return { minX: inner.minX - width, maxX: inner.maxX };
  return { minX: inner.minX, maxX: Math.max(inner.maxX, inner.minX + width) };
}

/**
 * One note wrapper's extent around `inner`, the tile it wraps
 * (`TileBuilder.java:102-121`). A self `right` note: `getMaxX` is
 * `tile.getMaxX() + width` (`CommunicationTileSelfNoteRight.java:111-113,
 * 160-164`), `getDrawnMaxX` `tile.getDrawnMaxX() + width` (`:176-180`), the
 * min sides the tile's. A self `left` note mirrors it: `tile.getMinX() -
 * width` (`CommunicationTileSelfNoteLeft.java:111-116,163-165`) and
 * `tile.getDrawnMinX() - width` (`:176-180`). A `top`/`bottom` note (any
 * message): `getMinX` the tile's, `getMaxX` `max(tile.getMaxX(),
 * tile.getMinX() + width)` (`CommunicationTileNoteBottomTopAbstract.java
 * :143-154`), and no drawn override, so the `Tile.java:85-91` default -- its
 * own `getMinX`/`getMaxX`.
 */
export function wrapExtent(inner: TileExtent, side: WrapperSide, width: number): TileExtent {
  // Code review: these wrapper rules are also folded over symbolic anchors in
  // sequence-layout-parallel-disjoint.ts (selfSideWrap/topBottomWrap). Revisit if any
  // CommunicationTile*Note* extent rule changes: the two must stay in sync.
  const layout = wrapLayoutExtent(inner, side, width);
  if (side === 'right') return { ...layout, drawnMinX: inner.drawnMinX, drawnMaxX: inner.drawnMaxX + width };
  if (side === 'left') return { ...layout, drawnMinX: inner.drawnMinX - width, drawnMaxX: inner.drawnMaxX };
  return { ...layout, drawnMinX: layout.minX, drawnMaxX: layout.maxX };
}

/**
 * `CommunicationTile#getMinX`/`#getMaxX` (`:445-460`) -- `CommunicationTileSelf`'s
 * (`:256-270`) for a self message -- which the `top`/`bottom` wrappers read:
 * `point1` is `posC(ls1)`, `point2` `posC(ls2)` (`posB`, or `posD` when
 * reverse, of a created head, `:435-442`); the max is the right point or the
 * left one plus the arrow component's `getTextWidth + getArrowDeltaX`
 * (`ComponentRoseArrow.java:347-349`).
 */
export function messageExtent(owner: MessageEvent, ctx: EventProcessingContext): { minX: number; maxX: number } {
  const from = ctx.participantMap.get(owner.from);
  const to = ctx.participantMap.get(owner.to);
  // Code review: a missing participant yields a {0,0} extent rather than an error. Revisit if
  // participants can ever be absent from ctx.participantMap here.
  if (from === undefined || to === undefined) return { minX: 0, maxX: 0 };
  if (owner.from === owner.to) {
    return { minX: selfMinX(owner, from.centerX, ctx), maxX: selfMaxX(owner, from.centerX, ctx) };
  }
  const reverse = isReverse(owner, ctx);
  const point2 = owner.create === true ? (reverse ? to.x + to.width : to.x) : to.centerX;
  const [left, right] = reverse ? [point2, from.centerX] : [from.centerX, point2];
  const paint = messagePaint(owner.styleBuilder, owner.stereotype, owner.arrow, false);
  const width =
    messageLabelWidth(owner.label, numberTextOf(owner), paint.font, ctx, paint.wrapWidth) +
    2 * ARROW_PADDING_X +
    ARROW_DELTA_X;
  return { minX: left, maxX: Math.max(right, left + width) };
}
