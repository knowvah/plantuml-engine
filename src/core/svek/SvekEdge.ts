import type { UGraphic } from '../klimt/UGraphic.js';
import type { UDrawable } from '../klimt/shape/UDrawable.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import type { Point2D } from '../klimt/UTranslate.js';
import type { Paint } from '../paint.js';
import { HColorSimple } from '../klimt/color/HColorSimple.js';
import type { HColorOrPaint } from '../klimt/color/ColorMapper.js';
import { UTranslate } from '../klimt/UTranslate.js';
import { UComment } from '../klimt/shape/UComment.js';
import { UGroup, UGroupType } from '../klimt/shape/UGroup.js';
import { Fore } from '../klimt/Fore.js';
import { Back } from '../klimt/Back.js';
import type { DotPath } from '../klimt/shape/DotPath.js';
import { arrowDirectionInRadianOf, buildDotPathFromSplinePoints } from './svek-edge-geometry.js';
import { placeHeadExtremity, placeTailExtremity } from './svek-edge-extremity.js';
import type { PlacedExtremity } from './svek-edge-extremity.js';
import { ExtremityArrow } from './extremity/ExtremityArrow.js';
import type { SName } from '../style/SName.js';
import { StyleQueries } from '../style/StyleQueries.js';
import type { StyleQuery } from '../style/StyleQuery.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import { drawMiddleDecor, LABEL_SHIELD, type MiddleDecor } from './extremity/MiddleCircleDecor.js';
import type { MagneticBorder } from '../klimt/geom/MagneticBorder.js';
import { UStroke } from '../klimt/UStroke.js';
import { getLinkTypeName, looksLikeRevertedForSvg, lookupDecors1, lookupDecors2 } from './extremity/link-decor.js';
import type { LinkDecorName } from './extremity/link-decor.js';

/**
 * SvekEdge.ts — the DRAWING half of `svek/SvekEdge.java` (~1361 ln):
 * spline body, per-end extremity decorations, dashed/bold styling,
 * label placement, and the edge's own comment/group
 * wrapper. The LAYOUT half is `svek-edge-line.ts` (the solved line),
 * `svek-edge-texts.ts` (labels) and `svek-edge-dot-line.ts` (DOT).
 *
 * `LinkStrategy.SIMPLEST`-only scope (verified against upstream, not
 * an assumption): `Link.getLinkStrategy()` (abel/Link.java:103) always
 * returns `LinkStrategy.SIMPLEST` — the `LEGACY_toberemoved` branch is
 * a commented-out dead `return` in the SAME method. Every upstream
 * `SvekEdge` member gated on `getLinkStrategy() == LEGACY_toberemoved`
 * (`getExtremity`, `getExtremitySpecial`, `isThereTwo`, `count`,
 * `PointListIterator`-based extraction from a rendered graphviz SVG
 * string) is therefore DEAD CODE in the current upstream jar and is
 * NOT ported here — this port's own layout never round-trips through a
 * rendered graphviz SVG string in the first place (`SvekEdgeInput
 * .points` already carries plain control-point numbers), so there
 * would be nothing to feed that machinery even if it were ported.
 *
 * `SvekEdgeInput` below is this class's own shape, so an engine without
 * a core `Link` (class, until #336) can fill it: `Link#getUid`, the
 * entity names and uids, `getLocation` and `getCodeLine` are plain
 * fields, and `commentForSvg`/`idCommentForSvg` (Link.java:106-121) are
 * private methods below. `svek-edge-input.ts` fills it from a core
 * `Link` for every engine on the core driver.
 */

/** `HColor#isTransparent` over the spellings a `Paint` can hold (`HColorSet.java:82-83`). */
export function isTransparentPaint(paint: HColorOrPaint): boolean {
  if (paint instanceof HColorSimple) return paint.isTransparent();
  if (typeof paint !== 'string') return false;
  const lower = paint.toLowerCase();
  return lower === 'none' || lower === 'transparent' || lower === '#00000000';
}

/**
 * `getDefaultStyleDefinition(stereotype)` (`SvekEdge.java:816-821`): the arrow query of a diagram kind
 * (`diagram` is its `DiagramType#getStyleName`), with the link's stereotype. The label's font
 * (`GraphvizImageBuilder.java:234-235`) and `EntityImageTransitionLabel.java:65-70` ask the same query.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:816-821
 */
export function getDefaultStyleDefinition(diagram: SName, stereotype: Stereotype | undefined): StyleQuery {
  return StyleQueries.ARROW.add(diagram).withStereotype(stereotype);
}

