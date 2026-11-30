/**
 * stdd T5a: `hide X` / `hide <<x>>` on a laid-out geometry. Upstream lays a hidden entity out like any other
 * (`GraphvizImageBuilder` skips only removed ones) and numbers it, then `SvekResult.java:85,98` draw the node and every
 * hidden link through `UHidden`, which emits nothing but a link's `UComment` (`AbstractUGraphic.java:128-141`).
 *
 * cms T5: which nodes and links are hidden is the core model's answer (`state-directives.ts`: each entity's
 * `isHidden`, each transition link's `isHidden`); this file only carries those answers onto the geometry. A note's
 * link has no transition record, so it is marked through its two ends, the note and its host, whose hidden flags
 * are the link's ends' own.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekResult.java:85,98
 */
import type { StateGeometry, StateNodeGeo, TransitionGeo } from './state-geo-types.js';

/** What the core model says is hidden: entity ids and transition-link ticks. */
export interface HiddenSets {
  readonly ids: ReadonlySet<string>;
  readonly linkTicks: ReadonlySet<number>;
}

function isHiddenTransition(t: TransitionGeo, hidden: HiddenSets): boolean {
  if (t.creationIndex !== undefined && hidden.linkTicks.has(t.creationIndex)) return true;
  return t.noteLinkId !== undefined && (hidden.ids.has(t.from) || hidden.ids.has(t.to));
}

function markTransition(t: TransitionGeo, hidden: HiddenSets): TransitionGeo {
  return isHiddenTransition(t, hidden) ? { ...t, hidden: true } : t;
}

function markNode(n: StateNodeGeo, hidden: HiddenSets): StateNodeGeo {
  const children = n.children.map((c) => markNode(c, hidden));
  const transitions = n.transitions.map((t) => markTransition(t, hidden));
  const regions = n.concurrentRegions?.map((r) => ({
    ...r,
    children: r.children.map((c) => markNode(c, hidden)),
    transitions: r.transitions.map((t) => markTransition(t, hidden)),
  }));
  return {
    ...n,
    children,
    transitions,
    ...(regions !== undefined ? { concurrentRegions: regions } : {}),
    ...(hidden.ids.has(n.id) ? { hidden: true as const } : {}),
  };
}

/** The geometry with `hidden` set on every hidden node and every hidden link. */
export function applyHiddenFlags(geo: StateGeometry, hidden: HiddenSets): StateGeometry {
  if (hidden.ids.size === 0 && hidden.linkTicks.size === 0) return geo;
  return {
    ...geo,
    states: geo.states.map((n) => markNode(n, hidden)),
    transitions: geo.transitions.map((t) => markTransition(t, hidden)),
  };
}
