/**
 * class-namespace-usymbol-shape.ts — cdd-T12 (diagnosis A2b E3): a NON-EMPTY
 * `package X <<Node>>` / `<<Database>>` / `<<cloud>>` / `<<Rectangle>>`
 * container draws its USymbol's own `asBig` chrome, not the default
 * folder-tab outline.
 *
 * Upstream: `svek/Cluster.java:367-374` builds `new ClusterDecoration(
 * packageStyle, group.getUSymbol(), clusterHeader.getTitle(),
 * clusterHeader.getStereo(), rectangleArea, stroke)` and calls
 * `decoration.drawU(...)`; `svek/ClusterDecoration.java:66-71` (`guess`)
 * keeps an explicit `USymbol` and only falls back to `style.toUSymbol()`
 * when there is none, then `:81-92` (`getTextBlock`) hands the resolved
 * symbol's `asBig(title, titleAlignment, stereo, width, height,
 * symbolContext, stereoAlignment)` back for drawing.
 *
 * REUSE, not re-port: every `USymbol#asBig` in that dispatch is already
 * ported under `src/core/decoration/symbol/` and already exercised by the
 * description engine's own cluster path (`description/renderer-cluster.ts`
 * -> `core/svek/Cluster.ts` -> `core/svek/ClusterDecoration.ts`). This
 * module assembles the SAME `ClusterDecoration` from a `NamespaceGeo` and
 * unwraps the klimt draw through `core/klimt/document-shell.ts
 * #renderDrawableToFragment` -- the identical bridge
 * `class/renderer-usymbol-entity.ts` (SI14 T4) already uses to draw a
 * class-diagram usecase/actor leaf through klimt from this engine's
 * plain-SVG-string renderer. Hand-porting a second `asBig` table as SVG
 * strings would fork geometry that is already jar-verified.
 *
 * NOT handled here (the caller falls through to
 * `class-namespace-shape.ts#renderNamespaceFolder`/`renderNamespaceRect`):
 * the folder family (`package`/`folder`), whose byte-exact plain-string
 * outline plus its `skinparam style strictuml` `<polygon>` branch and
 * `skinparam packageStyle rect` sibling are already ported there, and any
 * keyword that resolves to no `USymbol` at all.
 */
import { clusterGeoLooks, type GroupLooks } from './class-group-looks.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { Theme } from '../../core/theme.js';
import type { ScaledTheme } from './class-scale-geo.js';
import type { NamespaceGeo } from './class-geo-namespace-types.js';
import type { UGraphic } from '../../core/klimt/UGraphic.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import { buildTextBlock } from '../../core/svek/image/EntityImageDescriptionSupport.js';
import { splitDisplayLines } from '../../core/klimt/creole/DisplayNewlines.js';
import { resolveDescriptionUSymbol } from '../../core/svek/image/EntityImageDescription.js';
import { resolveActorStyle, mapComponentStyle } from '../../core/decoration/symbol/usymbol-resolve.js';
import type { USymbol as UpstreamUSymbol } from '../../core/decoration/symbol/USymbol.js';
import { ClusterDecoration } from '../../core/svek/ClusterDecoration.js';
import { renderDrawableToFragment, type DrawableFragment } from '../../core/klimt/document-shell.js';
import { withoutDef } from '../../core/klimt/document-shell-fragment.js';
import { classShadowFilterUrl } from './class-shadow.js';
import { withContentGradientIds } from '../../core/svg-defs.js';
import type { TextBlock } from '../../core/klimt/shape/TextBlock.js';
import { clusterHeaderStereoTextBlock } from './class-cluster-header.js';
import { LimitFinder } from '../../core/klimt/drawing/LimitFinder.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import type { LeafSymbolInk } from '../../core/svek/image/leaf-sizing-entity.js';

/** The `ClusterDecoration` {@link namespaceUSymbolInk} walks: the drawn one, whose paint and stroke do not reach
 *  `LimitFinder`. */
function inkDecoration(geo: NamespaceGeo, symbol: UpstreamUSymbol, looks: GroupLooks): ClusterDecoration {
  return buildDecoration(geo, symbol, looks, clusterHeaderStereoTextBlock(geo.clusterHeaderStereo).block);
}

/** The folder-family keywords `ClusterDecoration` would resolve to a
 *  `USymbolFolder` (`USymbols.ts`: `FOLDER`/`PACKAGE` are both
 *  `new USymbolFolder(...)`), i.e. exactly the shapes
 *  `class-namespace-shape.ts` already draws byte-exactly as plain strings.
 *  `USymbolFolder#asBig` is identical for both registry entries (`showTitle`
 *  only branches inside `asSmall`, `USymbolFolder.java:150-170`), so
 *  `<<Folder>>` needs no separate path either. */
function isFolderFamily(usymbol: string): boolean {
  return usymbol === 'package' || usymbol === 'folder';
}

