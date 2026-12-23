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
import { isSdlReceive } from './sdl-receive.js';
import type { StateGeometry, StateNodeGeo } from './layout.js';
import type { StateRegionGeo, StateUrl } from './state-geo-types.js';
import type { Theme } from '../../core/theme.js';
import type { Paint } from '../../core/paint.js';
import { fallbackClusterStyle } from './state-cluster-style.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { RenderFragment } from '../../core/dispatcher.js';
import type { SvgDimensionStyleFlag } from '../../core/klimt/document-shell.js';
import { isExportScaled } from '../../core/scale-command.js';
import { escapeComment, withDeferredFormat } from '../../core/svg-format.js';
import { line, linkWrap } from '../../core/svg.js';
import { resolveColorToSvgHex } from '../../core/klimt/color/HColorSet.js';

/** `net.sourceforge.plantuml.core.DiagramType#STATE` -- verified against
 *  every cached jar state-diagram fixture's `data-diagram-type` root
 *  attribute (e.g. `test-results/dot-cache/state/jocela-05-niba392/in.svg`).
 *  T8: was `state/renderer-shell.ts`'s own copy of this constant. */
const DIAGRAM_TYPE_STATE = 'STATE';

import { buildStateUidPlan } from './renderer-uid.js';
import type { StateUidPlan } from './renderer-uid.js';
import { wrapEntity, wrapCluster, wrapStartEntity, wrapEndEntity } from './renderer-group.js';
import {
  renderInitial,
  renderFinal,
  renderForkJoin,
  renderChoiceJunction,
  renderHistory,
} from './renderer-pseudostate.js';
import { renderNormal, renderSdlReceive } from './renderer-box.js';
import { renderJsonLeaf } from './renderer-json.js';
import { renderTransitionLabel } from './state-transition-label-node.js';
import { renderBorderPoint } from './renderer-border-point.js';
import {} from './state-render-colors.js';
import { renderComposite } from './renderer-composite-box.js';
import { renderStateNote } from './renderer-note.js';
import { buildStateShadowFilterDef } from './state-shadow.js';
import { noteStyleFactsOf } from '../../core/note-style-facts.js';
import type { ClusterLayout } from '../../core/svek/cluster-layout.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import { renderMap } from './renderer-map.js';
import { drawClusterKermorNotes, drawFlatLines, type FlatSvekLines, type FragmentPaint } from './state-svek-lines.js';

// ---------------------------------------------------------------------------
// Node shape renderers
// ---------------------------------------------------------------------------

/**
 * `kind:'json'` leaf (mission A4 Phase L iter 20) — a plain labeled box,
 * the closest visual analog available today (`renderer-box.ts#renderNormal`
 * -- reused verbatim; a `kind:'json'` node's `headerLines` is never
 * populated at layout time, so it always takes that function's own
 * unmeasured-fallback path, UNCHANGED behavior pre/post mission G4 S2).
 * Faithful `shape=plaintext` TABLE content (member rows, matching class
 * engine's own json rendering) is deferred to future visual-fidelity work
 * — this renderer has no row-drawing infrastructure at all yet. Mirrors
 * the syncBar case's own documented no-dedicated-renderer-yet gap below.
 */
function renderJson(node: StateNodeGeo, theme: Theme): string {
  // stdd T5a: `EntityImageJson#drawU` (`renderer-json.ts`) once the layout measured the grid.
  if (node.jsonLayout !== undefined) return renderJsonLeaf(node, theme, node.jsonLayout);
  return renderNormal(node, theme);
}

/** One node's own shape markup — children NOT recursed (see {@link
 *  renderComposite}'s doc comment, renderer-composite-box.ts). */
function renderShape(node: StateNodeGeo, theme: Theme, measurer?: StringMeasurer): string {
  if (node.children.length > 0) {
    return renderComposite(node, theme, measurer);
  }
  // G9/T7: a border point is a DIFFERENT image class upstream
  // (`EntityImageStateBorder`, chosen in `GeneralImageBuilder
  // #createEntityImageBlock`), not a state box — its `<<stereotype>>` never
  // changes `StateKind`, so the switch below cannot see it. See
  // `StateNodeGeo.borderPointLabelAbove`, which is set only for these nodes.
  if (node.borderPointLabelAbove !== undefined) return renderBorderPoint(node, theme);

  switch (node.kind) {
    case 'initial':
    case 'junction':
      return renderInitial(node, theme);
    case 'final':
      return renderFinal(node, theme);
    case 'fork':
    case 'join':
    // syncBar (T2 addition, `=name=` transition endpoints -- see
    // ast.ts's StateKind) has no dedicated renderer yet: reuses the
    // fork/join bar shape, the closest visual analog -- upstream itself
    // renders synchronization bars and fork/join with the same bar shape.
    case 'syncBar':
      return renderForkJoin(node, theme);
    case 'choice':
      return renderChoiceJunction(node, theme);
    case 'history':
    case 'deepHistory':
      return renderHistory(node, theme);
    case 'normal':
      // mission G4 S14: `<<sdlreceive>>` (EntityImageState2) is a
      // DIFFERENT shape from the regular EntityImageState box -- see
      // `renderSdlReceive`'s own doc comment (renderer-box.ts).
      return isSdlReceive(node) ? renderSdlReceive(node, theme) : renderNormal(node, theme);
    case 'json':
      return renderJson(node, theme);
    case 'transitionLabel':
      return renderTransitionLabel(node, theme);
    case 'map': // {@link renderShapeLinked} draws it: its image opens the link and the group itself.
      return '';
    case 'note':
      return renderStateNote(node, theme);
    // #lizard forgives -- faithful one-branch-per-StateKind dispatch; each
    // case is a single delegating return, not real decision complexity.
  }
}

