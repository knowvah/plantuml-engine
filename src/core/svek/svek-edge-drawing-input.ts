/**
 * What the drawing half of `SvekEdge` (`SvekEdge.ts`) is built from: the solved line of one link and its looks, filled
 * by `svek-edge-input.ts`. Split out of `SvekEdge.ts` for the 500-line hook, which re-exports every member.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:119-166
 */
import type { HColorOrPaint } from '../klimt/color/ColorMapper.js';
import type { MagneticBorder } from '../klimt/geom/MagneticBorder.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import type { UStroke } from '../klimt/UStroke.js';
import type { Point2D } from '../klimt/UTranslate.js';
import type { Paint } from '../paint.js';
import type { MiddleDecor } from './extremity/MiddleCircleDecor.js';
import type { Side } from './extremity/Side.js';
import type { RectangleArea } from './FrontierCalculator.js';
import type { Kal } from './Kal.js';

/** What the drawing half asks of a {@link Kal}. */
export type SvekEdgeKal = Pick<Kal, 'getTranslateForDecoration' | 'drawU'>;

/** `labelText`, the block the DOT table measured, drawn as is at the table corner (`SvekEdge.java:1002-1005`). */
export interface SvekEdgeLabel {
  readonly block: TextBlock;
  /** The CENTRE of the DOT label table the engine placed (the jar's corner is `SvekEdge#getXY`). */
  readonly x: number;
  readonly y: number;
  /** The label table graphviz was given (`SvekEdge#appendTable`'s `(int)`-truncated `WIDTH`/`HEIGHT`). */
  readonly w: number;
  readonly h: number;
}

/** `startTailText` or `endHeadText`, at the corner the layout resolved (`SvekEdge.java:802-819`), drawn there (`:1007-1031`). */
export interface SvekEdgeEndText {
  readonly block: TextBlock;
  readonly x: number;
  readonly y: number;
}

/** The roles drawn on the other side of the line from their quantifier (`SvekEdge.java:1012-1014, 1025-1027, 1080-1098`). */
export interface SvekEdgeRoles {
  readonly tail?: TextBlock;
  readonly head?: TextBlock;
  /** `getNodeAreas()`: the link's two nodes, in the coordinates of the path. */
  readonly nodeAreas: () => readonly RectangleArea[];
}

/**
 * `link.getLinkConstraint()`, which draws in the jar's frame (`SvekEdge.java:1045-1064`): its points stay from one pass
 * to the next while the frame does not, so they cannot be kept in this port's (`svek-edge-constraint.ts`).
 */
export interface SvekEdgeConstraint {
  /** `labelXY.getPosition()`, the min corner of the link's label table, in this edge's coordinates. */
  readonly corner: Point2D;
  /** `DotStringFactory#getOriginShift`: what the svek frame has over this edge's coordinates. */
  readonly originShift: Point2D;
  /** Whether `moveDelta` ran: the drawing then stands in the jar's frame. */
  readonly moved: () => boolean;
  /** `setPosition(link, pt)`. */
  readonly setPosition: (pt: Point2D) => void;
  /** `drawMe(ug, skinParam)`. */
  readonly drawMe: (ug: UGraphic) => void;
}

