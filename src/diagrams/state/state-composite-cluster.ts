/**
 * Non-autonom `Cluster` composite pass building — split out of
 * ./state-composite-pass.ts (mission A4 Phase L iter 16, 500-line file-cap
 * compliance; pure move, only the CONC-region-leaf mechanism is new — see
 * its own doc below). Mirrors state-composite-concurrent.ts's existing
 * split (same file-cap rationale, same "coherent unit on its own" note).
 * The pass itself is core's (`ClusterDotString`, `ClusterHeader`); this module names its nodes and clusters in state
 * ids for the read-back (`state-svek-pass-read.ts`).
 *
 * @see ~/git/plantuml/.../svek/ClusterDotString.java
 * @see ~/git/plantuml/.../svek/GroupMakerState.java#getImage
 */

import type { State } from './ast.js';
import { stateColorsOf } from './state-colors.js';
import { clusterCreoleOpts, clusterFonts, clusterStyleOf, frameShadowOf } from './state-cluster-style.js';
import type { DotInputNode } from '../../core/graph-layout.js';
import { splitStateDisplayLines } from './state-sizing.js';
import { stateCreoleBlock } from './state-sizing-creole.js';
import { ENTITY_IMAGE_MARGIN as MARGIN } from '../../core/svek/IEntityImage.js';
import { zaentId } from './state-composite-classify.js';
import { getEntityPosition, isInputPosition, isOutputPosition } from './state-entity-position.js';
import { concurrentRegionScopeId } from './state-scopes.js';
import { regionInkGeometry, resolvedRegionOf } from './state-composite-concurrent.js';
import { pseudoNodeItems, runInCreationOrder, type CreationOrdered } from './state-composite-pseudo.js';
import {
  type DiagramCtx,
  type PassAccumulator,
  type GeoSpec,
  ANCHOR_SIZE,
  resolveMember,
  sortSpecsByCreationIndex,
} from './state-composite-pass.js';
import { nextClusterId, addScopeNotes } from './state-composite-pass-edges.js';

/**
 * Build the flattened leaf that re-enters the CALLING (cluster) pass in
 * place of one `--`-delimited concurrent region -- mission A4 Phase L iter
 * 16 (jijuze-43-ceva131), rewritten iteration 19 to a pure LOOKUP: every
 * CONC region is unconditionally autarkic (`GroupType.CONCURRENT_STATE`
 * short-circuits `isAutarkic()` true, `Entity.java:700-701`), so its own
 * svek pass is always built at the region's OWN firing-order turn
 * (`buildConcurrentRegionPass`, ./state-composite-concurrent.ts) whether
 * the OWNER ends up 'autonom' or 'cluster'.
 *
 * stdd T6a: the region's image is the raw `SvekResult`
 * (`GroupMakerState.java:116-117`), never wrapped by `InnerStateAutonom`,
 * so the leaf is sized `minMax + (15, 15)` and its content moved to
 * `(6 - minX, 6 - minY)` (`SvekResult.java:130-135`) through the SAME
 * `regionInkGeometry` the stacked (autonom) case uses, and it renders as
 * its content alone (`regionLeaf`, `renderer.ts#renderNodeWrapped`:
 * `SvekResult#drawU` opens no group and draws no box, `SvekResult.java:69-95`).
 * @see ~/git/plantuml/.../svek/GroupMakerState.java:116-117
 */
function buildConcurrentRegionLeaf(
  s: State,
  regionNumber: number,
  ctx: DiagramCtx,
): { node: DotInputNode; spec: GeoSpec } {
  const regionId = concurrentRegionScopeId(s.id, regionNumber);
  const resolved = resolvedRegionOf(s, regionNumber, ctx);
  const creationIndex = s.concurrentRegionCreationIndexes?.[regionNumber - 1];
  const tick = creationIndex !== undefined ? { creationIndex } : {};
  const geom = regionInkGeometry(resolved, ctx.theme.shadowing ?? 0);
  if (resolved.emptyRegion !== undefined) {
    return {
      node: { id: regionId, width: geom.width, height: geom.height, shape: 'rounded' },
      spec: { ...resolved.emptyRegion, ...tick },
    };
  }
  return {
    node: { id: regionId, width: geom.width, height: geom.height, shape: 'rect' },
    spec: {
      kind: 'autonom',
      id: regionId,
      display: '',
      offset: { x: geom.dx, y: geom.dy },
      width: geom.width,
      height: geom.height,
      localStates: resolved.specs,
      localPositions: resolved.result,
      regionLeaf: true,
      ...tick,
    },
  };
  // #lizard forgives -- faithful port of GroupMakerState's region-leaf
  // dimension formula; a guard clause plus one straight-line construction.
}

