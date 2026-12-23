import { UTranslate, type Point2D } from '../klimt/UTranslate.js';
import type { Paint } from '../paint.js';
import type { Extremity } from './extremity/Extremity.js';
import { buildExtremityFactory, isFillDecor, lookupDecors1, lookupDecors2 } from './extremity/link-decor.js';
import type { LinkDecorName } from './extremity/link-decor.js';
import type { Side } from './extremity/Side.js';

/**
 * svek-edge-extremity.ts — `SvekEdge#getExtremitySimplier`
 * (`LinkStrategy.SIMPLEST` — the only reachable strategy, see
 * `SvekEdge.ts`'s doc comment). Split out of `SvekEdge.ts` to keep that
 * file under this project's 500-line cap (reported split).
 *
 * Ported: the extremity-factory lookup + construction
 * (`extremityFactory.createUDrawable(center, angle, side)` — `side`
 * defaults to `null` when a caller has no node-contact geometry to offer,
 * matching `SvekEdge#getExtremitySimplier`'s own `nodeContact == null`
 * branch, `SvekEdge.java:544-546`) and the dotPath-trim delta math (`new
 * UTranslate(decorationLength, 0).rotate(angle - Math.PI)`, ported as
 * direct `cos`/`sin` since this port's `UTranslate` has no `.rotate()` —
 * see `rotate-point.ts`'s module doc comment for the same deferral
 * pattern).
 *
 * cdd3-T33 (C-11): `side` is now an explicit optional parameter, forwarded
 * unchanged to `factory.createUDrawable`; `SvekEdge.ts` hands over the side `svek-edge-input.ts` read from
 * the solved nodes (csd T4), `null` for an end with no node.
 *
 * The `kal` parameter stays with the caller (`SvekEdge.ts`'s constructor): it
 * hands over the centre already on the far side of the qualifier box and
 * composes the box's translate with `trim`.
 */
export interface PlacedExtremity {
  readonly drawable: Extremity;
  readonly isFill: boolean;
  readonly trim: UTranslate;
}

function decorTrim(angle: number, decorationLength: number): UTranslate {
  const theta = angle - Math.PI;
  return new UTranslate(decorationLength * Math.cos(theta), decorationLength * Math.sin(theta));
}

/** Places the extremity of a resolved {@link LinkDecorName}. */
function place(
  name: LinkDecorName,
  point: Point2D,
  angle: number,
  backgroundColor: Paint,
  side: Side | null,
): PlacedExtremity {
  const factory = buildExtremityFactory(name, backgroundColor);
  const drawable = factory.createUDrawable(point, angle, side);
  return { drawable, isFill: isFillDecor(name), trim: decorTrim(angle, drawable.getDecorationLength()) };
}

/** Tail-side (near `points[0]` / `from`) — upstream's `head1`,
 *  resolved via `LinkDecor.lookupDecors1`. */
export function placeTailExtremity(
  token: string | undefined,
  point: Point2D,
  angle: number,
  backgroundColor: Paint,
  side?: Side,
): PlacedExtremity | undefined {
  const name = lookupDecors1(token);
  return name === undefined ? undefined : place(name, point, angle, backgroundColor, side ?? null);
}

/** Head-side (near the last point / `to`) — upstream's `head2`,
 *  resolved via `LinkDecor.lookupDecors2`. */
export function placeHeadExtremity(
  token: string | undefined,
  point: Point2D,
  angle: number,
  backgroundColor: Paint,
  side?: Side,
): PlacedExtremity | undefined {
  const name = lookupDecors2(token);
  return name === undefined ? undefined : place(name, point, angle, backgroundColor, side ?? null);
}