/** `labelText`, the block the DOT table measured, drawn as is at the table corner (`SvekEdge.java:976-979`). */
export interface SvekEdgeLabel {
  readonly block: TextBlock;
  /** The CENTRE of the DOT label table the engine placed (the jar's corner is `SvekEdge#getXY`). */
  readonly x: number;
  readonly y: number;
  /** The label table graphviz was given (`SvekEdge#appendTable`'s `(int)`-truncated `WIDTH`/`HEIGHT`). */
  readonly w: number;
  readonly h: number;
}

/** `startTailText` or `endHeadText`, at the corner the layout resolved (`SvekEdge.java:776-792, 1210-1221`). */
export interface SvekEdgeEndText {
  readonly block: TextBlock;
  readonly x: number;
  readonly y: number;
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
  /** `Link#getCodeLine()` — the path's `codeLine` attribute (only
   *  emitted by upstream under `-codeLine`-style tracing; optional). */
  readonly codeLine?: string;
  /**
   * `Link#commentForSvg`/`idCommentForSvg`, which read the raw `type` field while a sametail link is drawn undecorated
   * (`Link.java:106-121, 238-239`); absent, they come from the decors drawn.
   */
  readonly linkComment?: { readonly comment: string; readonly id: string };
  /** `link.getUrl()` (`SvekEdge.java:884-886`, `:1016-1017`): the anchor around the path, arrowheads and labels. */
  readonly url?: { readonly url: string; readonly tooltip: string };
  /** The stroke `SvekEdge#drawU` applies: the arrow style's, else the link type's (`SvekEdge.java:921-931`). */
  readonly stroke: UStroke;
  /** `Rainbow#getArrowHeadColor` (`HeadColor`, `Rainbow.java:83-90`); absent means {@link color}. */
  readonly headColor?: HColorOrPaint;
  /** `link.getSupplementaryColors()`: extra paths drawn offset (`SvekEdge.java:1141-1145`). */
  readonly supplementaryColors?: readonly HColorOrPaint[];
  /** `linkType.getMiddleDecor()` with `getMiddleFactory(arrowLollipopColor, backgroundColor)` (`:982-990`). */
  readonly middleDecor?: { readonly decor: MiddleDecor; readonly backColor: Paint; readonly diagramBackColor: Paint };
  /** `startTailText`, `endHeadText` (`:330-340`), centred on the table graphviz placed (`:981-1005`). */
  readonly tailQuantifier?: SvekEdgeEndText;
  readonly headQuantifier?: SvekEdgeEndText;
  /** `getSvekNode1/2().getMagneticBorder()`, or the cluster's (`:923-942`), in this edge's coordinates. */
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
}

/** Duck-typed widening of `UGraphic` for the two group methods T2
 *  deferred off the shared interface (see `UGraphic.ts`'s doc comment —
 *  `UGraphicSvg` carries them as extra public members beyond the
 *  interface surface). Calls are feature-detected and silently skipped
 *  when absent (e.g. a minimal test double), matching this port's
 *  "widen locally via optional members" pattern rather than expanding
 *  the shared `UGraphic` interface from this task's write-set. */
interface GroupCapableUGraphic {
  startGroup?(group: UGroup): void;
  closeGroup?(): void;
  startUrl?(url: { readonly url: string; readonly tooltip: string }): void;
  closeUrl?(): void;
}

/**
 * SvekEdge — a drawable svek link: spline body + both end extremities
 * + label and end texts, through a klimt `UGraphic`.
 *
 * Upstream: `svek/SvekEdge.java`'s `drawU` (comment + group + path id
 * stamping, SvekEdge.java:830-948) + the `solveLine` subset that
 * builds `extremity1`/`extremity2` and trims `dotPath`
 * (`getExtremitySimplier`, ported in `svek-edge-extremity.ts`) +
 * `drawRainbow` (ported inline below, single-color simplification —
 * see the class doc comment's cut-line pointer) + `uniq`/
 * `setSharedIds` (SvekEdge.java:824-827, 1093-1105).
 */
export class SvekEdge implements UDrawable {
  private readonly input: SvekEdgeInput;
  private readonly dotPath: DotPath;
  private readonly tailExtremity: PlacedExtremity | undefined;
  private readonly headExtremity: PlacedExtremity | undefined;
  /** Upstream `LinkType.decor1` — the HEAD-side decor (near entity 2);
   *  `CommandLinkElement.java:140` builds `new LinkType(d2, d1)`,
   *  swapping the token-side numbering (see `link-decor.ts`). */
  private readonly decor1: LinkDecorName | undefined;
  /** Upstream `LinkType.decor2` — the TAIL-side decor (near entity 1). */
  private readonly decor2: LinkDecorName | undefined;
  /** Upstream `setSharedIds(Set<String> ids)` — one set shared across
   *  every edge of a diagram so duplicate links get `-1`/`-2`-suffixed
   *  path ids. Defaults to a per-instance set (a single edge drawn
   *  standalone needs no cross-edge dedup). */
  private ids: Set<string> = new Set();

