/**
 * ssd T10 (D3): one core pass read back in the ids state's builders key by (`state-svek-composite.ts` module comment):
 * its nodes, clusters and opale note lines renamed, and each border-point cluster's box after each `drawU` walk.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekResult.java:71-74,126-136
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { Link } from '../../core/abel/Link.js';
import type { DotInputGraph, DotLayoutResult } from '../../core/graph-layout.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import { clusterIdOf } from '../../core/svek/cluster-dot-string.js';
import type { ClusterLayout } from '../../core/svek/cluster-layout.js';
import type { SvekResult } from '../../core/svek/SvekResult.js';
import type { Box } from './state-composite-frontier.js';
import type { PassAccumulator } from './state-composite-pass.js';
import type { DrawnClusterRect } from './state-composite-pass-types.js';
import { scopeIdOf } from './state-parse-state.js';

type LayoutEdge = DotLayoutResult['edges'][number];

/** The edge with its points, and its end labels, the other way round. */
function reversed(e: LayoutEdge): LayoutEdge {
  const { tailLabelX, tailLabelY, headLabelX, headLabelY, ...rest } = e;
  return {
    ...rest,
    points: [...e.points].reverse(),
    ...(headLabelX !== undefined ? { tailLabelX: headLabelX } : {}),
    ...(headLabelY !== undefined ? { tailLabelY: headLabelY } : {}),
    ...(tailLabelX !== undefined ? { headLabelX: tailLabelX } : {}),
    ...(tailLabelY !== undefined ? { headLabelY: tailLabelY } : {}),
  };
}

/** The id state's builder gave a note's link: the note connector of either end. */
interface EdgeIdIndex {
  readonly byNote: ReadonlyMap<string, string>;
  readonly names: ReadonlyMap<string, string>;
}

function edgeIdOf(link: Link, index: EdgeIdIndex): string | undefined {
  const noteOf = (e: Entity): string | undefined => index.byNote.get(index.names.get(e.getUid()) ?? '');
  return noteOf(link.getEntity1()) ?? noteOf(link.getEntity2());
}

/** Each opale note line's state edge id and whether it runs against state's edge: core folds a note's one link into
 *  its notch only when the other end has a node in the pass (`GraphvizImageBuilder.java:251-270`, core
 *  `foldOpaleNote`), so a note on a cluster keeps its line and draws freestanding. */
function edgeNamesOf(result: SvekResult, acc: PassAccumulator, names: ReadonlyMap<string, string>) {
  const factory = result.getDotStringFactory();
  const index: EdgeIdIndex = {
    byNote: new Map((acc.noteLinks ?? []).map((cand) => [cand.noteId, cand.id])),
    names,
  };
  const accEdges = new Map(acc.edges.map((e) => [e.id, e]));
  const dotEdges = dotEdgesOf(result);
  const out = new Map<string, { id: string; reverse: boolean }>();
  for (const line of factory.getBibliotekon().allLines()) {
    if (!line.isOpale()) continue;
    const id = edgeIdOf(line.getLink(), index);
    const accEdge = id === undefined ? undefined : accEdges.get(id);
    const dot = dotEdges.get(line.id);
    if (accEdge === undefined || dot === undefined) continue;
    const [from, to] = [names.get(dot.from), names.get(dot.to)];
    out.set(line.id, { id: accEdge.id, reverse: from !== to && from === accEdge.to && to === accEdge.from });
  }
  return out;
}

/** The DOT edges core laid out for `result`, by id. */
function dotEdgesOf(result: SvekResult): Map<string, DotInputGraph['edges'][number]> {
  const dotInput = result.getDotStringFactory().getDotInput();
  if (dotInput === undefined) throw new IllegalStateException('edge names read before the core pass was laid out');
  return new Map(dotInput.edges.map((e) => [e.id, e]));
}

