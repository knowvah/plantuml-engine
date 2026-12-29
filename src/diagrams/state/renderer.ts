/**
 * State diagram SVG renderer.
 *
 * Pure function: StateGeometry + Theme → SVG string.
 * No DOM, no async.
 *
 * mission G4 S1: routes through the CucaDiagram-family document shell
 * (T8: `core/assemble-svg.ts`'s state finalize function, mechanism 1) with one outer
 * content `<g>` and per-entity/per-link `<g>` wrapping (`renderer-
 * group.ts`, mechanism 2), inline-`<polygon>` transition arrowheads
 * (core `SvekEdge` extremities, mechanism 3), and the real `SvekResult`-style
 * document margin (`layout.ts#applyStateDocumentMargin` /
 * `layout-ink-extent.ts`, mechanism 4) — see `plans/g4-state-svg/
 * ledger.md` S1 for the full jar-verified mechanism writeups. mission G4
 * S2 adds the simple-state box + pseudostate content fidelity (mechanism
 * 5, `renderer-box.ts`/`renderer-pseudostate.ts`); mission G4 S3 adds the
 * composite box's own real 3-4-layer shape (mechanism 6,
 * `renderer-composite-box.ts`), replacing the pre-S3 dashed-rect
 * approximation for autonom composites.
 */

import {
  applyColorMapperToFragment,
  colorMapperOf,
  mapDocumentBackground,
} from '../../core/klimt/color/fragment-color-mapper.js';
import type { StateGeometry, StateNodeGeo } from './layout.js';
import type { StateRegionGeo, StateUrl } from './state-geo-types.js';
import type { Theme } from '../../core/theme.js';
import type { Paint } from '../../core/paint.js';
import { fallbackClusterStyle } from './state-cluster-style.js';
import type { RenderFragment } from '../../core/dispatcher.js';
import type { SvgDimensionStyleFlag } from '../../core/klimt/document-shell.js';
import { isExportScaled } from '../../core/scale-command.js';
import { withDeferredFormat } from '../../core/svg-format.js';
import { line, linkWrap } from '../../core/svg.js';
import { diagramBorderOf } from '../../core/diagram-border.js';
import { resolveColorToSvgHex } from '../../core/klimt/color/HColorSet.js';

/** `net.sourceforge.plantuml.core.DiagramType#STATE` -- verified against
 *  every cached jar state-diagram fixture's `data-diagram-type` root
 *  attribute (e.g. `test-results/dot-cache/state/jocela-05-niba392/in.svg`).
 *  T8: was `state/renderer-shell.ts`'s own copy of this constant. */
const DIAGRAM_TYPE_STATE = 'STATE';

import { buildStateUidPlan } from './renderer-uid.js';
import type { StateUidPlan } from './renderer-uid.js';
import { wrapEntity } from './renderer-group.js';
import { renderComposite } from './renderer-composite-box.js';
import { renderStateNote } from './renderer-note.js';
import { buildStateShadowFilterDef } from './state-shadow.js';
import { noteStyleFactsOf } from '../../core/note-style-facts.js';
import type { ClusterLayout } from '../../core/svek/cluster-layout.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import {
  drawFlatLines,
  drawPassCluster,
  drawLeafImage,
  drawPassNode,
  isCoreLeafImage,
  type FlatSvekLines,
  type FragmentPaint,
} from './state-svek-lines.js';
import type { SvekNode } from '../../core/svek/SvekNode.js';

// ---------------------------------------------------------------------------
// Node shape renderers
// ---------------------------------------------------------------------------

/**
 * The shape of a node state still draws: a note (#304), or a composite's own box (`InnerStateAutonom`,
 * `ConcurrentStates`), children not recursed (`renderer-composite-box.ts#renderComposite`). Every leaf's image is
 * core's (`renderPassNode`, #303).
 */
function renderShape(node: StateNodeGeo, theme: Theme): string {
  return node.kind === 'note' ? renderStateNote(node, theme) : renderComposite(node, theme);
}

/** Renders one node (recursing into composite children) with its jar
 *  `<g>` wrap applied — the mechanism-2 replacement for the pre-S1
 *  `renderNode`'s flat, unwrapped recursion. mission G4 S5 (transition-
 *  nesting mechanism): this node's OWN pass edges (`node.transitions`)
 *  render as siblings of `childrenMarkup`, INSIDE this node's own wrap --
 *  matching jar's real document nesting (a pass's own edges are direct
 *  children of that pass's own image, `renderer-group.ts`'s doc comment,
 *  `bajelo-54-dixe684` jar-verified). */