/**
 * Draws one non-empty container's `USymbol#asBig` chrome, or `undefined`
 * when this namespace is not a USymbol container (no keyword, the folder
 * family, or a keyword that resolves to no `USymbol`) and the caller should
 * fall through to the folder/rect path.
 *
 * Byte-verified against `dativu-93-pona469`'s cached oracle: `package foo
 * <<Node>>` at box `(16,6,150,102)` emits exactly `<polygon points=
 * "16,16,26,6,166,6,166,98,156,108,16,108,16,16" fill="none" style=
 * "stroke:#181818;stroke-width:1;..."/>` + the three `<line>`s
 * `USymbolNode#drawNode` (`USymbolNode.java:71-92`) draws + `<text
 * x="77.288" y="29.889" ... font-weight="700">foo</text>` -- 5 children,
 * matching the jar's own cluster child count.
 *
 * `extraDefs` (gradient `<linearGradient>` blocks, when a package colour is
 * a two-colour gradient) is prepended to the body, matching
 * `core/usymbol-shapes.ts#filledPath`'s established convention for the same
 * situation (`svgRoot` dedupes them).
 */
function buildDecoration(
  geo: NamespaceGeo,
  symbol: UpstreamUSymbol,
  looks: GroupLooks,
  stereo: TextBlock,
): ClusterDecoration {
  // cdd-T26 residual round (`daxeno-00-kasu166`): `buildTextBlock`'s own
  // multi-line split (`EntityImageDescriptionTextBlock.ts`) is a real
  // newline-CHARACTER split (`text.split('\n')`) — `geo.label` carries the
  // `Display#getWithNewlines` `\n` ESCAPE (a literal backslash-n pair,
  // `ClusterHeader.java:115-142#getTitleBlock` receives an already-split
  // `Display` at PARSE time; this port has none for a namespace label, see
  // `class-namespace-title-runs.ts#namespaceTitleLines`'s own doc comment
  // for the identical gap on the folder/rect paths). Converting the escape
  // to a real newline BEFORE `buildTextBlock` sees it reuses that already
  // jar-verified multi-line/multi-font-size stacking machinery unchanged —
  // no new stacking math needed here, unlike the plain-string paths.
  //
  // cdd-B7FU-R3: each line is aligned in the merged block by the title style's `HorizontalAlignment`
  // (`ClusterHeader.java:125`), CENTER in `plantuml.skin:94-98` (jar daxeno-00-kasu166).
  // 927f7531ddf: `label.create9(..., style.wrapWidth())` (`ClusterHeader.java:129`) -- the title wraps at the title
  // style's `MaximumWidth`.
  const title = buildTextBlock(
    splitDisplayLines(geo.label).lines.join('\n'),
    looks.title.font,
    looks.title.alignment,
    undefined,
    looks.title.wrapWidth,
  );
  // cdd2-T19b: `clusterHeader.getStereo()` (`Cluster.java:367-368`) -- the
  // displayed stereotype + the group's own legend (`class-cluster-header
  // .ts`). A stereotype that NAMES a USymbol is consumed as the shape and
  // never stored for display (`CommandPackage.java:178-191`), so the gated
  // `package X <<Node>>` form reaches here with `empty(0, 0)`; the direct-
  // keyword form's stereotype is displayed
  // (`CommandPackageWithUSymbol.java:204-206`).
  return new ClusterDecoration(
    null,
    symbol,
    title,
    stereo,
    { position: new UTranslate(geo.x, geo.y), width: geo.width, height: geo.height },
    looks.stroke,
  );
}

/** `ClusterDecoration#drawU` with the group's looks. The stereotype block's place is `skinParam.getStereotypeAlignment()`
 *  (`Cluster.java:403-404`), CENTER by default. */
function drawDecoration(decoration: ClusterDecoration, ug: UGraphic, looks: GroupLooks): void {
  decoration.drawU(
    ug,
    looks.back,
    looks.border,
    looks.shadowing,
    looks.roundCorner,
    looks.title.alignment,
    HorizontalAlignment.CENTER,
    looks.diagonalCorner,
  );
}

/** The `USymbol` a group's own keyword resolves to (`ClusterDecoration
 *  #guess`, `svek/ClusterDecoration.java:66-71`), or `undefined` for no
 *  keyword, the folder family, or a keyword that resolves to none -- the
 *  one gate {@link renderNamespaceUSymbol} and {@link namespaceUSymbolInk}
 *  share. */
function resolveNamespaceUSymbol(geo: NamespaceGeo, theme: Theme): UpstreamUSymbol | undefined {
  return resolveKeywordUSymbol(geo.usymbol, theme);
}

/** {@link resolveNamespaceUSymbol} over the keyword alone (the ELK adapter has no `NamespaceGeo`). */
export function resolveKeywordUSymbol(keyword: string | undefined, theme: Theme): UpstreamUSymbol | undefined {
  if (keyword === undefined || isFolderFamily(keyword)) return undefined;
  const symbol = resolveDescriptionUSymbol(
    keyword,
    resolveActorStyle(theme.actorStyle),
    mapComponentStyle(theme.componentStyle),
  );
  return symbol ?? undefined;
}