  constructor(input: SvekEdgeInput) {
    this.input = input;
    this.decor1 = lookupDecors2(input.headDecor);
    this.decor2 = lookupDecors1(input.tailDecor);
    const dotPath = buildDotPathFromSplinePoints(input.points);

    this.tailExtremity = placeTailExtremity(
      input.tailDecor,
      dotPath.getStartPoint(),
      dotPath.getStartAngle() + Math.PI,
      input.backgroundColor,
    );
    if (this.tailExtremity !== undefined) {
      dotPath.moveStartPoint(this.tailExtremity.trim.x, this.tailExtremity.trim.y);
    }

    this.headExtremity = placeHeadExtremity(
      input.headDecor,
      dotPath.getEndPoint(),
      dotPath.getEndAngle(),
      input.backgroundColor,
    );
    if (this.headExtremity !== undefined) {
      dotPath.moveEndPoint(this.headExtremity.trim.x, this.headExtremity.trim.y);
    }

    this.dotPath = dotPath;
  }

  /** Upstream: `SvekEdge#setSharedIds` (SvekEdge.java:826). */
  setSharedIds(ids: Set<string>): void {
    this.ids = ids;
  }

  /** Upstream: `Link#commentForSvg()` (Link.java:116) — see the class
   *  doc comment on why the two Link members live here. */
  private commentForSvg(): UComment {
    if (this.input.linkComment !== undefined) return new UComment(this.input.linkComment.comment);
    if (looksLikeRevertedForSvg(this.decor1, this.decor2))
      return new UComment(`reverse link ${this.input.from} to ${this.input.to}`);
    return new UComment(`link ${this.input.from} to ${this.input.to}`);
  }

  /** Upstream: `Link#idCommentForSvg()` (Link.java:106) — becomes the
   *  `<path id="...">` attribute via `setCommentAndCodeLine`. The
   *  middle branch (`looksLikeNoDecorAtAllSvg` -> plain `X-Y`) is
   *  inlined: both-NONE or both-set. */
  private idCommentForSvg(): string {
    if (this.input.linkComment !== undefined) return this.input.linkComment.id;
    if (looksLikeRevertedForSvg(this.decor1, this.decor2)) return `${this.input.from}-backto-${this.input.to}`;
    if ((this.decor1 === undefined) === (this.decor2 === undefined)) return `${this.input.from}-${this.input.to}`;
    return `${this.input.from}-to-${this.input.to}`;
  }

  /**
   * Upstream: the `UGroup` block of `SvekEdge#drawU`
   * (SvekEdge.java:845-855), put-for-put in source order. Two of the
   * keys (`ID`, and the display-name `DATA_ENTITY_1`/`DATA_ENTITY_2`)
   * are dropped by `applyGroupAttribute` (`xml-writer.ts` — verified
   * upstream quirk); they are still put here verbatim. The rendered
   * `id`/`data-entity-1`/`data-entity-2` come from `DATA_UID`/
   * `DATA_ENTITY_1_UID`/`DATA_ENTITY_2_UID`, and `EnumMap` declaration
   * order (see `UGroup.asMap`) yields the jar's attribute order.
   */
  private buildGroup(): UGroup {
    const input = this.input;
    const group = new UGroup(input.sourceLine !== undefined ? { position: input.sourceLine } : null);
    group.put(UGroupType.DATA_UID, input.uid);
    group.put(UGroupType.CLASS, 'link');
    group.put(UGroupType.ID, `link_${input.from}_${input.to}`);
    group.put(UGroupType.DATA_ENTITY_1, input.from);
    group.put(UGroupType.DATA_ENTITY_2, input.to);
    group.put(UGroupType.DATA_ENTITY_1_UID, input.fromUid);
    group.put(UGroupType.DATA_ENTITY_2_UID, input.toUid);
    const linkTypeName = getLinkTypeName(this.decor1, this.decor2);
    if (linkTypeName !== undefined) group.put(UGroupType.DATA_LINK_TYPE, linkTypeName);
    return group;
  }

  /** Upstream: `SvekEdge#uniq` (SvekEdge.java:1093), verbatim. */
  private uniq(ids: Set<string>, comment: string): string {
    if (!ids.has(comment)) {
      ids.add(comment);
      return comment;
    }
    let i = 1;
    for (;;) {
      const candidate = `${comment}-${i}`;
      if (!ids.has(candidate)) {
        ids.add(candidate);
        return candidate;
      }
      i++;
    }
  }