/**
 * mission G4 S1 mechanism 2: the `<g class="entity"|"start_entity"|
 * "end_entity">` wrap dispatch, jar-verified against `moleco-69-sida106`
 * (start_entity/entity), `cekolo-21-gini183` (every pseudostate stereotype
 * in one fixture -- choice wraps `entity`; fork/join bars and history/
 * deepHistory pseudostates draw UNWRAPPED, no `<g>` at all).
 *
 * Composite states (`children.length > 0`) always wrap `entity` here -- see
 * `renderer-group.ts`'s own "NOT MODELED" doc-comment note for the
 * jar-verified `entity`-vs-`cluster` (autonom vs non-autonom) split this
 * simplification does not yet capture.
 *
 * mission G4 S5: `node.emptyDescription === true` (the
 * `EntityImageStateEmptyDescription` shape, `renderer-box.ts
 * #renderEmptyDescription`'s own doc comment) draws UNWRAPPED too --
 * jar-verified `gopumi-11-pise779`'s own `S1` (bare `<rect>`+`<text>`
 * siblings, no `<g>` at all, matching fork/join/history/deepHistory's
 * existing unwrapped precedent above).
 */
function wrapClassFor(node: StateNodeGeo): 'entity' | 'start_entity' | 'end_entity' | undefined {
  if (node.children.length > 0) return 'entity';
  if (node.emptyDescription === true) return undefined;
  // stdd T1b: `EntityImageStateBorder#drawU` (`EntityImageStateBorder.java:79-104`)
  // opens no group, unlike `EntityImageState.java:117`.
  if (node.borderPointLabelAbove !== undefined) return undefined;
  // mission G4 S14: `<<sdlreceive>>` (EntityImageState2) draws UNWRAPPED --
  // see `renderSdlReceive`'s own doc comment (renderer-box.ts).
  if (node.kind === 'normal' && isSdlReceive(node)) return undefined;
  switch (node.kind) {
    case 'initial':
    case 'junction':
      return 'start_entity';
    case 'final':
      return 'end_entity';
    case 'fork':
    case 'join':
    case 'syncBar':
    case 'history':
    case 'deepHistory':
    // snl T4: `EntityImageTransitionLabel#drawU` opens no group (`EntityImageTransitionLabel.java:117-133`).
    case 'transitionLabel':
    // clst T10: `EntityImageMap#drawU` opens its own group (`EntityImageMap.java:191-197`).
    case 'map':
      return undefined;
    case 'choice':
    case 'normal':
    case 'json':
    case 'note':
      return 'entity';
    // #lizard forgives -- faithful one-branch-per-StateKind dispatch.
  }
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
  readonly nodes: readonly StateNodeGeo[];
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
    nodes: lines.bibliotekon.allNodes().map((n) => geoOf(n.getUid())),
  };
}

/** `Cluster#drawU`'s comment before the cluster group, unless the group's name starts with `##` (`Cluster.java:313-315`
 *  at the pin). */