/** `ConcurrentStates.java#Separator.drawSeparator`'s dashed rule between two
 *  stacked regions -- `THICKNESS_BORDER=1.5`, `DASH=8`/gap `10` (a FIXED
 *  jar constant, independent of theme border color/width elsewhere).
 *  jar-verified `nelupe-49-xova546`: `stroke:#181818;stroke-width:1.5;
 *  stroke-dasharray:8,10;`. */
function renderSeparator(sep: { x1: number; y1: number; x2: number; y2: number }, stroke: Paint): string {
  return line(sep.x1, sep.y1, sep.x2, sep.y2, {
    // ssq T10: `ConcurrentStates.java:111-120` reads LineColor of `root, element, stateDiagram, state`
    // (`StateClusterStyle.separator`).
    stroke,
    strokeWidth: 1.5,
    strokeDasharray: '8,10',
  });
}

/** mission G4 S6, mechanism 13: a CONCURRENT-region-owning composite
 *  interleaves each stacked region's own states and lines with a dashed
 *  `renderSeparator` line BETWEEN each pair -- jar's real document
 *  structure never wraps a region in its own `<g>`
 *  (`ConcurrentStates.java#drawU` draws each `inner`'s content directly,
 *  then the separator, in one flat sequence inside the OWNING composite's
 *  own image). Every other node (`node.concurrentRegions === undefined`)
 *  keeps the pre-S6 "all children, then this node's own lines" layout
 *  unchanged. */
interface StateRenderCtx {
  readonly theme: Theme;
  readonly uidPlan: StateUidPlan;
  /** stdd T6c: `StateGeometry.measurer`, with the shadow the core-drawn fragments report; absent without a measurer. */
  readonly paint?: FragmentPaint;
  /** stdd T3d: the enclosing entity's open link (`SvgGraphics#startGroup` re-opens the active link inside
   *  every nested group, `addTopOpenedLinkIfNeeded`), so a child's shape and lines sit in its own `<a>`. */
  readonly activeUrl?: StateUrl;
}

/** A `'cluster'`-classified composite: a nested `Cluster`, its members in this pass. */
function isSvekCluster(node: StateNodeGeo): boolean {
  return node.clusterHeaderHeight !== undefined;
}

/** A pass's nodes by state id: its own, and each cluster's members, which sit in the same `Bibliotekon` while the
 *  geometry nests them under the cluster (stdd T1c, D2). */
function passNodesById(
  nodes: readonly StateNodeGeo[],
  out = new Map<string, StateNodeGeo>(),
): Map<string, StateNodeGeo> {
  for (const n of nodes) {
    out.set(n.id, n);
    if (isSvekCluster(n)) passNodesById(n.children, out);
  }
  return out;
}

/** One pass's clusters and nodes in `SvekResult#drawU` order, each with the state geometry that draws it. */
interface PassDrawOrder {
  readonly clusters: readonly { readonly geo: StateNodeGeo; readonly cluster: ClusterLayout }[];
  readonly nodes: readonly { readonly geo: StateNodeGeo; readonly node: SvekNode }[];
}

/** The pass's `Bibliotekon#allCluster` and `#allNodes` (`svek/Bibliotekon.java:52-120,166-184`) as state's nodes. */
function drawOrderOf(nodes: readonly StateNodeGeo[], lines: FlatSvekLines): PassDrawOrder {
  const byId = passNodesById(nodes);
  const geoOf = (uid: string): StateNodeGeo => {
    const node = byId.get(lines.names.get(uid) ?? '');
    if (node === undefined) throw new IllegalStateException(`the pass entity ${uid} has no state geometry`);
    return node;
  };
  return {
    clusters: lines.bibliotekon.allCluster().map((cluster) => ({ geo: geoOf(cluster.getGroup().getUid()), cluster })),
    nodes: lines.bibliotekon.allNodes().map((node) => ({ geo: geoOf(node.getUid()), node })),
  };
}