export interface SvekEdgeInput {
  /** `Link#getUid()` (e.g. `lnk3`) — rendered as the `<g id="...">`
   *  attribute via `UGroupType.DATA_UID` (see `buildGroup`). */
  readonly uid: string;
  /** Graphviz-spline-format control points: `points[0]` is the curve
   *  start, subsequent (cp1, cp2, endpoint) triples each add one cubic
   *  bezier segment (see `svek-edge-geometry.ts`). */
  readonly points: readonly Point2D[];
  /** `Link#getEntity1().getName()` — display name of the tail entity
   *  (near `points[0]`); used by the `<!--link X to Y-->` comment and
   *  the path's `id` (`idCommentForSvg`). */
  readonly from: string;
  /** `Link#getEntity2().getName()` — display name of the head entity
   *  (near the last point). */
  readonly to: string;
  /** `Link#getEntity1().getUid()` (e.g. `ent0001`) — rendered as the
   *  group's `data-entity-1` attribute via `DATA_ENTITY_1_UID`. */
  readonly fromUid: string;
  /** `Link#getEntity2().getUid()` — rendered as `data-entity-2`. */
  readonly toUid: string;
  /** `Link#getLocation().getPosition()` — the `data-source-line`
   *  group attribute (upstream passes location unconditionally; absent
   *  here simply omits the attribute, like upstream's null location). */
  readonly sourceLine?: number;
  /** `Link#getCodeLine()` — the path's `codeLine` attribute, which only
   *  `CommandLinkClass.java:382` sets. */
  readonly codeLine?: string;
  /**
   * `Link#commentForSvg`/`idCommentForSvg`, which read the raw `type` field while a sametail link is drawn undecorated
   * (`Link.java:106-121, 238-239`); absent, they come from the decors drawn.
   */
  readonly linkComment?: { readonly comment: string; readonly id: string };
  /** `link.getUrl()` (`SvekEdge.java:910-912, 1042-1043`): the anchor around the path, arrowheads and labels. */
  readonly url?: { readonly url: string; readonly tooltip: string };
  /** The stroke `SvekEdge#drawU` applies: the arrow style's, else the link type's (`SvekEdge.java:948-957`). */
  readonly stroke: UStroke;
  /** `Rainbow#getArrowHeadColor` (`HeadColor`, `Rainbow.java:83-90`); absent means {@link color}. */
  readonly headColor?: HColorOrPaint;
  /** `link.getSupplementaryColors()`: extra paths drawn offset (`SvekEdge.java:1172-1176`). */
  readonly supplementaryColors?: readonly HColorOrPaint[];
  /** `linkType.getMiddleDecor()` with `getMiddleFactory(arrowLollipopColor, backgroundColor)` (`:1033-1040`). */
  readonly middleDecor?: { readonly decor: MiddleDecor; readonly backColor: Paint; readonly diagramBackColor: Paint };
  /** `startTailText`, `endHeadText` (`:329-339`), at the corner the layout resolved (`:802-819`). */
  readonly tailQuantifier?: SvekEdgeEndText;
  readonly headQuantifier?: SvekEdgeEndText;
  /** `startTailRoleText`, `endHeadRoleText` of an end that has a quantifier too, and `getNodeAreas()` (`:1012-1014, 1025-1027, 1091-1098`). */
  readonly roles?: SvekEdgeRoles;
  /** `kal1`, `kal2`: the qualifier boxes, between an end's decoration and its class (`:242-246, 1066-1070`). */
  readonly kal1?: SvekEdgeKal;
  readonly kal2?: SvekEdgeKal;
  /**
   * The moves `Kal#moveX` made of the line's start (`moveStartPoint`, `:1377-1380`), in order: the line's own live
   * list, so a drawing half built later replays them all on the path it shortened for its decorations.
   */
  readonly startMoves?: readonly Point2D[];
  /** `nodeContact.getRectangleArea().getClosestSide(center)` at each end when the line was solved (`:571-573`). */
  readonly tailSide?: Side;
  readonly headSide?: Side;
  /** `getSvekNode1/2().getMagneticBorder()`, or the cluster's (`:973-993`), in this edge's coordinates. */
  readonly magnet1?: MagneticBorder | undefined;
  readonly magnet2?: MagneticBorder | undefined;
  /** Raw decor token near `from` (`DescriptiveLink.tailDecor` — e.g.
   *  `'<|'`, `'o'`, `'<<'`) — upstream's `head1`, resolved via
   *  `LinkDecor.lookupDecors1` (`link-decor.ts`). */
  readonly tailDecor?: string;
  /** Raw decor token near `to` — upstream's `head2`, resolved via
   *  `LinkDecor.lookupDecors2`. */
  readonly headDecor?: string;
  /** Line/arrowhead-fill color — upstream's `Rainbow#getColor()`
   *  (this port has no multi-color `Rainbow`, so one color serves both
   *  the line and every filled extremity). */
  readonly color: HColorOrPaint;
  /** Diagram background paint — upstream's `skinParam.getBackgroundColor()`,
   *  used by hollow decors (`CIRCLE`, `SQUARE`, `SVEK_CIRCLE_CONNECT`, …)
   *  to punch a background-colored hole. */
  readonly backgroundColor: Paint;
  readonly label?: SvekEdgeLabel;
  readonly constraint?: SvekEdgeConstraint;
  /** `!pragma EDGE_CORNER_RADIUS`, a positive number (`:961-971`). */
  readonly cornerRadius?: number;
}
