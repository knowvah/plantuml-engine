/**
 * Draw-time resolution of a `'TIPS'` leaf against its host -- the port of
 * `EntityImageTips#drawU`'s per-tip loop as a PURE function of the finished
 * geometry, consumed by both draw passes: `class-ink-box.ts#buildInkBox`
 * (this port's `LimitFinder` -- a dropped tip contributes no ink, exactly as
 * upstream's early `return` draws nothing into the limit finder) and
 * `renderer.ts` (the SVG pass). Nothing here runs during the geo build:
 * mission `note-leaf-model` D3 moved this out of the geo build, which used
 * to need every classifier's position + row text BEFORE a note geo could
 * exist -- upstream has no such phase, `GeneralImageBuilder#
 * createEntityImageBlock` hands `EntityImageTips` the `bibliotekon`
 * (`:219-220`) and everything below happens inside `drawU`.
 *
 * Upstream shape being mirrored, line by line of `drawU`:
 *  - `bibliotekon.getOnlyOther(tmp)` / `bibliotekon.getNode(other)` null ->
 *    "Error1"/"Error2" `return` BEFORE the loop: a host that is not a drawn
 *    classifier drops the WHOLE group (jar-verified 2026-08-15 with the
 *    pinned 1.2026.7beta11 jar: `note left of P::m` on a package and a
 *    `remove`d host both print `Error2 in EntityImageTips` and draw no tip,
 *    the canvas shrinking to the remaining leaves).
 *  - `position.reverseDirection()`, then `if (direction == RIGHT && x < 0)
 *    direction = direction.getInv()` -- {@link resolveTipDirection}.
 *  - per tip, in `getTips()` order: `nodeOther.getBestMatch(member)` null ->
 *    `return` (this AND every later tip in the group draw nothing);
 *    `pp1 = (0, dim.height/2)`; `pp2 = (positionOther - positionMe) +
 *    (memberPosition.getMaxX() | getMinX(), memberPosition.getCenterY() -
 *    height)` -- {@link tipAnchor}; `height += dim.height + ySpacing`.
 *    The running `height` term is exactly this tip's own stacked `y` minus
 *    the group's top, which the geo build already folded into `NoteGeo.y`
 *    (`note-geo.ts#tipGeosAt` advances by `height +
 *    OPALE_Y_SPACING` per tip), so `positionMe.y + height == note.y`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageTips.java#drawU
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/GeneralImageBuilder.java:219-220
 */
import type { NotePosition } from './ast.js';
import { type OpalePoint } from './note-opale.js';
import type { NoteGeo, ClassifierAnchor } from './note-layout-types.js';
import type { ClassCoreLeaf } from './class-geo-types.js';
import type { XRectangle2D } from '../../core/klimt/geom/XRectangle2D.js';

/** A resolved tip's notch, LOCAL to the note's own (0,0)-at-top-left frame
 *  (`note-opale.ts#OpaleConnector`) -- what `renderer-note.ts#renderTipNote`
 *  draws. */
export interface TipShape {
  direction: 'left' | 'right';
  pp1: OpalePoint;
  pp2: OpalePoint;
}

/** `'dropped'` == `EntityImageTips#drawU` returned before drawing this tip:
 *  no box, no notch, no text, no ink. */
export type TipResolution = TipShape | 'dropped';

/**
 * A group's shared direction -- `EntityImageTips.java`'s `getPosition()`/
 * `reverseDirection()` plus its one-sided flip correction (`if (direction ==
 * Direction.RIGHT && x < 0) direction = direction.getInv()`). Every member of
 * a group shares the host, side and `x`, so this is computed once per group.
 * @see ~/git/plantuml/.../svek/image/EntityImageTips.java#drawU
 */
function resolveTipDirection(position: NotePosition, hostX: number, noteX: number): 'left' | 'right' {
  // Position.LEFT.reverseDirection() === RIGHT; Position.RIGHT.reverseDirection() === LEFT.
  const initial: 'left' | 'right' = position === 'left' ? 'right' : 'left';
  const xRaw = hostX - noteX;
  return initial === 'right' && xRaw < 0 ? 'left' : initial;
}

/**
 * {@link tipAnchor} for a host core draws: `memberPosition` is the image's own answer.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageTips.java:171-177
 */
function coreTipAnchor(
  host: ClassifierAnchor,
  note: NoteGeo,
  memberPosition: XRectangle2D,
  direction: 'left' | 'right',
): OpalePoint {
  return {
    x: host.x - note.x + (direction === 'left' ? memberPosition.getMaxX() : memberPosition.getMinX()),
    y: host.y - note.y + memberPosition.getCenterY(),
  };
}

/** {@link resolveGroup} for a host core draws. */
function resolveCoreGroup(
  members: readonly NoteGeo[],
  host: ClassifierAnchor,
  innerPosition: ClassCoreLeaf['innerPosition'],
  out: Map<string, TipResolution>,
): void {
  let aborted = false;
  for (const note of members) {
    const memberPosition = aborted ? undefined : innerPosition(note.tipRequest!.member);
    if (memberPosition === undefined) {
      aborted = true;
      out.set(note.id, 'dropped');
      continue;
    }
    const direction = resolveTipDirection(note.tipRequest!.position, host.x, note.x);
    out.set(note.id, {
      direction,
      pp1: { x: 0, y: note.height / 2 },
      pp2: coreTipAnchor(host, note, memberPosition, direction),
    });
  }
}

/**
 * Resolve every `'TIPS'` leaf in `notes` against `classifiers`. Returns one
 * entry per `'TIPS'` geo (never for a `'NOTE'`), keyed by `NoteGeo.id`.
 *
 * Grouping: upstream keeps ONE `TIPS` entity per (host, side) --
 * `CommandFactoryTipOnEntity`'s `idShort + "$$$" + position` quark -- with
 * every `::member` line a tip inside it, drawn in insertion order. This port
 * keeps one geo per tip, so the group is recovered here by (`target`,
 * `position`) in ARRAY order, which is the same stacking order
 * `note-geo.ts#tipGeosAt` laid them out in.
 */
/** Recover upstream's one-`TIPS`-entity-per-(host, side) grouping from the
 *  flat geo array -- see {@link resolveTips}'s own doc comment. */
function groupTips(notes: readonly NoteGeo[]): NoteGeo[][] {
  const groups = new Map<string, NoteGeo[]>();
  for (const note of notes) {
    if (note.kind !== 'tips' || note.tipRequest === undefined) continue;
    const key = `${note.target ?? ''}|${note.tipRequest.position}`;
    const bucket = groups.get(key) ?? [];
    bucket.push(note);
    groups.set(key, bucket);
  }
  return [...groups.values()];
}

export function resolveTips(
  notes: readonly NoteGeo[],
  classifiers: ReadonlyArray<ClassifierAnchor>,
): ReadonlyMap<string, TipResolution> {
  const out = new Map<string, TipResolution>();
  const groups = groupTips(notes);
  if (groups.length === 0) return out;
  const hostById = new Map(classifiers.map((c) => [c.id, c]));
  for (const members of groups) {
    const target = members[0]!.target;
    const host = target === undefined ? undefined : hostById.get(target);
    // `bibliotekon.getOnlyOther`/`getNode(other)` null -> "Error1"/"Error2"
    // return BEFORE the loop: the whole group draws nothing.
    if (host === undefined) {
      for (const note of members) out.set(note.id, 'dropped');
      continue;
    }
    resolveCoreGroup(members, host, host.coreLeaf.innerPosition, out);
  }
  return out;
}