/** A group still a group and not packed: the clusters `SvekResult#drawU` draws (`SvekResult.java:71-73`). */
function isDrawnCluster(cluster: ClusterLayout): boolean {
  const group = cluster.getGroup();
  return !group.isPacked() && group.isGroup();
}

/**
 * One svek result (stdd T1c, D2): `SvekResult#drawU` (`svek/SvekResult.java:70-100`) draws every cluster of the pass,
 * then every node, then every line, each list in its core pass's `Bibliotekon` order. A cluster's own `<g>` wraps only
 * its shape; its members and lines are flat siblings in this same result. The root pass and each
 * `InnerStateAutonom`/`ConcurrentStates` inner are each one result, and each gets its own `ids` set for `SvekEdge#uniq`
 * (`SvekResult.java:93`). Only an empty diagram has no pass.
 */
function renderSvekResult(nodes: readonly StateNodeGeo[], ctx: StateRenderCtx, svekLines?: FlatSvekLines): string {
  if (svekLines === undefined) {
    if (nodes.length > 0) throw new IllegalStateException('a state pass drawn without its core pass');
    return '';
  }
  // Code review: renderState omits every line and kermor note when StateGeometry.measurer is undefined; layoutState
  // always sets it. Revisit if a caller other than layoutState builds a StateGeometry.
  const order = drawOrderOf(nodes, svekLines);
  // stdd T5a: a hidden node draws through `UHidden` (`SvekResult.java:85`): nothing, uid kept.
  const clusters = order.clusters
    .filter(({ geo, cluster }) => geo.hidden !== true && isDrawnCluster(cluster))
    // `Cluster#drawU`, by core: the kermor notes, the comment, then the group (`Cluster.java:312-351`).
    .map(({ cluster }) =>
      ctx.paint === undefined ? '' : drawPassCluster(svekLines, cluster, ctx.paint, ctx.activeUrl),
    )
    .join('');
  const nodeMarkup = order.nodes.map(({ geo, node }) => renderPassNode(geo, node, svekLines, ctx)).join('');
  // ssd T10: the pass's lines, drawn by core `SvekEdge` (`SvekResult.java:91-100`).
  const lines = ctx.paint === undefined ? '' : drawFlatLines(svekLines, ctx.paint, ctx.activeUrl);
  return clusters + nodeMarkup + lines;
}

/** `InnerStateAutonom#drawU` (`svek/InnerStateAutonom.java:130-161`): the rounded
 *  box and its name, then the inner result; `ConcurrentStates#drawU`
 *  (`ConcurrentStates.java:122-133`) draws each inner result, then the separator
 *  between two regions, in one flat sequence. A leaf has neither. */
/** stdd T3d: `ug.startUrl(url)` right after the group opens, around the entity's own shape
 *  (`EntityImageState.java:118-120`, `InnerStateAutonom.java:141-142`, `Cluster.java:338-342`); a nested
 *  group closes the link first (`SvgGraphics#startGroup`, `closeTopActiveLinkIfNeeded`), so the children
 *  follow the `<a>` as siblings. */
function renderShapeLinked(node: StateNodeGeo, theme: Theme, activeUrl: StateUrl | undefined): string {
  return linked(renderShape(node, theme), node.url ?? activeUrl);
}

/** `markup` under the open url, if there is one. */
function linked(markup: string, url: StateUrl | undefined): string {
  return url === undefined ? markup : linkWrap(markup, url);
}

function separatorOf(node: StateNodeGeo, theme: Theme): Paint {
  return (node.clusterStyle ?? fallbackClusterStyle(node, theme)).separator;
}

/** A region with nothing in it: its `EntityImageState`, where the stack puts it (`ConcurrentStates.java:122-133`). */
function renderChildlessRegion(geo: StateNodeGeo, ctx: StateRenderCtx): string {
  if (geo.leafImage === undefined || ctx.paint === undefined || geo.hidden === true) return '';
  return drawLeafImage(geo.leafImage, geo, ctx.paint, ctx.activeUrl);
}

/** A region: its svek result, or the plain box of one with nothing in it (`GroupMakerState.java:113-117`). */
function renderRegion(region: StateRegionGeo, ctx: StateRenderCtx): string {
  if (region.svekLines === undefined) return region.children.map((c) => renderChildlessRegion(c, ctx)).join('');
  return renderSvekResult(region.children, ctx, region.svekLines);
}

