/**
 * Composite-classification helpers around the autonom ("autarkic") decision -- mission A4/T4, mechanisms.md §3. The
 * decision itself is core `Entity#isAutarkic` through `State.entity` (cms T9, `state-composite-classify.ts`); these
 * keep the state-only reads beside it (local content, border points, the group-touch anchor).
 *
 * @see ~/git/plantuml/.../dot/CucaDiagramSimplifierState.java (bottom-up
 *      driver loop — our recursion in ./state-composite-layout.ts achieves
 *      the same dump order structurally, see that file's module doc)
 */

import type { State, StateNote } from './ast.js';
import type { DotInputCluster } from '../../core/graph-layout.js';
import type { PassAccumulator } from './state-composite-pass-types.js';
import { isBorderPoint } from './state-entity-position.js';
import { CONCURRENT_SCOPE_MARK } from './state-parse-state.js';

const NO_NOTE_SCOPES: ReadonlySet<string> = new Set();

/** Every scope a note was declared in -- what {@link hasLocalContent} reads. */
export function noteScopesOf(notes: readonly StateNote[] | undefined): ReadonlySet<string> {
  return new Set((notes ?? []).map((n) => n.scopeId));
}

/** An attached note's `Link` for `Entity.isAutarkic`, which reads every link
 *  (`Entity.java:706-708`). The note's container is the scope that declared it,
 *  exactly what a `'[*]'` endpoint's `scopeId` says ({@link isAutarkic}); a region
 *  scope sits inside its owner, so the owner stands for it. */
export function noteFlatLinks(notes: readonly StateNote[] | undefined): FlatLink[] {
  const out: FlatLink[] = [];
  for (const note of notes ?? []) {
    if (note.target === undefined) continue;
    const scope = note.scopeId.split(CONCURRENT_SCOPE_MARK)[0]!;
    out.push({ from: '[*]', to: note.target, ...(scope !== '' ? { scopeId: scope } : {}) });
  }
  return out;
}

/**
 * True iff `state` (already a real composite -- a `{`/`begin` block was
 * opened for it) has at least one LOCAL child entity: a literal declared or
 * auto-created descendant, a concurrent region, or an inner transition
 * referencing `'[*]'` (which upstream materializes as a real scope-local
 * pseudostate CHILD -- `CommandLinkStateCommon`'s endpoint resolution
 * creates it as a genuine `LeafType.PSEUDO_STATE` entity, unlike our port's
 * `endpointEntity`, which deliberately never turns `'[*]'` into a `State` AST
 * node, mechanisms.md's `[*]`-is-scope-local convention -- so this predicate
 * re-derives the count from `s.transitions` instead).
 *
 * Mirrors `GroupMakerState.getImage()`'s literal leaf-fallback: `if
 * (group.countChildren() == 0 && group.groups().size() == 0) return new
 * EntityImageState(group);` (GroupMakerState.java:113-114) -- a composite
 * with ZERO real children collapses back to a plain leaf regardless of
 * whether it would otherwise be autonom or a cluster (a childless
 * composite's `subtreeIds()` is always empty, so it can only ever be
 * disqualified from autarkic BY a `[*]`-owned-in-its-own-scope link, which
 * itself requires a `[*]` transition and therefore already implies
 * `hasLocalContent` true -- a childless AND disqualified composite is
 * structurally impossible, so this single gate is safe to apply uniformly
 * before the autonom/cluster split, exactly where upstream's fallback
 * fires). Verified: `state s1 { s1 : text }` (gizati-67-kora187, description
 * line only, oracle-pinned EntityImageState 50x76 sizing -- NOT a wrapped
 * autonom box); `state A { A --> B }` where B is declared elsewhere
 * (figiza-55-migo973, zageca-24-zino008, pure external/self references
 * produce no local entity at all -- flat leaf boxes, no cluster/wrapper).
 * @see ~/git/plantuml/.../svek/GroupMakerState.java#getImage (:110-113)
 */
export function hasLocalContent(state: State, noteScopes: Pick<ReadonlySet<string>, 'has'> = NO_NOTE_SCOPES): boolean {
  return (
    state.children.length > 0 ||
    state.concurrentRegions.length > 0 ||
    // dss T3f: a note is a leaf of the group (`countChildren() == 0` is false,
    // `GroupMakerState.java:113`; jar `state A { note as N ... }` draws the box).
    noteScopes.has(state.id) ||
    state.transitions.some((t) => t.from === '[*]' || t.to === '[*]')
  );
}

/** True iff any descendant (at any depth, including inside concurrent
 *  regions) is an entry/exit/pin border point — disqualifies autonom
 *  regardless of link topology (mechanisms.md §3, third bullet). */
export function hasBorderPointDescendant(state: State): boolean {
  const walk = (s: State): boolean => {
    if (isBorderPoint(s)) return true;
    if (s.children.some(walk)) return true;
    return s.concurrentRegions.some((region) => region.some(walk));
  };
  return state.children.some(walk) || state.concurrentRegions.some((r) => r.some(walk));
}

/** True iff `state` has at least one DIRECT child that is itself an
 *  entry/exit/pin border point -- narrower than `hasBorderPointDescendant`
 *  (which also counts border points nested inside descendant composites,
 *  the `needsAnchor` question in state-composite-classify.ts). This is also
 *  `Entity#isAutarkic`'s own leaf walk (`Entity.java:706-708`, stdd T6a). This is
 *  the `ClusterDotString`/`GroupMakerState` question "does THIS group's own
 *  `ee` rank-port block have anything to wrap?", which only ever looks at
 *  `state`'s immediate children (`Cluster.printRanks` iterates the group's
 *  own leaf members, never recurses into a nested cluster's members). */
