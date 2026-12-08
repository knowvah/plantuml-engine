/**
 * stdd T5a: `hide X` / `hide <<x>>` on a laid-out geometry. Upstream lays a hidden entity out like any other
 * (`GraphvizImageBuilder` skips only removed ones) and numbers it, then draws it through `UHidden`, which emits nothing
 * but a link's `UComment` (`AbstractUGraphic.java:128-141`).
 *
 * Which nodes are hidden is core's answer, read off every pass core laid out (ssd T10): a node whose `SvekNode#isHidden`
 * holds (`SvekResult.java:84`; the image's `isHidden`, `AbstractEntityImage.java:64-66`, follows `Entity#isHidden`'s
 * parent chain), and a cluster whose group is hidden (`Cluster#drawU` returns at once, `Cluster.java:300-301` at the
 * pin). A composite's own image is never hidden (`InnerStateAutonom#isHidden` is its `SvekResult`'s, `false`;
 * `ConcurrentStates#isHidden` is `false`). Every link, a note's included, is drawn by core `SvekEdge`, which reads its
 * own `Link#isHidden`.
 *
 * @see src/core/svek/SvekNode.ts (`isHidden`)
 */
import type { FlatSvekLines } from './state-svek-lines.js';
import type { StateGeometry, StateNodeGeo } from './state-geo-types.js';

/** Each pass's hidden nodes and hidden clusters, by state id (the pass's `names`: an entity uid's state id). */
export function hiddenIdsOf(passes: Iterable<FlatSvekLines>): Set<string> {
  const hidden = new Set<string>();
  for (const { bibliotekon, names } of passes) {
    const add = (uid: string): void => {
      const id = names.get(uid);
      if (id !== undefined) hidden.add(id);
    };
    for (const node of bibliotekon.allNodes()) if (node.isHidden()) add(node.getUid());
    for (const cl of bibliotekon.allCluster()) if (cl.getGroup().isHidden()) add(cl.getGroup().getUid());
  }
  return hidden;
}

/** Every pass the geometry draws: the root's and each nested pass's lines, each with its `Bibliotekon`. */
export function passLinesOf(geo: StateGeometry): FlatSvekLines[] {
  const out: FlatSvekLines[] = [];
  const visit = (n: StateNodeGeo): void => {
    if (n.svekLines !== undefined) out.push(n.svekLines);
    // A region's children are the same instances as the flat `children` (`StateNodeGeo.concurrentRegions`), visited
    // once below.
    for (const r of n.concurrentRegions ?? []) if (r.svekLines !== undefined) out.push(r.svekLines);
    n.children.forEach(visit);
  };
  if (geo.flatLines !== undefined) out.push(geo.flatLines);
  geo.states.forEach(visit);
  return out;
}

function markNode(n: StateNodeGeo, hidden: ReadonlySet<string>): StateNodeGeo {
  const regions = n.concurrentRegions?.map((r) => ({ ...r, children: r.children.map((c) => markNode(c, hidden)) }));
  return {
    ...n,
    children: n.children.map((c) => markNode(c, hidden)),
    ...(regions !== undefined ? { concurrentRegions: regions } : {}),
    ...(hidden.has(n.id) ? { hidden: true as const } : {}),
  };
}

/** The geometry with `hidden` set on every hidden node (a hidden link is core's: `SvekEdge` draws it `UHidden`). */
export function applyHiddenFlags(geo: StateGeometry, hidden: ReadonlySet<string>): StateGeometry {
  if (hidden.size === 0) return geo;
  return { ...geo, states: geo.states.map((n) => markNode(n, hidden)) };
}
