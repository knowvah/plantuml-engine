/**
 * ssd T10: the renderer draws each pass in its core `Bibliotekon` order (`renderer.ts#drawOrderOf`), so a hand-built
 * geometry needs the passes layout attaches. Each stand-in lists the pass's clusters, then its nodes, in array order,
 * named by their own ids, and draws no lines (no `inputs`).
 */
import type { Bibliotekon } from '../../src/core/svek/Bibliotekon.js';
import type { LeafImageSkinParam } from '../../src/core/svek/image/AbstractEntityImage.js';
import type { StateGeometry, StateNodeGeo } from '../../src/diagrams/state/state-geo-types.js';
import type { FlatSvekLines } from '../../src/diagrams/state/state-svek-lines.js';

const isCluster = (n: StateNodeGeo): boolean => n.clusterHeaderHeight !== undefined;

/** The pass's members: its nodes and each cluster's, which share its `Bibliotekon`. */
function membersOf(nodes: readonly StateNodeGeo[]): StateNodeGeo[] {
  return nodes.flatMap((n) => (isCluster(n) ? [n, ...membersOf(n.children)] : [n]));
}

function stubPass(nodes: readonly StateNodeGeo[]): FlatSvekLines {
  const members = membersOf(nodes);
  const uidOf = (n: StateNodeGeo) => ({ getUid: () => n.id });
  // The casts stay: `FlatSvekLines` takes the concrete `Bibliotekon` class and `LeafImageSkinParam`, and the stand-in
  // answers only what `drawOrderOf` reads; narrowing the consumers' types would change `src/`.
  const bibliotekon = {
    allCluster: () =>
      members.filter(isCluster).map((c) => ({
        getGroup: () => ({ ...uidOf(c), getName: () => c.id }),
        getNoteTopPosition: () => undefined,
        getNoteBottomPosition: () => undefined,
      })),
    allNodes: () => members.filter((n) => !isCluster(n)).map(uidOf),
  } as unknown as Bibliotekon;
  return {
    bibliotekon,
    names: new Map(members.map((n) => [n.id, n.id])),
    noteSkinParam: {} as LeafImageSkinParam,
    inputs: new Map(),
    ink: undefined,
    dx: 0,
    dy: 0,
  };
}

/** `n` with a stand-in pass on each inner result it draws (`renderer.ts#renderInnerContent`). */
function withNodePasses(n: StateNodeGeo): StateNodeGeo {
  const children = n.children.map(withNodePasses);
  if (n.concurrentRegions !== undefined) {
    const regions = n.concurrentRegions.map((r) => ({
      ...r,
      children: r.children.map(withNodePasses),
      svekLines: r.svekLines ?? stubPass(r.children),
    }));
    return { ...n, children, concurrentRegions: regions };
  }
  if (isCluster(n) || children.length === 0) return { ...n, children };
  return { ...n, children, svekLines: n.svekLines ?? stubPass(children) };
}

/** A hand-built geometry with a stand-in pass on the root and on every inner result. */
export function withStubPasses(geo: StateGeometry): StateGeometry {
  const states = geo.states.map(withNodePasses);
  return { ...geo, states, flatLines: geo.flatLines ?? stubPass(states) };
}