/** The core pass `result`, in the ids `acc` names its nodes, clusters and edges by. */
export function renamePass(
  result: SvekResult,
  acc: PassAccumulator,
  names: ReadonlyMap<string, string>,
): DotLayoutResult {
  const factory = result.getDotStringFactory();
  const layout = factory.getLayoutResult();
  if (layout === undefined) throw new IllegalStateException('the core pass is not solved');
  const bibliotekon = factory.getBibliotekon();
  const nodeIds = new Set(acc.nodes.map((n) => n.id));
  // Code review: renamePass/edgeNamesOf/drawnClustersOf silently skip ids absent from `names`, so an intended drop and
  // a missing mapping look identical. Revisit if a state, note or cluster disappears from composite geometry or a new
  // entity kind is added to entityNamesOf.
  const nodes = layout.nodes.flatMap((n) => {
    const id = names.get(n.id);
    return id !== undefined && nodeIds.has(id) ? [{ ...n, id }] : [];
  });
  const clusterIds = new Map(
    bibliotekon.allCluster().map((cl) => [clusterIdOf(bibliotekon, cl), acc.clusterIds.get(scopeIdOf(cl.getGroup()))]),
  );
  const clusters = (layout.clusters ?? []).flatMap((c) => {
    const id = clusterIds.get(c.id);
    return id === undefined ? [] : [{ ...c, id }];
  });
  const edgeNames = edgeNamesOf(result, acc, names);
  const edges = layout.edges.flatMap((e) => {
    const name = edgeNames.get(e.id);
    if (name === undefined) return [];
    return [{ ...(name.reverse ? reversed(e) : e), id: name.id }];
  });
  return { ...layout, nodes, edges, ...(layout.clusters !== undefined ? { clusters } : {}) };
}

/** The jar's `drawU` walks over a pass's clusters: `calculateDimension`'s `getMinMax`, then the render. */
const DRAW_WALKS = 2;

/**
 * Each border-point cluster's box after each `drawU` walk, by state's cluster id. `SvekResult#drawU` walks
 * `allCluster()`, skipping a packed group (`SvekResult.java:71-73`), and every `Cluster#drawU` of a cluster with
 * entry/exit points refits its one shared rectangle (`Cluster.java:345-346` at the pin, core
 * `ClusterLayout#fitToEntryExitPoints`), not idempotently: the walk
 * inside `calculateDimension` (`SvekResult.java:130-136`) sets the ink box, the render's the drawn one. Solve's own
 * refits (`SvekEdge.java:660-663`) already ran in core.
 */
export function drawnClustersOf(
  result: SvekResult,
  acc: PassAccumulator,
  renamed: DotLayoutResult,
  sb: StringBounder,
): Map<string, DrawnClusterRect> {
  const clusters = result
    .getDotStringFactory()
    .getBibliotekon()
    .allCluster()
    .filter((cl) => !cl.getGroup().isPacked());
  const solved = new Map((renamed.clusters ?? []).map((c) => [c.id, c]));
  const ink = new Map<ClusterLayout, Box>();
  const out = new Map<string, DrawnClusterRect>();
  for (let walk = 1; walk <= DRAW_WALKS; walk++) {
    for (const cl of clusters) {
      cl.fitToEntryExitPoints(sb);
      const rect = clusterRectOf(cl, acc, solved);
      if (rect === undefined) continue;
      if (walk === 1) {
        ink.set(cl, rect.box);
        continue;
      }
      const inkBox = ink.get(cl);
      if (inkBox === undefined) throw new IllegalStateException(`the cluster ${rect.id} has no ink-walk box`);
      out.set(rect.id, { ink: inkBox, drawn: rect.box, solved: rect.solved });
    }
  }
  return out;
}

/** One cluster's state id, current rectangle and solved box, when it has all three. */
function clusterRectOf(
  cl: ClusterLayout,
  acc: PassAccumulator,
  solved: ReadonlyMap<string, DrawnClusterRect['solved']>,
): { id: string; box: Box; solved: DrawnClusterRect['solved'] } | undefined {
  const box = cl.getRectangleArea();
  const id = acc.clusterIds.get(scopeIdOf(cl.getGroup()));
  const gv = id === undefined ? undefined : solved.get(id);
  if (box === undefined || id === undefined || gv === undefined) return undefined;
  return { id, box: { ...box }, solved: { x: gv.x, y: gv.y, width: gv.width, height: gv.height } };
}