  drawU(ug: UGraphic): void {
    ug.draw(this.commentForSvg());
    const groupable = ug as UGraphic & GroupCapableUGraphic;
    groupable.startGroup?.(this.buildGroup());
    if (this.input.url !== undefined) groupable.startUrl?.(this.input.url);

    const { stroke } = this.input;
    const lined = ug.apply(new Fore(this.input.color)).apply(new Back('none')).apply(stroke);
    // `SvekEdge.java:950`: labels and the middle decor draw under `UStroke.simple()`.
    const simple = ug.apply(new Fore(this.input.color)).apply(new Back('none')).apply(UStroke.simple());
    const bounder = ug.getStringBounder();
    const todraw = this.dotPath.copy();
    const force1 = this.input.magnet1?.getForceAt(todraw.getStartPoint(), bounder) ?? UTranslate.none();
    const force2 = this.input.magnet2?.getForceAt(todraw.getEndPoint(), bounder) ?? UTranslate.none();
    todraw.moveStartPoint(force1);
    todraw.moveEndPoint(force2);
    todraw.setCommentAndCodeLine(this.uniq(this.ids, this.idCommentForSvg()), this.input.codeLine ?? null);
    lined.draw(todraw);

    this.drawExtremity(lined.apply(force1), this.tailExtremity, stroke.onlyThickness());
    this.drawExtremity(lined.apply(force2), this.headExtremity, stroke.onlyThickness());
    (this.input.supplementaryColors ?? []).forEach((color, i) => {
      lined
        .apply(new UTranslate(2 * (i + 1), 2 * (i + 1)))
        .apply(new Fore(color))
        .draw(todraw);
    });
    this.drawLabel(simple);
    this.drawEndText(simple, this.input.tailQuantifier);
    this.drawEndText(simple, this.input.headQuantifier);
    this.drawMiddle(simple);

    if (this.input.url !== undefined) groupable.closeUrl?.();
    groupable.closeGroup?.();
  }

  /**
   * `SvekResult#drawU` draws a hidden edge through `ug.apply(UHidden.HIDDEN)` (SvekResult.java:98): each
   * `SvgGraphics` element writer is gated by `if (hidden == false)` (SvgGraphics.java:337,352,...), so the
   * `<g class="link">` stays empty (and is dropped), while `SvekEdge#drawU`'s comment (SvekEdge.java:845) is
   * still written and `uniq(ids, ...)` still consumes the path id (SvekEdge.java:944). The ink extent is
   * counted by the LimitFinder pass, which draws the edge un-hidden (it never sees `UHidden`).
   */
  drawHiddenU(ug: UGraphic): void {
    ug.draw(this.commentForSvg());
    this.uniq(this.ids, this.idCommentForSvg());
  }

  /** `drawRainbow` (`SvekEdge.java:1113-1139`): under a transparent `HeadColor` only an arrow draws, as a line. */
  private drawExtremity(ug: UGraphic, placed: PlacedExtremity | undefined, thicknessOnlyStroke: UStroke): void {
    if (placed === undefined) return;
    const head = this.input.headColor ?? this.input.color;
    if (isTransparentPaint(head)) {
      if (placed.drawable instanceof ExtremityArrow)
        placed.drawable.drawLineIfTransparent(ug.apply(thicknessOnlyStroke));
      return;
    }
    const backed = ug
      .apply(new Fore(head))
      .apply(thicknessOnlyStroke)
      .apply(new Back(placed.isFill ? this.input.color : 'none'));
    placed.drawable.drawU(backed);
  }

  /** The text block at the placed table's corner. @see SvekEdge.java:981-1005 */
  private drawEndText(ug: UGraphic, end: SvekEdgeEndText | undefined): void {
    if (end !== undefined) end.block.drawU(ug.apply(new UTranslate(end.x, end.y)));
  }

  /** The drawn path's direction, whatever the link's arrow. @see SvekEdge.java:208-217 */
  getArrowDirectionInRadianInternal(): number {
    return arrowDirectionInRadianOf(this.dotPath, this.input.fromUid === this.input.toUid);
  }

  /** `SvekEdge.java:982-990`. */
  private drawMiddle(ug: UGraphic): void {
    const middle = this.input.middleDecor;
    if (middle === undefined) return;
    const { point, angle } = this.dotPath.getMiddle();
    const angleDeg = (-angle * 180) / Math.PI;
    drawMiddleDecor(ug.apply(new UTranslate(point.x, point.y)), middle.decor, angleDeg - 45, middle);
  }

  /** `labelXY` is the table's min corner (`getXY`, `:834-841`): the placed centre less half the truncated table.
   *  @see SvekEdge.java:976-979 */
  private drawLabel(ug: UGraphic): void {
    const { label } = this.input;
    if (label === undefined) return;
    const shield = this.input.middleDecor === undefined ? 0 : LABEL_SHIELD;
    const corner = new UTranslate(
      label.x - Math.trunc(label.w) / 2 + shield,
      label.y - Math.trunc(label.h) / 2 + shield,
    );
    label.block.drawU(ug.apply(corner));
  }
}