/** Each region of `s` as a leaf of the pass `acc` builds: a cluster's, or root's. */
export function regionLeafItems(
  s: State,
  acc: PassAccumulator,
  ctx: DiagramCtx,
  onSpec: (spec: GeoSpec) => void,
): CreationOrdered[] {
  return s.concurrentRegions.map((_region, i) => {
    const creationIndex = s.concurrentRegionCreationIndexes?.[i];
    return {
      ...(creationIndex !== undefined ? { creationIndex } : {}),
      run: () => {
        const { node, spec } = buildConcurrentRegionLeaf(s, i + 1, ctx);
        acc.nodes.push(node);
        onSpec(spec);
      },
    };
  });
}

/** stdd T6a/T6b: resolve a cluster's direct leafs, its region leafs and its `[*]` pseudostates in ONE
 *  creation-ordered walk. `Entity#leafs()` returns the quark's children in creation order
 *  (`Entity.java:649-657`); a CONCURRENT_STATE region is one of them once `overrideImage` made it a leaf
 *  (`Entity.java:395-405`), and so is a `[*]` the scope's links made. `--` fires on pass ONE
 *  (`CommandConcurrentState.java:57-59`), a link and its endpoints on pass TWO
 *  (`CommandLinkStateCommon.java:70-72`): `CONC1` precedes `XA1` in jijuze-43's `svek-2.dot`, and
 *  butigu-57's start precedes its history. A member without a tick keeps the old order, last. */
function resolveLeafsInCreationOrder(
  s: State,
  directMembers: readonly State[],
  acc: PassAccumulator,
  ctx: DiagramCtx,
): { childSpecs: GeoSpec[]; regionSpecs: GeoSpec[]; pseudoSpecs: GeoSpec[] } {
  const childSpecs: GeoSpec[] = [];
  const regionSpecs: GeoSpec[] = [];
  const pseudoSpecs: GeoSpec[] = [];
  const items: CreationOrdered[] = directMembers.map((c) => ({
    ...(c.creationIndex !== undefined ? { creationIndex: c.creationIndex } : {}),
    run: () => childSpecs.push(resolveMember(c, acc, ctx)),
  }));
  items.push(...regionLeafItems(s, acc, ctx, (spec) => regionSpecs.push(spec)));
  items.push(...pseudoNodeItems(s.id, s.transitions, acc, ctx, (spec) => pseudoSpecs.push(spec)));
  runInCreationOrder(items);
  return { childSpecs, regionSpecs, pseudoSpecs };
}

type ClusterSpec = Extract<GeoSpec, { kind: 'cluster' }>;

/**
 * The cluster's title and description as the ink extent measures them, until the pass's ink is core's walk (#303):
 * the blocks core draws (`ClusterHeader#getTitleBlock`, `Entity#getStateDescription`) in the zones' own fonts (ssq T8,
 * #244: `ClusterHeader.java:135-146`, `Entity.java:614-625`). A frame has no zones; its shadow is its group style's.
 */