/** The node's inner result: stacked regions with their separators (`ConcurrentStates.java:122-133`), or
 *  one child pass (`InnerStateAutonom.java:149`). */
function renderInnerContent(node: StateNodeGeo, ctx: StateRenderCtx): string {
  if (node.concurrentRegions === undefined) return renderSvekResult(node.children, ctx, node.svekLines);
  const separators = node.separators ?? [];
  const blocks = node.concurrentRegions.map((region, i) => {
    const regionMarkup = renderRegion(region, ctx);
    // Drawn while the owner's url is still open (`InnerStateAutonom.java:148-157`).
    const sepMarkup =
      i < separators.length ? linked(renderSeparator(separators[i]!, separatorOf(node, ctx.theme)), ctx.activeUrl) : '';
    return regionMarkup + sepMarkup;
  });
  return blocks.join('');
}

/** One node of a pass (`SvekResult.java:81-86`): its core image, or state's own drawing of a note or a composite. */
function renderPassNode(geo: StateNodeGeo, node: SvekNode, lines: FlatSvekLines, ctx: StateRenderCtx): string {
  if (!isCoreLeafImage(node.getImage())) return renderNodeWrapped(geo, ctx);
  // A geometry without a measurer draws nothing, as for its lines. A hidden node draws through `UHidden`
  // (`SvekResult.java:84`), which `drawPassNode` applies.
  if (ctx.paint === undefined) return '';
  // The image opens its own link (`EntityImageState.java:117-118`); the enclosing entity's stays open around it.
  return drawPassNode(lines, node, ctx.paint, ctx.activeUrl);
}

function renderNodeWrapped(node: StateNodeGeo, outer: StateRenderCtx): string {
  if (node.hidden === true) return '';
  // stdd T6a: a region leaf's image is the raw `SvekResult` (`GroupMakerState.java:116-117`); its `drawU`
  // paints clusters, nodes and lines with no group and no box of its own (`SvekResult.java:69-95`).
  if (node.regionLeaf === true) return renderSvekResult(node.children, outer, node.svekLines);
  const ownShape = renderShapeLinked(node, outer.theme, outer.activeUrl);
  // The inner result (`InnerStateAutonom.java:149`, `ConcurrentStates.java:122-133`) draws while this
  // entity's url is open (`InnerStateAutonom.java:141-157`); a cluster closes it first (`Cluster.java:380`).
  const url = node.url ?? outer.activeUrl;
  const ctx: StateRenderCtx = url === undefined ? outer : { ...outer, activeUrl: url };
  const inner = ownShape + renderInnerContent(node, ctx);
  // A note and an autonom composite each open `<g class="entity">` (`renderer-group.ts`).
  return wrapEntity(node.id, ctx.uidPlan.nodeUid.get(node.id) ?? '', inner);
}

/** A `note` node anywhere in the tree: notes sit in their owner's `children` as in the top-level array. */
function hasNote(nodes: readonly StateNodeGeo[]): boolean {
  return nodes.some((n) => n.kind === 'note' || hasNote(n.children));
}

/** Whether some node's shape casts a shadow. */
function hasShadow(nodes: readonly StateNodeGeo[]): boolean {
  return nodes.some((n) => (n.shadowing ?? 0) > 0 || hasShadow(n.children));
}

/**
 * Render a state diagram geometry into an SVG string.
 */
