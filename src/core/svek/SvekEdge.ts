import type { UGraphic } from '../klimt/UGraphic.js';
import type { UDrawable } from '../klimt/shape/UDrawable.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import type { Point2D } from '../klimt/UTranslate.js';
import { HColorSimple } from '../klimt/color/HColorSimple.js';
import type { HColorOrPaint } from '../klimt/color/ColorMapper.js';
import { UTranslate } from '../klimt/UTranslate.js';
import { markLinkPart } from '../klimt/drawing/link-part.js';
import { UComment } from '../klimt/shape/UComment.js';
import { UGroup, UGroupType } from '../klimt/shape/UGroup.js';
import { Fore } from '../klimt/Fore.js';
import { Back } from '../klimt/Back.js';
import type { DotPath } from '../klimt/shape/DotPath.js';
import { arrowDirectionInRadianOf, buildDotPathFromSplinePoints } from './svek-edge-geometry.js';
import { placeHeadExtremity, placeTailExtremity } from './svek-edge-extremity.js';
import type { PlacedExtremity } from './svek-edge-extremity.js';
import { ExtremityArrow } from './extremity/ExtremityArrow.js';
import { getPosition } from './RoleLabels.js';
import { drawConstraint, placeConstraint } from './svek-edge-constraint.js';
import type { SvekEdgeEndText, SvekEdgeInput } from './svek-edge-drawing-input.js';
import { drawMiddleDecor, LABEL_SHIELD } from './extremity/MiddleCircleDecor.js';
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
 * `SvekEdgeInput` (`svek-edge-drawing-input.ts`) is this class's own shape: `Link#getUid`, the
 * entity names and uids, `getLocation` and `getCodeLine` are plain
 * fields, and `commentForSvg`/`idCommentForSvg` (Link.java:106-121) are
 * private methods below. `svek-edge-input.ts` fills it from a core
 * `Link` for every engine.
 */

/** `HColor#isTransparent` over the spellings a `Paint` can hold (`HColorSet.java:82-83`). */
function isTransparentPaint(paint: HColorOrPaint): boolean {
  if (paint instanceof HColorSimple) return paint.isTransparent();
  if (typeof paint !== 'string') return false;
  const lower = paint.toLowerCase();
  return lower === 'none' || lower === 'transparent' || lower === '#00000000';
}

export type { SvekEdgeEndText, SvekEdgeInput, SvekEdgeLabel } from './svek-edge-drawing-input.js';

/** Duck-typed widening of `UGraphic` for the two group methods T2
 *  deferred off the shared interface (see `UGraphic.ts`'s doc comment —
 *  `UGraphicSvg` carries them as extra public members beyond the
 *  interface surface). Calls are feature-detected and silently skipped
 *  when absent (e.g. a minimal test double), matching this port's
 *  "widen locally via optional members" pattern rather than expanding
 *  the shared `UGraphic` interface from this task's write-set. */
export interface GroupCapableUGraphic {
  startGroup?(group: UGroup): void;
  closeGroup?(): void;
  startUrl?(url: { readonly url: string; readonly tooltip: string }): void;
  closeUrl?(): void;
}

/** {@link SvekEdge}'s path at draw time, with the pull each end's extremity follows. */
export interface DisplayedPath {
  readonly todraw: DotPath;
  readonly force1: UTranslate;
  readonly force2: UTranslate;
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
  protected readonly input: SvekEdgeInput;
  protected readonly dotPath: DotPath;
  protected readonly tailExtremity: PlacedExtremity | undefined;
  protected readonly headExtremity: PlacedExtremity | undefined;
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

    const kal1 = input.kal1?.getTranslateForDecoration() ?? UTranslate.none();
    this.tailExtremity = placeTailExtremity(
      input.tailDecor,
      // `getTranslated` answers undefined for an undefined point only.
      kal1.getTranslated(dotPath.getStartPoint())!,
      dotPath.getStartAngle() + Math.PI,
      input.backgroundColor,
      input.tailSide,
    );
    if (this.tailExtremity !== undefined) dotPath.moveStartPoint(kal1.compose(this.tailExtremity.trim));

