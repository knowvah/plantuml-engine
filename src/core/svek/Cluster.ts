/**
 * Cluster — the DRAWING half of a description/component/usecase-diagram
 * container (a `package`, `frame`, `node`, or component/interface acting
 * as a group): the `<!--cluster X-->` comment, the `<g class="cluster"
 * data-qualified-name="..." id="..." data-source-line="...">` decoration
 * group, and the body+title+stereotype chrome drawn inside it via
 * `ClusterDecoration`.
 *
 * Upstream: svek/Cluster.java (760 ln). This port covers ONLY the
 * drawing half; every layout/dot-generation member is UNPORTED (see the
 * cut line below). `Cluster.java` itself is a `Moveable` layout node that
 * also owns child-cluster/`SvekNode` bookkeeping, dot-string emission,
 * and rank machinery — none of that belongs to "draw this container's
 * chrome", and constructing it here would drag in `SvekNode`/`SvekEdge`/
 * `ColorSequence`/`FrontierCalculator`/the dot-generation pipeline, none
 * of which exist in this port yet (several are OTHER tasks' write-sets
 * in this mission batch).
 *
 * PORTED (drawing half):
 *  - `drawU(UGraphic)` — the `group.isHidden()` guard, the `<!--cluster
 *    X-->` comment (skipped for `##`-prefixed synthetic names), the
 *    `UGroup` decoration (`CLASS`/`ID`/`DATA_ENTITY`/`DATA_UID`/
 *    `DATA_QUALIFIED_NAME`), the package/USymbol-based body+title+
 *    stereotype draw path (border/back color resolution,
 *    `getStrokeInternal`, `ClusterDecoration`), and the defensive
 *    try/catch/finally (upstream: `catch (Exception e) {
 *    e.printStackTrace(); }` — ported as a logged catch, not a silent
 *    swallow, per this project's error-handling convention; still
 *    matches upstream's actual behavior of never letting one broken
 *    cluster abort the whole render).
 *  - `getStrokeInternal(Entity, Style)` → `getStrokeInternal(specificLine
 *    Stroke, styleStroke)`, adapted to take the two already-resolved
 *    values directly (see below).
 *  - `getBackColor(Style)` (instance) + the static `getBackColor(...)`
 *    overload — collapsed into one pure `resolveBackColor` (see its own
 *    doc comment for why the two Java overloads collapse to one).
 *  - The border-color / round-corner branch logic inside `drawU`
 *    (`resolveBorderColor`, `resolveRoundCorner`).
 *
 * UNPORTED — layout-half (needs `SvekNode`/`SvekEdge`/dot-generation
 * machinery not part of drawing, several of them other tasks' write-sets
 * this mission batch):
 *  - Constructor overloads, `parentCluster`/`group`/`nodes`/`children`/
 *    `color`/`colorTitle`/`colorNoteTop`/`colorNoteBottom`/`skinParam`/
 *    `diagram` fields, `createChild`, `getParentCluster`, `getChildren`,
 *    `getGroups`, `getGroup` — the cluster TREE and its `ColorSequence`-
 *    assigned dot identifiers; this port's `Cluster` is a single
 *    self-contained drawable, constructed per-container by the caller
 *    (matches the interface contract: geometry/title inputs come from
 *    the existing layout, `layout.ts`).
 *  - `addNode`, `getNodes(*)`, `getNodesOrderedTop`, `getNodesOrdered
 *    WithoutTop`, `isNormalPosition`, `entityPositionsExceptNormal`,
 *    `manageEntryExitPoint` (computes `rectangleArea`/`xyTitle` via
 *    `FrontierCalculator` — a layout concern; this port receives
 *    `ClusterGeometry` already computed by `layout.ts`).
 *  - `moveDelta`, `setPosition`, `setTitlePosition`, `setNoteTopPosition`,
 *    `setNoteBottomPosition`, `getRectangleArea` — mutable layout-phase
 *    position setters; this port's geometry is an immutable constructor
 *    input (functional-core style), not a mutated field.
 *  - `printCluster1`/`printCluster2`/`printCluster3_forKermor`,
 *    `printTogether`/`printInternal`/`appendRankSame`/`getRankSame`/
 *    `isInCluster`/`togetherCounter`/`addTogetherWithParents` — dot-text
 *    generation, entirely a layout/`ClusterDotString` concern (already
 *    ported separately in `layout.ts`'s own dot-building code).
 *  - `getClusterId`, `getMinPoint`, `getMaxPoint` — dot node-id generation
 *    for the layout pass. (`CENTER_ID`/`getSpecialPointId` are ported as
 *    module-level exports below, lpl D1.)
 *  - `getMagneticBorder` — feeds `SvekLine`/edge-routing "force"
 *    avoidance around a cluster's decorated shape (extremity/`SvekEdge`
 *    machinery, a parallel task's write-set this batch), not drawing.
 *  - `getTitleAndAttributeWidth`/`getTitleAndAttributeHeight`/
 *    `getTitleDimension`, `isLabel`, `getColor`, `getTitleColor`,
 *    `getColorNoteTop`, `getColorNoteBottom`, `isClusterOf` — layout-
 *    sizing/dot-identifier accessors with no drawing role.
 *  - `drawU`'s KERMOR-pragma branch, which draws `getCucaNote` (placed on
 *    the layout half, `cluster-layout.ts`, ssd T7; drawn by
 *    `cluster-kermor-notes.ts#drawKermorNotes`, which the state renderer
 *    calls from `state/state-svek-lines.ts`) — not part of this class's
 *    own `drawU`.
 *  - `drawU`'s `skinParam.useSwimlanes(...)` branch is ported, opt-in through
 *    `ClusterGeometry.swimlaneTitleX` (laep T3b-2): only the legacy activity
 *    engine sets it (`skinParam.useSwimlanes` is ACTIVITY-only, never true
 *    for description/component/usecase diagrams).
 *  - `drawUState` and `drawU`'s `isState` branch (a state diagram's group
 *    with no `USymbol`) are `cluster-draw-state.ts`, opt-in through
 *    `ClusterSymbolInfo.state`, which `svek-result-cluster.ts` sets for
 *    such a group (#302).
 *  - `getStyle` (`Cluster.java:387-392`) and `getDefaultStyleDefinition`
 *    (`:288-298`) are ported as statics that take the group's parts
 *    (builder, diagram style name, `USymbol`, `GroupType`, stereotype)
 *    rather than the group, since this port's `Cluster` is not built
 *    from an `Entity` (#303). `drawU` still reads already-resolved style
 *    values (`ClusterStyleDefaults`), which each engine computes from
 *    `getStyle`'s answer, mirroring this codebase's Paint-for-HColor
 *    adaptation (see `SymbolContext.ts`'s D9 note).
 *  - `ClusterHeader` (svek/ClusterHeader.java) is `ClusterHeader.ts`, which
 *    builds the `title`/`stereo` `TextBlock`s from an `Entity`. This port's
 *    `Cluster` does not construct it: it accepts `ClusterHeaderInfo`
 *    (title/stereo `TextBlock`s + title alignment — exactly
 *    `ClusterHeader`'s three public outputs) as a plain constructor
 *    input, per the same "caller supplies the TextBlock" convention
 *    already established for the `USymbol*` family (see
 *    `symbols-component.test.ts`'s "Text measurement seam" note).
 */
