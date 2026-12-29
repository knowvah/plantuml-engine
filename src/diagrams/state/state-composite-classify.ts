/**
 * Whole-diagram composite classification (mission A4/T4) — computed ONCE up
 * front so any pass, at any depth, can resolve a transition endpoint without
 * re-walking the tree. Three outcomes per composite id:
 *   - 'leaf'    — not a composite (`hasLocalContent` false — see its doc,
 *                 state-composite-detect.ts, for why children.length alone
 *                 is unsafe);
 *   - 'autonom' — Entity.isAutarkic() true; gets its own child svek pass,
 *                 re-enters its container as a flattened leaf under its own
 *                 id (mechanisms.md §3);
 *   - 'cluster' — stays a nested `Cluster`; NOT directly addressable as an
 *                 edge endpoint (no single node represents it) — redirects
 *                 to its zaent anchor id (mechanisms.md §2/§4).
 */

import type { State, StateNote } from './ast.js';
import {
  collectAllTransitions,
  isGroupTouched,
  hasBorderPointDescendant,
  hasDirectBorderPointChild,
  hasNonBorderEeContent,
  hasLocalContent,
  noteFlatLinks,
  noteScopesOf,
} from './state-composite-detect.js';

export type CompositeKind = 'leaf' | 'autonom' | 'cluster';

export interface ClassifyResult {
  kindOf: ReadonlyMap<string, CompositeKind>;
  /** ids whose `ee` rank-port block must be emitted at all: cluster
   *  composites with a link touching the group itself, OR a border-point
   *  descendant ANYWHERE in the subtree (mechanisms.md §2). Over-broad by
   *  design: core's pass writes the port block only for a cluster whose own
   *  DIRECT members include a border point (`ClusterDotString`), and
   *  `needsZaentPoint` narrows this set to the clusters that get a point. */
  needsAnchor: ReadonlySet<string>;
  /** ids needing the zaent PLACEHOLDER POINT NODE itself — narrower than
   *  `needsAnchor`. `ClusterDotString.java`'s zaent branch fires on either:
   *  (1) `thereALinkFromOrToGroup2` — a link's endpoint IS the group entity
   *  itself, unconditionally (bemena-23-zebu249); or (2) "entityPositions>0
   *  AND no port/added node exists" — the placeholder is a FALLBACK for an
   *  otherwise-EMPTY `ee` wrapper, not something added alongside real
   *  content. A composite with DIRECT border-point children AND other real
   *  content (bujuta-44-rovo666: `entry1`/`entry2`/`exitA` alongside `sin`/
   *  `sin2`; diteme-18-favi840: `en1` alongside `A`/`B`/`C`/`[H]`) renders
   *  that real content in `ee` and needs NO placeholder; one with ONLY
   *  border-point children (bitaxo-18-tamo974: `state C { state d
   *  <<entrypoint>> }`, zero transitions) has nothing else to put there and
   *  DOES need it. */
  needsZaentPoint: ReadonlySet<string>;
}

/** What {@link walkClassify} accumulates, and the note scopes it reads. */
interface ClassifyWalk {
  kindOf: Map<string, CompositeKind>;
  needsAnchor: Set<string>;
  needsZaentPoint: Set<string>;
  noteScopes: ReadonlySet<string>;
}