function clusterTextOf(
  s: State,
  ctx: DiagramCtx,
): Pick<ClusterSpec, 'headerLines' | 'bodyLines' | 'clusterHeaderHeight' | 'clusterStyle' | 'frameShadow'> {
  const clusterStyle = s.container === 'frame' ? undefined : clusterStyleOf(s, ctx.theme, false);
  const frameShadow = s.container === 'frame' ? frameShadowOf(s) : undefined;
  const fonts = clusterFonts(clusterStyle, ctx.theme);
  const creole = clusterCreoleOpts(clusterStyle, ctx.theme);
  const attrTextLines = (s.description ?? []).flatMap(splitStateDisplayLines);
  const titleBlock = stateCreoleBlock(splitStateDisplayLines(s.display), fonts.name, ctx.measurer, creole.name);
  const bodyBlock = stateCreoleBlock(attrTextLines, fonts.description, ctx.measurer, creole.description);
  return {
    headerLines: titleBlock.lines,
    bodyLines: bodyBlock.lines,
    // `Cluster.java:522`: `nameHeight = title.height + MARGIN`.
    clusterHeaderHeight: titleBlock.height + MARGIN,
    ...(clusterStyle !== undefined ? { clusterStyle } : {}),
    ...(frameShadow !== undefined ? { frameShadow } : {}),
  };
}

/** What the cluster's geometry carries off its own state: its colours, link, stereotype, symbol and hidden mark. */
function clusterStateFieldsOf(
  s: State,
): Pick<ClusterSpec, 'color' | 'url' | 'stereotype' | 'creationIndex' | 'usymbol' | 'hidden' | 'stateColors'> {
  const clusterColors = stateColorsOf(s);
  return {
    ...(s.color !== undefined ? { color: s.color } : {}),
    ...(s.link !== undefined ? { url: s.link } : {}),
    ...(s.stereotype !== undefined ? { stereotype: s.stereotype } : {}),
    ...(s.creationIndex !== undefined ? { creationIndex: s.creationIndex } : {}),
    ...(s.container === 'frame' ? { usymbol: 'frame' as const } : {}),
    ...(s.entity?.isHidden() === true ? { hidden: true as const } : {}),
    ...(clusterColors !== undefined ? { stateColors: clusterColors } : {}),
  };
}

/** Resolve one composite as a non-autonom `Cluster`: recurse its own
 *  children into the SAME pass accumulator, give
 *  every `--`-delimited region ITS OWN pass (`buildConcurrentRegionLeaf`),
 *  add the zaent anchor when needed, add its own scope-local `[*]`
 *  anchors, add its own inner transitions as edges of the SAME pass. */
export function resolveClusterComposite(s: State, acc: PassAccumulator, ctx: DiagramCtx): GeoSpec {
  const clusterId = nextClusterId();
  // G7 T14b: the direct border-point members, which `state-composite-geo.ts#materializeCluster` partitions its
  // children by for `FrontierCalculator`'s `insides` and `points` (`GeoSpec.borderPointMemberIds`).
  const borderPointMemberIds = s.children
    .filter((c) => isInputPosition(getEntityPosition(c)) || isOutputPosition(getEntityPosition(c)))
    .map((c) => c.id);
  acc.clusterIds.set(s.id, clusterId);

  const { childSpecs, regionSpecs, pseudoSpecs } = resolveLeafsInCreationOrder(s, s.children, acc, ctx);
  const noteSpecs = addScopeNotes(s.id, ctx, acc);
  // The zaent point: the placeholder of a touched cluster with no content of its own in its `ee` wrapper
  // (`ClassifyResult.needsZaentPoint`, state-composite-classify.ts). Core's pass prints it; this is its state id.
  if (ctx.classify.needsAnchor.has(s.id) && ctx.classify.needsZaentPoint.has(s.id)) {
    acc.nodes.push({ id: zaentId(s.id), width: ANCHOR_SIZE, height: ANCHOR_SIZE, shape: 'point' });
  }

  return {
    kind: 'cluster',
    id: s.id,
    display: s.display,
    children: sortSpecsByCreationIndex([...pseudoSpecs, ...childSpecs, ...regionSpecs, ...noteSpecs]),
    clusterId,
    ...clusterTextOf(s, ctx),
    ...clusterStateFieldsOf(s),
    // lgm-T1d: `solveAcc` lets `materializeCluster` replay this pass's
    // `Cluster#manageEntryExitPoint` calls (core `ClusterLayout`, `state-svek-pass-read.ts#drawnClustersOf`).
    ...(borderPointMemberIds.length > 0 ? { borderPointMemberIds, solveAcc: acc } : {}),
  };
}