import type { MagneticBorder } from '../klimt/geom/MagneticBorder.js';
import { MagneticBorderNone } from '../klimt/geom/MagneticBorderNone.js';
import { textBlockMagneticBorder } from '../klimt/shape/TextBlock.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import type { UStroke } from '../klimt/UStroke.js';
import type { Paint } from '../paint.js';
import { HColorSimple } from '../klimt/color/HColorSimple.js';
import type { HColorOrPaint } from '../klimt/color/ColorMapper.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import type { HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import type { USymbol } from '../decoration/symbol/USymbol.js';
import { PACKAGE } from '../decoration/symbol/USymbols.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import type { Style } from '../style/Style.js';
import type { StyleBuilder } from '../style/StyleBuilder.js';
import { GroupType } from '../abel/GroupType.js';
import type { SName } from '../style/SName.js';
import { usymbolSNames } from '../style/usymbol-snames.js';
import { StyleQueries } from '../style/StyleQueries.js';
import type { StyleQuery } from '../style/StyleQuery.js';
import { UComment } from '../klimt/shape/UComment.js';
import { ULine } from '../klimt/shape/ULine.js';
import { Fore } from '../klimt/Fore.js';
import { UTranslate } from '../klimt/UTranslate.js';
import { UGroup, UGroupType } from '../klimt/shape/UGroup.js';
import type { UGraphicWithGroups } from './DecorateEntityImage.js';
import type { PackageStyleName } from './PackageStyle.js';
import { ClusterDecoration, type ClusterGeometry } from './ClusterDecoration.js';
import { drawUState, type ClusterStateInfo } from './cluster-draw-state.js';