/**
 * cdd3-T31 (E1-5): a USymbol container's `LimitFinder` ink, walked over the
 * SAME `ClusterDecoration` {@link renderNamespaceUSymbol} draws -- upstream
 * has one ink concept (`SvekResult#calculateDimension` walks what
 * `Cluster#drawU` draws), so the `<<cloud>>` frontier `UPath` counts with
 * every Bezier control point (`klimt/UPath.java:84-92`,
 * `LimitFinder.java:164-167`), a `node`/`database` its `UEmpty(10, 10)`
 * (`USymbolNode.java:90`, `USymbolDatabase.java:77`), and the title its
 * `UText` box (`LimitFinder.java:217-224`). Local to `(geo.x, geo.y)`;
 * `undefined` when the group draws no USymbol (the folder/rect paths).
 */
export function namespaceUSymbolInk(
  geo: NamespaceGeo,
  looks: GroupLooks,
  theme: Theme,
  measurer: StringMeasurer,
): LeafSymbolInk | undefined {
  const symbol = resolveNamespaceUSymbol(geo, theme);
  if (symbol === undefined) return undefined;
  const finder = LimitFinder.create(new MeasurerStringBounder(measurer), false);
  drawDecoration(inkDecoration(geo, symbol, looks), finder, looks);
  if (!Number.isFinite(finder.getMinX())) return undefined;
  return {
    minX: finder.getMinX() - geo.x,
    minY: finder.getMinY() - geo.y,
    maxX: finder.getMaxX() - geo.x,
    maxY: finder.getMaxY() - geo.y,
  };
}

/** A drawn USymbol group: its markup, and the canvas the draw needs (`SvgGraphics#ensureVisible`) at the document's
 *  scale. */
export interface DrawnNamespaceUSymbol {
  readonly svg: string;
  readonly canvas: { readonly width: number; readonly height: number };
}

export function renderNamespaceUSymbol(
  geo: NamespaceGeo,
  theme: ScaledTheme,
  measurer: StringMeasurer,
): DrawnNamespaceUSymbol | undefined {
  const drawn = namespaceUSymbolFragment(geo, theme, measurer);
  if (drawn === undefined) return undefined;
  // `SvgGraphics.java:393` numbers per document, and this one draws a frame alone: the def takes its content id, so equal
  // gradients of two frames are one, and `collectDocumentDefs` lifts it (`SvgGraphics.java:367-371`, the map hit).
  const { defs, body } = onDocumentShadow(drawn.fragment);
  const content = withContentGradientIds(defs, drawn.splice(body));
  const { width, height } = drawn.fragment;
  return { svg: content.defs + content.body, canvas: { width, height } };
}

/** The fragment with its shadow on the document's one filter (`renderer-document.ts#beginClassDocument` defines it). */
function onDocumentShadow({ body, extraDefs = '', shadowId }: DrawableFragment): { defs: string; body: string } {
  if (shadowId === undefined) return { defs: extraDefs, body };
  return { defs: withoutDef(extraDefs, shadowId), body: body.replaceAll(`url(#${shadowId})`, classShadowFilterUrl()) };
}

function namespaceUSymbolFragment(
  geo: NamespaceGeo,
  theme: ScaledTheme,
  measurer: StringMeasurer,
): { readonly fragment: DrawableFragment; readonly splice: (body: string) => string } | undefined {
  const symbol = resolveNamespaceUSymbol(geo, theme);
  if (symbol === undefined) return undefined;

  // ugs T1b (#149): `SvgGraphics#format` multiplies every emitted number by the document scale
  // (`SvgGraphics.java:467-474`), and upstream draws the cluster in layout units through that scaled `UGraphic`, so
  // every literal inside `USymbol#asBig` scales too (`USymbolRectangle.java:133`'s `2 + dimStereo`,
  // `USymbolDatabase.java:157-161`'s `2 + 20`). The geo reaching here is pre-scaled (`class-scale-geo.ts`): undo it and
  // let `scale: k` do the multiplying, as the leaf does (`renderer-usymbol-entity.ts#renderClassUSymbolEntity`).
  const k = theme.scaleK;
  const drawn = k === 1 ? geo : unscaleNamespaceForDrawing(geo, k);
  const looks = clusterGeoLooks(geo, theme);
  const header = clusterHeaderStereoTextBlock(geo.clusterHeaderStereo, k);
  const decoration = buildDecoration(drawn, symbol, looks, header.block);
  const fragment = renderDrawableToFragment(
    { drawU: (ug) => drawDecoration(decoration, ug, looks) },
    {
      // From nothing: a `<<Label>>` group draws its title alone, less than its box.
      width: 0,
      height: 0,
      measurer,
      uid: geo.id,
      ...(k === 1 ? {} : { scale: k }),
    },
  );
  return { fragment, splice: (body) => header.splice(body) };
}

/** The group's box in layout units: `class-scale-geo.ts#scaleNamespaceGeo` undone, for a draw that `SvgOption.scale`
 *  multiplies (`SvgGraphics.java:467-474`). Its looks are never scaled. */
function unscaleNamespaceForDrawing(geo: NamespaceGeo, k: number): NamespaceGeo {
  return { ...geo, x: geo.x / k, y: geo.y / k, width: geo.width / k, height: geo.height / k };
}