function walkClassify(
  states: readonly State[],
  allTransitions: readonly { from: string; to: string }[],
  walk: ClassifyWalk,
): void {
  const { kindOf, needsAnchor, needsZaentPoint, noteScopes } = walk;
  for (const s of states) {
    // `hasLocalContent`, not bare children.length -- mission A4 Phase L
    // iter 5, its doc (state-composite-detect.ts) has the full mechanism
    // (GroupMakerState.getImage()'s countChildren()==0 leaf fallback).
    const isComposite = hasLocalContent(s, noteScopes);
    if (!isComposite) {
      kindOf.set(s.id, 'leaf');
      continue;
    }
    // cms T9: core `Entity#isAutarkic` (`Entity.java:690-715`): a PACKAGE (a phantom ancestor, a `frame`) is never
    // autarkic, a CONCURRENT_STATE always is, else every diagram link is pure inner and no direct leaf is a border
    // point. A state with no entity (a hand-built test AST) is not.
    const autonom = s.entity?.isAutarkic() === true;
    kindOf.set(s.id, autonom ? 'autonom' : 'cluster');
    // Children (and concurrent regions) MUST be classified before `s`'s own
    // `needsZaentPoint` check below -- `hasNonBorderEeContent` needs to know
    // whether each DIRECT child renders as a real SvekNode in `s`'s OWN pass
    // (leaf/autonom) or recurses into its own nested `Cluster` (cluster,
    // invisible to `Cluster#printCluster2`'s `added` tracking) -- see that
    // function's doc for the full mechanism (mission A4 Phase L iter 18,
    // temuxi-28-cega322).
    walkClassify(s.children, allTransitions, walk);
    // A `--`-delimited concurrent region is itself a distinct synthetic
    // GROUP entity upstream (`GroupType.CONCURRENT_STATE`,
    // StateDiagram.java:204 `gotoGroup(..., GroupType.CONCURRENT_STATE)`);
    // the region's own member states are ITS children.
    for (const region of s.concurrentRegions) walkClassify(region, allTransitions, walk);
    if (!autonom) {
      const touched = isGroupTouched(s.id, allTransitions);
      // A composite disqualified from autonom by a border-point descendant
      // (anywhere in its subtree) needs its OWN `ee` block gated on here;
      // a composite disqualified by a crossing link needs it as the
      // link-touch anchor (thereALinkFromOrToGroup2). Either reason (or
      // both) is a single boolean the emitter's port-block gate cares about
      // (see needsAnchor's doc above for why the recursive check is safe).
      if (touched || hasBorderPointDescendant(s)) {
        needsAnchor.add(s.id);
      }
      // The POINT NODE itself is strictly narrower -- see needsZaentPoint's
      // doc above: only when there is no other content for `ee` to hold.
      if (touched || (hasDirectBorderPointChild(s) && !hasNonBorderEeContent(s, kindOf, noteScopes))) {
        needsZaentPoint.add(s.id);
      }
    }
  }
  // #lizard forgives -- linear per-composite classification loop, CCN well
  // under the cap; length is one straight-line branch per condition.
}

/**
 * `topLevelTransitions` is `StateDiagramAST.transitions` — links written at
 * the diagram's own top scope (outside every `state X { ... }` block) are a
 * SEPARATE field from any individual `State.transitions`, so
 * `collectAllTransitions(states)` alone never sees them.
 * `Entity.isAutarkic` (abel/Entity.java:702-704) iterates
 * `this.diagram.getLinks()` — literally every link in the diagram,
 * regardless of the syntactic scope it was declared in — so omitting the
 * top-level scope's own links under-counts crossing links and
 * over-classifies composites as autonom (verified on
 * desebo-47-maro096: every cross-composite link in that fixture is written
 * at top level, so without this parameter every composite in the diagram
 * was wrongly seen as having zero disqualifying links).
 */
export function classifyDiagram(
  states: readonly State[],
  topLevelTransitions: readonly { from: string; to: string }[] = [],
  notes?: readonly StateNote[],
): ClassifyResult {
  const allTransitions = [...topLevelTransitions, ...collectAllTransitions(states), ...noteFlatLinks(notes)];
  const noteScopes = noteScopesOf(notes);
  const kindOf = new Map<string, CompositeKind>();
  const needsAnchor = new Set<string>();
  const needsZaentPoint = new Set<string>();
  walkClassify(states, allTransitions, { kindOf, needsAnchor, needsZaentPoint, noteScopes });
  return { kindOf, needsAnchor, needsZaentPoint };
}

/** DOT id of a composite's synthetic point-anchor node (Svek's
 *  `Cluster.getSpecialPointId`, `"za" + group.getUid()`). */
export function zaentId(compositeId: string): string {
  return `__zaent_${compositeId}`;
}

/** Resolve a raw transition endpoint id to the id that actually appears as a
 *  DOT node in whichever pass contains it: itself (leaf/autonom-flattened)
 *  or its cluster's zaent anchor. `'[*]'` is resolved separately (scope
 *  local) by the caller — see ./state-composite-pass.ts. */
export function resolveEndpoint(id: string, classify: ClassifyResult): string {
  return classify.kindOf.get(id) === 'cluster' ? zaentId(id) : id;
}