/**
 * Narrows `ug` to `UGraphicWithGroups` (`startGroup`/`closeGroup` —
 * extra surface on the concrete `UGraphicSvg`, deliberately outside the
 * Brief-1-scoped `UGraphic` interface; see `UGraphicWithGroups`'s own
 * doc comment in `DecorateEntityImage.ts`). Duplicated locally (that
 * module's own `requireGroups` is not exported) rather than widening
 * `DecorateEntityImage.ts`'s write-set — matches this codebase's
 * established one-local-helper-per-call-site convention (e.g.
 * `driver-dot-path-svg.ts`'s own local `isTransparentPaint`).
 */
function requireGroups(ug: UGraphic): UGraphicWithGroups {
  const candidate = ug as Partial<UGraphicWithGroups>;
  if (typeof candidate.startGroup !== 'function' || typeof candidate.closeGroup !== 'function') {
    throw new Error('Cluster: ug does not support startGroup/closeGroup (see UGraphicSvg)');
  }
  return ug as UGraphicWithGroups;
}

export type { ClusterGeometry } from './ClusterDecoration.js';

/** The prefix of a group's special point id. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:104 */
export const CENTER_ID = 'za';

/**
 * The DOT id of `group`'s special point, the node an edge names when its end is the group itself
 * (`Bibliotekon#getNodeUid` for a group with no `SvekNode`, `Bibliotekon.java:126-137`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:653-655
 */
export function getSpecialPointId(group: { getUid(): string }): string {
  return CENTER_ID + group.getUid();
}

/**
 * The subset of `Cluster.java`'s backing `Entity group` that the
 * DRAWING half reads. `hidden`/`name`/`uid`/`qualifiedName`/`location`
 * feed the `<!--cluster X-->` comment and `UGroup` decoration;
 * `isRoot`/`lineColorOverride`/`backColorOverride`/`specificLineStroke`
 * feed `resolveBorderColor`/`resolveBackColor`/`getStrokeInternal`
 * (Entity#getColors()' `ColorType.LINE`/`ColorType.BACK`/
 * `getSpecificLineStroke()`).
 */
/** The `Url` fields `UGraphicSvg#startUrl` reads (`url`, `tooltip`). */
export interface ClusterUrl {
  readonly url: string;
  readonly tooltip: string;
}

export interface ClusterGroupInfo {
  readonly hidden: boolean;
  readonly name: string;
  readonly uid: string;
  readonly qualifiedName: string;
  readonly location: { readonly position: number } | null;
  readonly isRoot: boolean;
  readonly lineColorOverride: HColorOrPaint | null;
  readonly backColorOverride: HColorOrPaint | null;
  readonly specificLineStroke: UStroke | null;
  /** `group.getUrl99()` (`Cluster.java:339`); `null`/absent draws no anchor. */
  readonly url?: ClusterUrl | null;
}

/**
 * Already-resolved style facts `Cluster#drawU` would otherwise pull off
 * a `Style` object via `getStyle()` (`Cluster.getStyle`; see module doc comment).
 */
export interface ClusterStyleDefaults<C extends HColorOrPaint = Paint> {
  readonly shadowing: number;
  readonly roundCorner: number;
  readonly strictUmlStyle: boolean;
  readonly diagonalCorner: number;
  readonly lineColorDefault: C;
  readonly backGroundColorDefault: C | null;
  readonly strokeDefault: UStroke;
}

/** `ClusterHeader`'s three public outputs (see module doc comment for
 * why `ClusterHeader` itself is not ported as a class). */
export interface ClusterHeaderInfo {
  readonly title: TextBlock;
  readonly stereo: TextBlock;
  readonly titleHorizontalAlignment: HorizontalAlignment;
}

/** The `USymbol`/`PackageStyle` resolution inputs `drawU` reads off
 * `group.getUSymbol()`, `group.getPackageStyle()`, `skinParam
 * .packageStyle()`, and `skinParam.getStereotypeAlignment()`. */
