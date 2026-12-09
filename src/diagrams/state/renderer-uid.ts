/**
 * renderer-uid.ts — mission G4 S1, mechanism 2: node uid assignment
 * for the state renderer, mirroring `class/renderer-uid.ts#buildClassUidPlan`
 * (G2 N2 precedent — the `ent%04d` counter).
 *
 * mission G4 S7 (mechanism 10, id-numbering creation-index gap): this port's
 * state parser now threads a real parse-time `creationIndex` (`ast.ts`'s
 * `State.creationIndex`/`Transition.creationIndex`/
 * `StateDiagramAST.pseudoCreationIndex`, `state-parse-state.ts`'s
 * `ParseState.creationCounter`) mirroring upstream `net.atmp.CucaDiagram
 * #cpt1` (`AtomicInteger`) — the SAME shared counter behind every real
 * `Entity`'s own `ent%04d` uid AND every `Link`'s own `lnkN` uid
 * (`Entity.java:171`, `Link.java:135`), incremented at TRUE creation time
 * (declaration order for states, transition-source order for transitions
 * and their own newly-auto-created endpoints, and once per concurrent-
 * region separator for the invisible `GroupType.CONCURRENT_STATE` group
 * `StateDiagram#concurrentState` constructs but never individually renders).
 *
 * A node WITH a `creationIndex` uses that RAW value directly
 * (`ent%04d(creationIndex)`) — NOT dense re-packing: since `ParseState
 * .creationCounter` increments for EVERY real jar tick (a `remove`d state's
 * own tick, a CONCURRENT_STATE phantom group's own tick, every link's), the
 * surviving nodes' raw values already carry the jar's gaps.
 *
 * A node WITHOUT a `creationIndex` (a hand-built test geometry, or
 * `state-composite-cluster.ts#buildConcurrentRegionLeaf`'s synthetic
 * region-as-node id, which draws no group of its own) falls back to a dense
 * count CONTINUING from the highest real tick used, in `StateGeometry.states`
 * pre-order.
 *
 * A link's `lnkN` uid is core's: `SvekEdge` draws it from its own `Link`
 * (ssd T10).
 *
 * @see plans/g4-state-svg/ledger.md (S1, mechanism 2; S5, transition
 *      nesting; S7, creation-index)
 */
import type { StateGeometry, StateNodeGeo } from './state-geo-types.js';

/** `StringUtils.getUid("ent", n)` — `"ent" + "%04d".format(n)`. */
function entUid(n: number): string {
  return `ent${String(n).padStart(4, '0')}`;
}

export interface StateUidPlan {
  /** `StateNodeGeo.id` (at any nesting depth) → assigned `ent%04d` uid. */
  readonly nodeUid: ReadonlyMap<string, string>;
}

function collectPreOrder(nodes: readonly StateNodeGeo[], out: StateNodeGeo[]): void {
  for (const n of nodes) {
    out.push(n);
    if (n.children.length > 0) collectPreOrder(n.children, out);
  }
}

export function buildStateUidPlan(geo: StateGeometry): StateUidPlan {
  const flat: StateNodeGeo[] = [];
  collectPreOrder(geo.states, flat);

  // mission G4 S7: real-indexed items use their own raw `creationIndex`
  // directly (see module doc comment); the fallback dense counter for
  // items WITHOUT one continues from the highest real tick used, so it can
  // never collide with a real value.
  let maxUsed = 0;
  for (const n of flat) if (n.creationIndex !== undefined) maxUsed = Math.max(maxUsed, n.creationIndex);
  let fallbackCounter = maxUsed;

  const nodeUid = new Map<string, string>();
  for (const n of flat) {
    if (n.creationIndex !== undefined) {
      nodeUid.set(n.id, entUid(n.creationIndex));
    } else {
      fallbackCounter += 1;
      nodeUid.set(n.id, entUid(fallbackCounter));
    }
  }

  return { nodeUid };
}