    const kal2 = input.kal2?.getTranslateForDecoration() ?? UTranslate.none();
    this.headExtremity = placeHeadExtremity(
      input.headDecor,
      kal2.getTranslated(dotPath.getEndPoint())!,
      dotPath.getEndAngle(),
      input.backgroundColor,
      input.headSide,
    );
    if (this.headExtremity !== undefined) dotPath.moveEndPoint(kal2.compose(this.headExtremity.trim));

    // `Kal#moveX` moves the line's end only: the decoration stays where it was solved, as upstream.
    for (const move of input.startMoves ?? []) dotPath.moveStartPoint(move.x, move.y);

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
  protected buildGroup(sourceLine: number | undefined): UGroup {
    const input = this.input;
    const group = new UGroup(sourceLine !== undefined ? { position: sourceLine } : null);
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

  /**
   * `x`, `y` are upstream's locals of the same name, the line's `dx`, `dy` (and a group's auto-link's width): the
   * path and the texts draw under them, while the qualifier boxes hold positions that already count them.
   * @see SvekEdge.java:908-1070
   */
  drawU(ug0: UGraphic, x = 0, y = 0): void {
    const ug = ug0.apply(new UTranslate(x, y));
    ug.draw(this.commentForSvg());
    const groupable = ug as UGraphic & GroupCapableUGraphic;
    groupable.startGroup?.(this.buildGroup(this.input.sourceLine));
    if (this.input.url !== undefined) groupable.startUrl?.(this.input.url);

    const { stroke } = this.input;
    const lined = ug.apply(new Fore(this.input.color)).apply(new Back('none')).apply(stroke);
    // `SvekEdge.java:950`: labels and the middle decor draw under `UStroke.simple()`.
    const simple = ug.apply(new Fore(this.input.color)).apply(new Back('none')).apply(UStroke.simple());
    const { todraw, force1, force2 } = this.displayedPath(ug.getStringBounder());
    todraw.setCommentAndCodeLine(this.uniq(this.ids, this.idCommentForSvg()), this.input.codeLine ?? null);
    // Port-only, as each `markLinkPart` below: the xdot output keeps a link's parts apart (ADR-004, decision 7).
    markLinkPart(ug, 'line');
    lined.draw(todraw);

    markLinkPart(ug, 'tail');
    this.drawExtremity(lined.apply(force1), this.tailExtremity, stroke.onlyThickness());
    markLinkPart(ug, 'head');
    this.drawExtremity(lined.apply(force2), this.headExtremity, stroke.onlyThickness());
    markLinkPart(ug, 'line');
    this.drawSupplementary(lined, todraw);
    this.drawTexts(simple);
    markLinkPart(ug, 'line');
    this.drawMiddle(simple);

    if (this.input.url !== undefined) groupable.closeUrl?.();
    if (this.input.constraint !== undefined) {
      const raw = ug0.apply(new Back('none')).apply(UStroke.simple());
      drawConstraint(raw, this.input.constraint, todraw.sample(), { x, y });
    }
    this.input.kal1?.drawU(ug0);
    this.input.kal2?.drawU(ug0);
    groupable.closeGroup?.();
  }

  /** `drawRainbow`'s last loop: the path once more per extra colour, 2 further each time. @see SvekEdge.java:1172-1176 */
  private drawSupplementary(lined: UGraphic, todraw: DotPath): void {
    (this.input.supplementaryColors ?? []).forEach((color, i) => {
      lined
        .apply(new UTranslate(2 * (i + 1), 2 * (i + 1)))
        .apply(new Fore(color))
        .draw(todraw);
    });
  }

  /** The label, then each end's quantifier and role. @see SvekEdge.java:1002-1031 */
  protected drawTexts(ug: UGraphic): void {
    markLinkPart(ug, 'label');
    this.drawLabel(ug);
    const { tailQuantifier, headQuantifier, roles } = this.input;
    const ends = [this.dotPath.getStartPoint(), this.dotPath.getEndPoint()] as const;
    markLinkPart(ug, 'tailLabel');
    this.drawEndText(ug, tailQuantifier);
    this.drawRoleLabel(ug, roles?.tail, tailQuantifier, ends);
    markLinkPart(ug, 'headLabel');
    this.drawEndText(ug, headQuantifier);
    this.drawRoleLabel(ug, roles?.head, headQuantifier, [ends[1], ends[0]]);
  }

  /** The path as drawn: its corners rounded, then each end pulled to the border of what it touches (`SvekEdge.java:959-993`). */
  protected displayedPath(bounder: StringBounder): DisplayedPath {
    const todraw = this.dotPath.copy();
    if (this.input.cornerRadius !== undefined) todraw.muteToRoundOrthogonalPaths(this.input.cornerRadius);
    const force1 = this.input.magnet1?.getForceAt(todraw.getStartPoint(), bounder) ?? UTranslate.none();
    const force2 = this.input.magnet2?.getForceAt(todraw.getEndPoint(), bounder) ?? UTranslate.none();
    todraw.moveStartPoint(force1);
    todraw.moveEndPoint(force2);
    return { todraw, force1, force2 };
  }

  /**
   * `SvekResult#drawU` draws a hidden edge through `ug.apply(UHidden.HIDDEN)` (SvekResult.java:98): each
   * `SvgGraphics` element writer is gated by `if (hidden == false)` (SvgGraphics.java:337,352,...), so the
   * `<g class="link">` stays empty (and is dropped), while `SvekEdge#drawU`'s comment (SvekEdge.java:845) is
   * still written and `uniq(ids, ...)` still consumes the path id (SvekEdge.java:944). The ink extent is
   * counted by the LimitFinder pass, which draws the edge un-hidden (it never sees `UHidden`). Its end of a
   * `LinkConstraint` is set all the same (SvekEdge.java:1045-1064), for the other link draws the constraint.
   */
  drawHiddenU(ug: UGraphic, x = 0, y = 0): void {
    ug.draw(this.commentForSvg());
    this.uniq(this.ids, this.idCommentForSvg());
    if (this.input.constraint === undefined) return;
    const { todraw } = this.displayedPath(ug.getStringBounder());
    placeConstraint(this.input.constraint, todraw.sample(), { x, y });
  }

  /** `drawRainbow` (`SvekEdge.java:1113-1139`): under a transparent `HeadColor` only an arrow draws, as a line. */
  protected drawExtremity(ug: UGraphic, placed: PlacedExtremity | undefined, thicknessOnlyStroke: UStroke): void {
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
  protected drawEndText(ug: UGraphic, end: SvekEdgeEndText | undefined): void {
    if (end !== undefined) end.block.drawU(ug.apply(new UTranslate(end.x, end.y)));
  }

  /**
   * The role on the other side of the line from `quantifier`; `ends` are its own end of the line, then the other.
   * @see SvekEdge.java:1080-1087
   */
  protected drawRoleLabel(
    ug: UGraphic,
    role: TextBlock | undefined,
    quantifier: SvekEdgeEndText | undefined,
    [thisEndpoint, otherEndpoint]: readonly [Point2D, Point2D],
  ): void {
    if (role === undefined || quantifier === undefined) return;
    const bounder = ug.getStringBounder();
    const qDim = quantifier.block.calculateDimension(bounder);
    const rDim = role.calculateDimension(bounder);
    const pos = getPosition(
      {
        qDim: { width: qDim.getWidth(), height: qDim.getHeight() },
        rDim: { width: rDim.getWidth(), height: rDim.getHeight() },
        quantifierPos: quantifier,
      },
      { thisEndpoint, otherEndpoint, pathSamples: this.dotPath.sample() },
      this.input.roles!.nodeAreas(), // `role` is one of `input.roles`
    );
    role.drawU(ug.apply(new UTranslate(pos.x, pos.y)));
  }

  /** The path the decorations shortened, as `solveLine` leaves it. @see SvekEdge.java:766-770 */
  getDotPath(): DotPath {
    return this.dotPath;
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
  protected drawLabel(ug: UGraphic): void {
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