export interface ClusterSymbolInfo {
  readonly symbol: USymbol | null;
  /** `group.getGroupType() == GroupType.PACKAGE`: a symbol-less PACKAGE still has the package style's magnetic border
   *  (`Cluster.java:728-729`). Opt-in: a caller that does not set it keeps the symbol-only test. */
  readonly packageGroup?: true;
  readonly packageStyle: PackageStyleName | null;
  readonly defaultPackageStyle: PackageStyleName;
  readonly stereoAlignment: HorizontalAlignment;
  /** A state diagram's group with no `USymbol`: `drawUState` draws it, not the decoration (`Cluster.java:375-380`). */
  readonly state?: ClusterStateInfo;
}

/** The "nothing painted" sentinel this codebase's SVG driver already
 * treats as fully transparent (see `AbstractCommonUGraphic.ts`'s
 * `NONE_PAINT` doc comment, `driver-dot-path-svg.ts`'s
 * `isTransparentPaint`) — upstream: `HColors.transparent()`. */
const NONE_PAINT: Paint = 'none';

/** Same equivalence class `driver-dot-path-svg.ts`'s own local
 * `isTransparentPaint` uses (duplicated per that file's own convention
 * of one small local helper per call site rather than a shared one). */
function isTransparentPaint(p: HColorOrPaint): boolean {
  if (p instanceof HColorSimple) return p.isTransparent();
  return p === 'none' || p === '#00000000';
}

/** Upstream: the border-color branch inside `Cluster#drawU` (`if
 * (group.getColors().getColor(LINE) != null) borderColor = ...; else
 * borderColor = style.value(LineColor).asColor(...);`). */
export function resolveBorderColor<T extends HColorOrPaint>(lineColorOverride: T | null, lineColorDefault: T): T {
  return lineColorOverride ?? lineColorDefault;
}

/** Upstream: the `rounded`-computation lines inside `Cluster#drawU`
 * (`double rounded = style.value(RoundCorner).asDouble(); if
 * (skinParam.strictUmlStyle()) rounded = 0;`). */
export function resolveRoundCorner(roundCornerStyle: number, strictUmlStyle: boolean): number {
  return strictUmlStyle ? 0 : roundCornerStyle;
}

/** Upstream: `Cluster.getStrokeInternal(Entity, Style)` (static),
 * adapted to take the two already-resolved values (`Colors
 * #getSpecificLineStroke()`, `Style#getStroke()`) directly. */
export function getStrokeInternal(specificLineStroke: UStroke | null, styleStroke: UStroke): UStroke {
  if (specificLineStroke !== null) return specificLineStroke;
  return styleStroke;
}

/**
 * Upstream: `Cluster#getBackColor(Style)` (instance) followed
 * unconditionally by the static `Cluster.getBackColor(HColor, ...)`
 * overload — collapsed into one pure function. Both Java stages
 * ultimately resolve to the same observable outcome given no
 * `Style`/`StyleBuilder` port exists here: a root group never paints a
 * background; otherwise an explicit color override wins, else the
 * caller's resolved style default, else "nothing painted" (upstream:
 * `HColors.transparent()`).
 */
export function resolveBackColor<T extends HColorOrPaint>(
  isRoot: boolean,
  backColorOverride: T | null,
  backGroundColorDefault: T | null,
): T | Paint {
  if (isRoot) return NONE_PAINT;
  const backColor = backColorOverride ?? backGroundColorDefault;
  if (backColor === null || isTransparentPaint(backColor)) return NONE_PAINT;
  return backColor;
}

/** Upstream: the five `uGroup.put(...)` calls inside `Cluster#drawU`,
 * plus `new UGroup(group.getLocation())`. Ported verbatim, including the
 * `ID`/`DATA_ENTITY` puts this codebase's own SVG writer already ignores
 * (`xml-writer.ts`'s `applyGroupAttribute`, porting `PortableSvgDocument
 * .java`'s identical ID-ignored/DATA_UID-renamed-to-id behavior) — kept
 * for bug-for-bug parity with upstream's own (harmless) redundant puts. */
function buildClusterGroup(group: ClusterGroupInfo): UGroup {
  const uGroup = new UGroup(group.location);
  uGroup.put(UGroupType.CLASS, 'cluster');
  uGroup.put(UGroupType.ID, `cluster_${group.name}`);
  uGroup.put(UGroupType.DATA_ENTITY, group.name);
  uGroup.put(UGroupType.DATA_UID, group.uid);
  uGroup.put(UGroupType.DATA_QUALIFIED_NAME, group.qualifiedName);
  return uGroup;
}