export function hasDirectBorderPointChild(state: State): boolean {
  return state.children.some((c) => isBorderPoint(c));
}

/** True iff `state`'s own `ee` wrapper would render something OTHER than
 *  the zaent placeholder: a non-border direct child that renders as a REAL
 *  SvekNode in `state`'s own pass (a plain leaf or an autonom composite --
 *  both flatten to a node here; a CLUSTER child instead recurses into its
 *  own nested `Cluster` object and is invisible to this check, mission A4
 *  Phase L iter 18), a concurrent region, or a scope-local `'[*]'`
 *  pseudostate (mirrors `hasLocalContent`'s pseudo clause, minus the plain
 *  `children.length>0` arm which `hasLocalContent` cannot narrow to
 *  "non-border" without importing `isBorderPoint`). Used to gate the zaent
 *  POINT node itself (`ClusterDotString.java`'s trailing content-placeholder
 *  branch, `Cluster#printCluster2`'s `added` variable: only DIRECT
 *  non-cluster children set it, `for (Cluster child : children)
 *  child.printInternal(...)` never does) -- "entityPositions>0 AND no
 *  port/added node exists" is exactly "this composite has no OTHER content
 *  that isn't itself a nested cluster"; a composite whose only children are
 *  border points AND/OR nested clusters needs the placeholder, one with a
 *  DIRECT plain-leaf or autonom child does not (bujuta-44-rovo666's `sin`,
 *  diteme-18-favi840's `A`/`B`/`C` vs bitaxo-18-tamo974's `d` alone,
 *  temuxi-28-cega322's `module` whose only direct children are THREE nested
 *  clusters (`Somp`/`flop`/`counter`) plus two border points -- needs it). */
export function hasNonBorderEeContent(
  state: State,
  kindOf: ReadonlyMap<string, 'leaf' | 'autonom' | 'cluster'>,
  noteScopes: Pick<ReadonlySet<string>, 'has'> = NO_NOTE_SCOPES,
): boolean {
  return (
    state.children.some((c) => !isBorderPoint(c) && kindOf.get(c.id) !== 'cluster') ||
    state.concurrentRegions.length > 0 ||
    // A note is a NORMAL-position node of the cluster, so `printCluster2`'s
    // node loop sets `added` for it (`svek/Cluster.java`, `:176`).
    noteScopes.has(state.id) ||
    state.transitions.some((t) => t.from === '[*]' || t.to === '[*]')
  );
}

interface FlatLink {
  from: string;
  to: string;
  /** Id of the composite whose OWN `.transitions` array this link came
   *  from; `undefined` for the diagram's top-level scope. Needed ONLY to
   *  resolve a `'[*]'` endpoint's container for `isAutarkic`'s boundary
   *  check below -- a scope-local pseudostate's container IS the scope
   *  that declared it, mirroring how a real auto-created child's container
   *  is implicitly `state`'s subtree membership (mission A4 Phase L
   *  iter 5). */
  scopeId?: string;
}

/** Every transition in the WHOLE diagram, flattened (own-scope transitions
 *  of every composite, at every depth). Does NOT include the top-level
 *  scope's own transitions (`StateDiagramAST.transitions`) — those live
 *  outside any `State` node and must be supplied separately by the caller
 *  (see `./state-composite-classify.ts#classifyDiagram`'s
 *  `topLevelTransitions` parameter); `Entity.isAutarkic` iterates
 *  `this.diagram.getLinks()`, i.e. literally every link in the diagram
 *  regardless of the syntactic scope it was written in. */
export function collectAllTransitions(states: readonly State[]): FlatLink[] {
  const out: FlatLink[] = [];
  const walk = (s: State): void => {
    for (const t of s.transitions) out.push({ from: t.from, to: t.to, scopeId: s.id });
    for (const c of s.children) walk(c);
    for (const region of s.concurrentRegions) for (const c of region) walk(c);
  };
  for (const s of states) walk(s);
  return out;
}

/** True iff some diagram link references `id` directly as an endpoint (the
 *  group entity itself, not a descendant) — `ClusterDotString`'s
 *  `thereALinkFromOrToGroup2`, drives the zaent anchor. */
export function isGroupTouched(id: string, allTransitions: readonly FlatLink[]): boolean {
  return allTransitions.some((t) => t.from === id || t.to === id);
}

/**
 * Registers `cluster` (just pushed onto `acc.clusters`) as one of the pass's
 * `ClusterDotString` clusters with non-normal members — the ones that become
 * the `projectionCluster` of every line touching them
 * (`svek/ClusterDotString.java:101-105`). Called in cluster-creation order,
 * which is `printInternal`'s parent-before-child print order.
 * `labelWidth`/`labelHeight` are the measured header
 * (`state-composite-cluster.ts`'s `headerWidth`/`headerHeight`);
 * `Cluster.getTitleAndAttributeWidth()` is the `(int)` of the width.
 */
export function recordBorderPointCluster(
  acc: PassAccumulator,
  rankdir: 'TB' | 'LR',
  stateId: string,
  cluster: DotInputCluster,
  portNodeIds: readonly string[],
): void {
  acc.borderPointClusters.push({
    stateId,
    clusterId: cluster.id,
    portNodeIds,
    titleAndAttributeWidth: Math.floor(cluster.labelWidth ?? 0),
    titleAndAttributeHeight: cluster.labelHeight ?? 0,
    rankdir,
  });
}