function clusterComment(fullName: string): string {
  // Code review: escapeComment does not strip U+0000, so a NUL in a cluster name yields an ill-formed XML comment
  // (jar-identical). Revisit if SVG output is ever consumed by a strict XML parser or a finalizer that strips illegal
  // XML chars is added.
  return fullName.startsWith('##') ? '' : '<!--cluster ' + escapeComment(fullName) + '-->';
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
  const { theme, uidPlan } = ctx;
  // Code review: renderState omits every line and kermor note when StateGeometry.measurer is undefined; layoutState
  // always sets it. Revisit if a caller other than layoutState builds a StateGeometry.
  const order = drawOrderOf(nodes, svekLines);
  // stdd T5a: a hidden node draws through `UHidden` (`SvekResult.java:85`): nothing, uid kept.
  const clusters = order.clusters
    .filter(({ geo }) => geo.hidden !== true)
    .map(
      ({ geo: c, cluster }) =>
        // `Cluster#drawU`: the kermor notes, the comment, then the group (`Cluster.java:300-315` at the pin).
        (ctx.paint === undefined ? '' : drawClusterKermorNotes(svekLines, cluster, ctx.paint)) +
        clusterComment(cluster.getGroup().getName()) +
        wrapCluster(c.id, uidPlan.nodeUid.get(c.id) ?? '', renderShapeLinked(c, theme, ctx.activeUrl, ctx.paint)),
    )
    .join('');
  const nodeMarkup = order.nodes.map((n) => renderNodeWrapped(n, ctx)).join('');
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
function renderShapeLinked(
  node: StateNodeGeo,
  theme: Theme,
  activeUrl: StateUrl | undefined,
  paint?: FragmentPaint,
): string {
  const url = node.url ?? activeUrl;
  if (node.kind === 'map') return renderMap(node, url, paint);
  return linked(renderShape(node, theme, paint?.measurer), url);
}

/** `markup` under the open url, if there is one. */
function linked(markup: string, url: StateUrl | undefined): string {
  return url === undefined ? markup : linkWrap(markup, url);
}

function separatorOf(node: StateNodeGeo, theme: Theme): Paint {
  return (node.clusterStyle ?? fallbackClusterStyle(node, theme)).separator;
}

/** A region: its svek result, or the plain box of one with nothing in it (`GroupMakerState.java:113-117`). */
function renderRegion(region: StateRegionGeo, ctx: StateRenderCtx): string {
  if (region.svekLines === undefined) return region.children.map((c) => renderNodeWrapped(c, ctx)).join('');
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

function renderNodeWrapped(node: StateNodeGeo, outer: StateRenderCtx): string {
  if (node.hidden === true) return '';
  // stdd T6a: a region leaf's image is the raw `SvekResult` (`GroupMakerState.java:116-117`); its `drawU`
  // paints clusters, nodes and lines with no group and no box of its own (`SvekResult.java:69-95`).
  if (node.regionLeaf === true) return renderSvekResult(node.children, outer, node.svekLines);
  const ownShape = renderShapeLinked(node, outer.theme, outer.activeUrl, outer.paint);
  // The inner result (`InnerStateAutonom.java:149`, `ConcurrentStates.java:122-133`) draws while this
  // entity's url is open (`InnerStateAutonom.java:141-157`); a cluster closes it first (`Cluster.java:380`).
  const url = node.url ?? outer.activeUrl;
  const ctx: StateRenderCtx = url === undefined ? outer : { ...outer, activeUrl: url };
  const inner = ownShape + renderInnerContent(node, ctx);
  const wrapClass = wrapClassFor(node);
  if (wrapClass === undefined) return inner;
  const uid = ctx.uidPlan.nodeUid.get(node.id) ?? '';
  if (wrapClass === 'start_entity') return wrapStartEntity(node.id, uid, inner);
  if (wrapClass === 'end_entity') return wrapEndEntity(node.id, uid, inner);
  return wrapEntity(node.id, uid, inner);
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
 * The canvas `SvgGraphics#svgPolygon` makes visible past each shadowed choice (`SvgGraphics.java:135-142,710-712`):
 * twice its shadow beyond its points. `LimitFinder` gives a polygon no shadow, so the ink walk does not count it.
 */
function choiceCanvas(nodes: readonly StateNodeGeo[]): { width: number; height: number } {
  let [width, height] = [0, 0];
  for (const node of nodes) {
    const beyond = node.kind === 'choice' && node.shadowing !== undefined ? 2 * node.shadowing : undefined;
    const inner = choiceCanvas(node.children);
    width = Math.max(width, inner.width, beyond === undefined ? 0 : Math.trunc(node.x + node.width + beyond + 1));
    height = Math.max(height, inner.height, beyond === undefined ? 0 : Math.trunc(node.y + node.height + beyond + 1));
  }
  return { width, height };
}

/**
 * Render a state diagram geometry into an SVG string.
 */
export function renderState(geo: StateGeometry, skinTheme: Theme): RenderFragment & SvgDimensionStyleFlag {
  // unwind2-S11: the layout's `sprite` map (`layoutState`).
  const theme = geo.sprites === undefined ? skinTheme : { ...skinTheme, sprites: geo.sprites };
  const uidPlan = buildStateUidPlan(geo);
  const paint = geo.measurer === undefined ? undefined : { measurer: geo.measurer, shadow: { used: false } };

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
  const canvas = choiceCanvas(geo.states);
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
    // dss T3f: `TextBlockExporter#maybeDrawBorder` (`TextBlockExporter.java:171`) has no
    // diagram-type branch, so `class/renderer-document.ts`'s read holds here.
    ...(theme.colors.graph.diagramBorderColor !== undefined
      ? { diagramBorderColor: resolveColorToSvgHex(theme.colors.graph.diagramBorderColor) }
      : {}),
    ...(extraDefs !== undefined ? { extraDefs } : {}),
    // lad-T1c: `TextBlockExporter.java:306-307` -- `skinparam lengthAdjust` is the document's
    // `SvgOption`, read by `SvgGraphics.java:155-158,699-705`. Unset stays unset (D4).
    ...(theme.lengthAdjust !== undefined ? { lengthAdjust: theme.lengthAdjust } : {}),
    // sds T2: `TextBlockExporter.java:418-421` -- `skinParam.svgDimensionStyle()` on the `SvgOption`; `false` drops
    // the root `style`/`width`/`height` (`SvgGraphics.java:795-799`). The shell's spread carries it (D1).
    ...(theme.svgDimensionStyle === false ? { svgDimensionStyle: false as const } : {}),
  };
}