/**
 * Cluster — see module doc comment for the full ported/unported cut
 * line. Constructed per-container by the caller with already-computed
 * geometry (from `layout.ts`) and already-resolved style/header inputs.
 */
export class Cluster {
  /**
   * The group style query: a state diagram's group, a symbol's, a package's, else the plain group.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:288-298
   */
  static getDefaultStyleDefinition(
    diagramStyleName: SName,
    symbol: USymbol | undefined,
    groupType: GroupType | undefined,
  ): StyleQuery {
    if (diagramStyleName === 'stateDiagram') return StyleQueries.STATEDIAG_STATE_GROUP;
    if (symbol !== undefined) return StyleQueries.GROUP.add(diagramStyleName).addSNames(...usymbolSNames(symbol));
    if (groupType === GroupType.PACKAGE) return StyleQueries.PACKAGE_GROUP.add(diagramStyleName);

    return StyleQueries.GROUP.add(diagramStyleName);
  }

  /**
   * The group's style: its symbol's (`USymbols.PACKAGE` when it has none) with its stereotype, on `builder`, the
   * diagram's `skinParam.getCurrentStyleBuilder()` upstream. Static with the group's parts as parameters: this port's
   * `Cluster` takes resolved values, not the group (module doc, #303).
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:387-392
   */
  static getStyle(
    builder: StyleBuilder,
    diagramStyleName: SName,
    groupSymbol: USymbol | undefined,
    groupType: GroupType | undefined,
    stereotype: Stereotype | undefined,
  ): Style | undefined {
    return builder.getMergedStyle(Cluster.getStyleQuery(diagramStyleName, groupSymbol, groupType, stereotype));
  }

  /** {@link getStyle}'s query. @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:388-391 */
  static getStyleQuery(
    diagramStyleName: SName,
    groupSymbol: USymbol | undefined,
    groupType: GroupType | undefined,
    stereotype: Stereotype | undefined,
  ): StyleQuery {
    const uSymbol = groupSymbol ?? PACKAGE;
    return Cluster.getDefaultStyleDefinition(diagramStyleName, uSymbol, groupType).withStereotype(stereotype);
  }

  constructor(
    private readonly group: ClusterGroupInfo,
    private readonly header: ClusterHeaderInfo,
    private readonly geometry: ClusterGeometry,
    private readonly style: ClusterStyleDefaults<HColorOrPaint>,
    private readonly symbolInfo: ClusterSymbolInfo,
  ) {}

  /** Upstream: `Cluster#drawU(UGraphic)` — the package/`USymbol`
   * decoration path only (see module doc comment for the swimlane/state/
   * KERMOR branches this omits, all diagram-type-gated away from
   * description/component/usecase diagrams). */
  /**
   * `Cluster#getMagneticBorder` (`Cluster.java:726-760`): the decoration's text block's, in the cluster's corner. The
   * `None` arm (`:728-729`) is a symbol-less group that is not a PACKAGE; a symbol-less PACKAGE takes its package
   * style's symbol (`ClusterDecoration#guess`).
   */
  getMagneticBorder(): MagneticBorder {
    if (this.symbolInfo.symbol === null && this.symbolInfo.packageGroup !== true) return new MagneticBorderNone();
    const packageStyle = this.symbolInfo.packageStyle ?? this.symbolInfo.defaultPackageStyle;
    const stroke = getStrokeInternal(this.group.specificLineStroke, this.style.strokeDefault);
    const decoration = new ClusterDecoration(
      packageStyle,
      this.symbolInfo.symbol,
      this.header.title,
      this.header.stereo,
      this.geometry,
      stroke,
    );
    const textBlock = decoration.getTextBlock(
      '#000000',
      '#000000',
      0,
      0,
      this.header.titleHorizontalAlignment,
      this.symbolInfo.stereoAlignment,
      0,
    );
    const orig = textBlockMagneticBorder(textBlock);
    const { dx, dy } = { dx: this.geometry.position.getDx(), dy: this.geometry.position.getDy() };
    return {
      getForceAt(position, stringBounder) {
        return orig.getForceAt({ x: position.x - dx, y: position.y - dy }, stringBounder);
      },
    };
  }