export function renderState(geo: StateGeometry, skinTheme: Theme): RenderFragment & SvgDimensionStyleFlag {
  // unwind2-S11: the layout's `sprite` map (`layoutState`).
  const theme = geo.sprites === undefined ? skinTheme : { ...skinTheme, sprites: geo.sprites };
  const uidPlan = buildStateUidPlan(geo);
  const paint =
    geo.measurer === undefined
      ? undefined
      : { measurer: geo.measurer, shadow: { used: false }, canvas: { width: 0, height: 0 } };

  // stdd T4a: a scaled document is formatted ONCE by the export's scale pass, as `SvgGraphics#format` multiplies
  // then rounds (`SvgGraphics.java:468-475`, `TextBlockExporter.java:165-177`); see `withDeferredFormat`.
  const deferred = isExportScaled(geo.scale, theme.dpi);
  const body = withDeferredFormat(deferred, () =>
    renderSvekResult(geo.states, { theme, uidPlan, ...(paint === undefined ? {} : { paint }) }, geo.flatLines),
  );

  // mission G4 S1 mechanism 1: background is communicated via the shell's
  // own root `style="...background:...;"` attribute (T8: `core/assemble-
  // svg.ts` / `core/klimt/document-shell.ts#assembleDocumentShell`) -- jar draws
  // NO explicit full-canvas `<rect>` for it (verified: every sampled state
  // fixture's `<defs/>` is immediately followed by the content `<g>`, no
  // background rect). The pre-S1 renderer's own manual background `<rect>`
  // is removed accordingly.
  //
  // One filter per document, defined on the first shape that casts a shadow (`SvgGraphics.java`, `manageShadow`). Each
  // shape's shadow is its own style's; a note's is `note-style-facts.ts`'s.
  const noteShadowed = (noteStyleFactsOf(theme)?.shadowing ?? 0) > 0 && hasNote(geo.states);
  const shadowed = noteShadowed || hasShadow(geo.states) || paint?.shadow.used === true;
  // What a core-drawn shape made visible past the block (`SvgGraphics#ensureVisible`): a shadowed choice's polygon,
  // which `LimitFinder` gives no shadow (`SvgGraphics.java:135-142,710-712`).
  const canvas = paint?.canvas ?? { width: 0, height: 0 };
  const extraDefs = shadowed ? buildStateShadowFilterDef() : undefined;
  // smc-T3b: `TitledDiagram#muteColorMapper` maps EVERY drawn colour (`TitledDiagram.java:292-313`),
  // the root background too (`SvgGraphics.java:181-182`); one choke point, as class and activity.
  const colorMapper = colorMapperOf(theme);
  return {
    body: applyColorMapperToFragment(body, colorMapper),
    width: Math.max(geo.totalWidth, canvas.width),
    height: Math.max(geo.totalHeight, canvas.height),
    background: mapDocumentBackground(resolveColorToSvgHex(theme.colors.background), colorMapper),
    // dbp-T2b (D1): a `<style>`/`skinparam` document gradient, for the finalizer to paint as
    // `SvgGraphics`' constructor does (`SvgGraphics.java:178-183`); omitted when unset.
    ...(theme.colors.backgroundGradient === undefined ? {} : { backgroundGradient: theme.colors.backgroundGradient }),
    diagramType: DIAGRAM_TYPE_STATE,
    // stdd T4a: the exporter's inputs (`TextBlockExporter.java:205-209`), resolved by `exportTo`.
    ...(geo.scale === undefined ? {} : { scaleSpec: geo.scale }),
    ...(theme.dpi === undefined ? {} : { dpi: theme.dpi }),
    ...(deferred ? { numbersDeferred: true as const } : {}),
    ...(geo.preChromeWidth !== undefined && geo.preChromeHeight !== undefined
      ? { preChromeWidth: geo.preChromeWidth, preChromeHeight: geo.preChromeHeight }
      : {}),
    ...(geo.frameInk !== undefined ? { frameInk: geo.frameInk } : {}),
    // dss T3f: the margin the layout folded (`layout.ts#applyStateDocumentMargin`), for
    // chrome to re-apply (`document-margin.ts#documentMarginOf`).
    ...(geo.documentMargin !== undefined ? { documentMargin: geo.documentMargin } : {}),
    // `TextBlockExporter#maybeDrawBorder` (`core/TextBlockExporter.java:326-343`), drawn by the finalizer.
    ...diagramBorderOf(theme),
    ...(extraDefs !== undefined ? { extraDefs } : {}),
    // lad-T1c: `TextBlockExporter.java:306-307` -- `skinparam lengthAdjust` is the document's
    // `SvgOption`, read by `SvgGraphics.java:155-158,699-705`. Unset stays unset (D4).
    ...(theme.lengthAdjust !== undefined ? { lengthAdjust: theme.lengthAdjust } : {}),
    // sds T2: `TextBlockExporter.java:418-421` -- `skinParam.svgDimensionStyle()` on the `SvgOption`; `false` drops
    // the root `style`/`width`/`height` (`SvgGraphics.java:795-799`). The shell's spread carries it (D1).
    ...(theme.svgDimensionStyle === false ? { svgDimensionStyle: false as const } : {}),
  };
}
