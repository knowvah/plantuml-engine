/**
 * The cluster-id counter (`nextClusterId`/`resetClusterCounter`) and the note
 * accumulation (`addScopeNotes`) of the composite svek-pass pipeline -- split
 * out of ./state-composite-pass.ts (500-line file-cap compliance) mirroring
 * that file's OWN established
 * split precedent (state-composite-cluster.ts/state-composite-concurrent
 * .ts/state-composite-autonom.ts/state-composite-pseudo.ts were all split
 * out earlier for the identical reason). `PassAccumulator`/`DiagramCtx` are
 * imported from ./state-composite-pass-types.ts (the shared types leaf),
 * NOT from state-composite-pass.ts itself -- that file imports functions
 * FROM this one (`buildTopLevelPass` calls `addScopeNotes`), so sourcing the
 * types from the same
 * leaf both files already depend on keeps the import graph a one-way DAG
 * (pass-types.ts <- pass-edges.ts <- pass.ts) instead of a cycle.
 * Re-exported from state-composite-pass.ts so every pre-existing importer
 * of `addScopeNotes`/`nextClusterId`/`resetClusterCounter` keeps working
 * unchanged. Edge accumulation is gone: core's `CucaDiagramFileMakerSvek`
 * builds the pass's edges (#334).
 */

import type { DotInputCluster } from '../../core/graph-layout.js';
import type { DiagramCtx, PassAccumulator } from './state-composite-pass-types.js';
import type { NoteSpec } from './state-note-layout.js';

/** `cluster0`, `cluster1`, … — matches the DOT-parity comparator's
 *  `^cluster\d+$` regex (tests/oracle/svek-dot.ts's `parseClusters`), same
 *  numeric-suffix convention as class-dot-graph.ts/description/layout.ts's
 *  cluster id generators (not `s.id`-derived — several composites can share
 *  a display name across nesting scopes). */
let clusterCounter = 0;
/** Exported for `state-composite-cluster.ts`'s `resolveClusterComposite`
 *  (via the state-composite-pass.ts re-export). */
export function nextClusterId(): string {
  const id = `cluster${clusterCounter}`;
  clusterCounter += 1;
  return id;
}

/** Reset the global cluster-id counter — call once per top-level
 *  `layoutState` invocation so ids stay deterministic/reproducible across
 *  renders (no Date.now()/Math.random() in this pipeline, per repo
 *  convention). Concurrency contract: the counter is module-level and not
 *  re-entrant; a layout is synchronous, so two never interleave. */
export function resetClusterCounter(): void {
  clusterCounter = 0;
}

/** Push scope `scopeId`'s note DOT nodes into `acc` -- and, for a cluster's
 *  own scope, into `cluster.nodeIds` too (mirrors `addLocalPseudoNodes`'s
 *  pattern for the same reason: a note declared inside a non-autonom
 *  composite's scope is a member of that cluster's subgraph). Returns their
 *  specs for the caller's own GeoSpec list (dss T3f: a note is a leaf of its
 *  pass, `GroupMakerState.java:125-133`, drawn by `SvekResult.java:82-90`);
 *  empty for a scope with no notes. */
export function addScopeNotes(
  scopeId: string,
  ctx: DiagramCtx,
  acc: PassAccumulator,
  cluster?: DotInputCluster,
): readonly NoteSpec[] {
  const parts = ctx.noteParts.get(scopeId);
  if (parts === undefined) return [];
  acc.nodes.push(...parts.nodes);
  if (cluster !== undefined) for (const n of parts.nodes) cluster.nodeIds.push(n.id);
  return parts.specs;
}