  drawU(ug: UGraphic): void {
    if (this.group.hidden) return;

    const fullName = this.group.name;
    if (!fullName.startsWith('##')) ug.draw(new UComment(`cluster ${fullName}`));

    const grouped = requireGroups(ug);
    grouped.startGroup(buildClusterGroup(this.group));
    // `Cluster.java:339-341,376-379`: the anchor opens right after `startGroup` and closes (finally) before
    // `closeGroup`. Optional calls: the ink-extent `LimitFinder` pass has no `startUrl` (`UGraphicNo`).
    const url = this.group.url ?? null;
    const linkable = grouped as UGraphic & Partial<{ startUrl(u: ClusterUrl): void; closeUrl(): void }>;
    if (url !== null) linkable.startUrl?.(url);
    try {
      // `if (skinParam.useSwimlanes(diagramType)) { drawSwinLinesState(ug, borderColor); return; }` (Cluster.java:347-350)
      if (this.geometry.swimlaneTitleX !== undefined) this.drawSwinLinesState(grouped, this.geometry.swimlaneTitleX);
      else if (this.symbolInfo.state !== undefined) this.drawState(grouped, this.symbolInfo.state);
      else this.drawDecoration(grouped);
    } catch (err) {
      // Upstream: `catch (Exception e) { e.printStackTrace(); }` — a
      // defensive catch so one broken cluster never aborts the whole
      // diagram's render. Logged, not silently swallowed (this
      // project's error-handling convention), which also matches
      // upstream's own observable behavior (diagnostic output, render
      // continues).
      console.error('Cluster.drawU: decoration failed', err);
    } finally {
      if (url !== null) linkable.closeUrl?.();
      grouped.closeGroup();
    }
  }

  /**
   * `Cluster#drawSwinLinesState`: the title at `xyTitle.x` on the top line, then the lane's two border lines, as tall
   * as the cluster, at its min and max x. `ug` carries no stroke here, so the lines take the default one.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:438-446
   */
  private drawSwinLinesState(ug: UGraphic, titleX: number): void {
    const borderColor = resolveBorderColor(this.group.lineColorOverride, this.style.lineColorDefault);
    this.header.title.drawU(ug.apply(UTranslate.dx(titleX)));
    const line = ULine.vline(this.geometry.height);
    const colored = ug.apply(new Fore(borderColor));
    const minX = this.geometry.position.getDx();
    colored.apply(UTranslate.dx(minX)).draw(line);
    colored.apply(UTranslate.dx(minX + this.geometry.width)).draw(line);
  }

  /** `drawFrameAndHeader`'s state arm: the group style's corner and shadow, then `drawUState`. @see Cluster.java:361-380 */
  private drawState(ug: UGraphic, state: ClusterStateInfo): void {
    const frame = {
      geometry: this.geometry,
      title: this.header.title,
      titleHorizontalAlignment: this.header.titleHorizontalAlignment,
      rounded: resolveRoundCorner(this.style.roundCorner, this.style.strictUmlStyle),
      shadowing: this.style.shadowing,
    };
    drawUState(ug, frame, state);
  }

  /** The body of `drawU`'s `try` block — split out to keep `drawU`
   * itself under this project's per-function complexity budget. */
  private drawDecoration(ug: UGraphic): void {
    const borderColor = resolveBorderColor(this.group.lineColorOverride, this.style.lineColorDefault);
    const rounded = resolveRoundCorner(this.style.roundCorner, this.style.strictUmlStyle);
    const packageStyle = this.symbolInfo.packageStyle ?? this.symbolInfo.defaultPackageStyle;
    const stroke = getStrokeInternal(this.group.specificLineStroke, this.style.strokeDefault);
    const backColor = resolveBackColor(
      this.group.isRoot,
      this.group.backColorOverride,
      this.style.backGroundColorDefault,
    );

    const decoration = new ClusterDecoration(
      packageStyle,
      this.symbolInfo.symbol,
      this.header.title,
      this.header.stereo,
      this.geometry,
      stroke,
    );

    decoration.drawU(
      ug,
      backColor,
      borderColor,
      this.style.shadowing,
      rounded,
      this.header.titleHorizontalAlignment,
      this.symbolInfo.stereoAlignment,
      this.style.diagonalCorner,
    );
  }
}
