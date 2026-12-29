/**
 * Note-on-entity DOT node + connector-edge construction for state diagrams
 * (mission A4 Phase L iter 9) — shared by the composite (state-composite-pass.ts)
 * DOT builder and the core svek driver's note edges. A `StateDiagramAST`'s
 * `notes` array is diagram-wide (no State-tree membership of its own), so
 * this module is factored out of both consumers rather than duplicated —
 * unlike class/state's D1 duplication (which is about NOT sharing across
 * diagram TYPES), this is sharing within state's own two DOT-building paths.
 *
 * Upstream's `EntityImageNote`/`Cluster` note handling has no diagram-type
 * branch. Two things state adds to it here:
 *  (1) placement is PER SCOPE (`StateNote.scopeId`) — a state diagram's
 *      notes route into whichever svek pass owns their declaring scope,
 *      unlike class's single flat pass.
 *  (2) note-position rotation under `left to right direction`
 *      (`Position.withRankdir`, utils/Position.java:49-66): RIGHT->BOTTOM,
 *      LEFT->TOP, BOTTOM->RIGHT, TOP->LEFT.
 *
 * `Entity.isAutarkic` (abel/Entity.java:706-708) iterates
 * `this.diagram.getLinks()` unconditionally, and a note-to-host `Link` is one
 * of them: `classifyDiagram` takes the notes (dss T3f).
 *
 * The leaf and its link (dashed, `LinkArg.noDisplay`, no arrowheads) are made by core `CommandFactoryNoteOnEntity`.
 * A freestanding one is made by core `CommandFactoryNote`. The note's image is core's `EntityImageNote`
 * (`GeneralImageBuilder.java:167-168`), which sizes it, draws it and takes its one link as its notch (#304): this
 * module only says which pass a note is a node of and which link it brings.
 */

import type { NotePosition, StateNote } from './ast.js';
import type { StateNodeGeo } from './state-geo-types.js';
import { NOTE_EDGE_ID_PREFIX } from './state-endpoint-ids.js';

/** `Position.withRankdir` (utils/Position.java:49-66) — under `left to right
 *  direction`, a note position rotates 90 degrees. No fixture in this
 *  corpus's note set uses LR, but `ctx.rankdir` is free to read at every
 *  call site, so this is ported alongside the base mechanism rather than
 *  deferred. */
function rotateForRankdir(position: NotePosition, rankdir: 'TB' | 'LR'): NotePosition {
  if (rankdir === 'TB') return position;
  const ROTATE: Record<NotePosition, NotePosition> = { right: 'bottom', left: 'top', bottom: 'right', top: 'left' };
  return ROTATE[position];
}

/** Edge direction + minlen per (rotated) note position — Svek note-on-entity
 *  (verified against the oracle on fatupo-62-bemu777/xodazu-26-cube992/gedude-95-
 *  subi666: right/left/bottom all match exactly). */
const NOTE_EDGE: Record<NotePosition, { fromNote: boolean; minLen: number }> = {
  left: { fromNote: true, minLen: 0 },
  right: { fromNote: false, minLen: 0 },
  top: { fromNote: true, minLen: 1 },
  bottom: { fromNote: false, minLen: 1 },
};

/** An attached note's not-yet-resolved connector edge — `target` is
 *  the RAW host id (a composite target may need `resolveEndpoint` at the
 *  caller, e.g. redirected to a `zaent` anchor); `noteId`/`target` are
 *  resolved against whichever pass's node set actually contains them (see
 *  state-composite-pass.ts's orphan-sweep wiring — same opportunistic,
 *  try-at-every-pass model iter 6 already established for regular
 *  transitions, since a note-to-host `Link` is, upstream, indistinguishable
 *  from any other `Link` for pass-attachment purposes). */
export interface NoteEdgeCandidate {
  id: string;
  noteId: string;
  target: string;
  fromNote: boolean;
  minLen: number;
  /** The note's `GMN<n>` quark name (`CommandFactoryNoteOnEntity.java:327`), in the line's id. */
  gmnName: string;
  /** The `Link` ctor's tick, right after the note's (`Link.java:135`). */
  creationIndex?: number;
}

/** A note's place in a pass's `GeoSpec` tree: upstream's note is a leaf like any
 *  other (`GroupMakerState.java:125-133` hands `group.leafs()` to the pass), and
 *  `SvekResult.java:82-90` draws every node of that pass. */
export interface NoteSpec {
  kind: 'note';
  id: string;
  creationIndex?: number;
}

export interface ScopeNoteParts {
  nodes: { id: string }[];
  candidates: NoteEdgeCandidate[];
  specs: NoteSpec[];
}

/** `diagram.getUniqueSequence("GMN")`'s prefix (`CommandFactoryNoteOnEntity.java:327`). */
const GMN_PREFIX = 'GMN';

function noteSpecOf(note: StateNote): NoteSpec {
  return {
    kind: 'note',
    id: note.id,
    ...(note.creationIndex !== undefined ? { creationIndex: note.creationIndex } : {}),
  };
}

function partitionByScope(notes: readonly StateNote[]): Map<string, StateNote[]> {
  const byScope = new Map<string, StateNote[]>();
  for (const note of notes) {
    const list = byScope.get(note.scopeId);
    if (list === undefined) byScope.set(note.scopeId, [note]);
    else list.push(note);
  }
  return byScope;
}

/** One scope's notes -> DOT nodes + connector-edge candidates (a freestanding
 *  note contributes a node only, no candidate). Each note is its own node and
 *  its own `Link`: `CommandFactoryNoteOnEntity.java:328-360` creates both per
 *  command, whatever else targets the same host and side. */
function buildScopeParts(scopeNotes: readonly StateNote[], rankdir: 'TB' | 'LR'): ScopeNoteParts {
  const nodes: { id: string }[] = [];
  const candidates: NoteEdgeCandidate[] = [];
  const specs: NoteSpec[] = [];
  for (const note of scopeNotes) {
    // The node's size is its image's, which core builds (`EntityImageNote`, `GeneralImageBuilder.java:167-168`).
    nodes.push({ id: note.id });
    specs.push(noteSpecOf(note));
    if (note.target === undefined || note.position === undefined) continue; // freestanding — no connector
    const dir = NOTE_EDGE[rotateForRankdir(note.position, rankdir)];
    candidates.push({
      id: `${NOTE_EDGE_ID_PREFIX}${note.id}`,
      noteId: note.id,
      target: note.target,
      fromNote: dir.fromNote,
      minLen: dir.minLen,
      gmnName: `${GMN_PREFIX}${(note.creationIndex ?? 1) - 1}`,
      ...(note.creationIndex !== undefined ? { creationIndex: note.creationIndex + 1 } : {}),
    });
  }
  return { nodes, candidates, specs };
}

/**
 * Build every scope's note DOT nodes + connector-edge candidates in one pass
 * over `notes`, grouped by `scopeId` (see this module's doc). Empty for a
 * scope with no notes (`.get(scopeId)` returns `undefined` — callers treat
 * that as "nothing to add", same convention as `ClassifyResult.kindOf`).
 */
export function buildNoteGraphPartsByScope(
  notes: readonly StateNote[],
  rankdir: 'TB' | 'LR',
): Map<string, ScopeNoteParts> {
  const byScope = partitionByScope(notes);
  const out = new Map<string, ScopeNoteParts>();
  for (const [scopeId, scopeNotes] of byScope) {
    out.set(scopeId, buildScopeParts(scopeNotes, rankdir));
  }
  return out;
}

/** Minimal structural shape a pass accumulator must satisfy for the sweep
 *  below — deliberately NOT `PassAccumulator` (state-composite-pass.ts) to
 *  avoid a value-level import back into that module; any accumulator whose
 *  `nodes`/`edges` are structurally compatible (both flat and composite
 *  paths' real accumulators are) works here. */
export interface NoteEdgeSweepTarget {
  nodes: readonly { id: string }[];
  edges: { id: string; from: string; to: string; attributes?: { minLen?: number } }[];
  /** The candidates this pass attached: the join of each note link to its core line (`state-svek-composite.ts`). */
  noteLinks?: NoteEdgeCandidate[];
}

/**
 * Attempt every not-yet-consumed note-edge candidate against THIS pass's own
 * node set, resolving the host id via `resolveTarget` (the caller's
 * `resolveEndpoint`, e.g. redirecting a cluster composite to its zaent
 * anchor) — mirrors the former `sweepOrphanEdges`'s (retired by #334)
 * opportunistic per-pass attach model 1:1 (same upstream mechanism: a note's
 * `Link` is attempted at every `GraphvizImageBuilder#buildImage` pass and
 * silently dropped where an endpoint has no `SvekNode`). A candidate's OWN
 * note node exists in exactly one pass (fixed at note-node build time), so
 * this can only ever succeed at that one pass, regardless of call order.
 */
export function sweepOrphanNoteEdges(
  acc: NoteEdgeSweepTarget,
  pool: readonly NoteEdgeCandidate[],
  consumed: Set<NoteEdgeCandidate>,
  resolveTarget: (id: string) => string,
): void {
  const nodeIds = new Set(acc.nodes.map((n) => n.id));
  for (const cand of pool) {
    if (consumed.has(cand)) continue;
    if (!nodeIds.has(cand.noteId)) continue;
    const hostId = resolveTarget(cand.target);
    if (!nodeIds.has(hostId)) continue;
    acc.edges.push({
      id: cand.id,
      from: cand.fromNote ? cand.noteId : hostId,
      to: cand.fromNote ? hostId : cand.noteId,
      attributes: { minLen: cand.minLen },
    });
    (acc.noteLinks ??= []).push(cand);
    consumed.add(cand);
  }
}

/** One note spec as a `StateNodeGeo`, at the box its pass gave its node; `undefined` when the pass laid out none. */
export function materializeNoteSpec(
  spec: NoteSpec,
  posMap: ReadonlyMap<string, { x: number; y: number; width: number; height: number }>,
): StateNodeGeo | undefined {
  const pos = posMap.get(spec.id);
  if (pos === undefined) return undefined;
  return {
    id: spec.id,
    kind: 'note',
    display: '',
    x: pos.x,
    y: pos.y,
    width: pos.width,
    height: pos.height,
    children: [],
    // Its image is core's, so the pass's own ink walk measures it (`layout-ink-extent.ts#addNodeInk`).
    coreLeaf: true,
    ...(spec.creationIndex !== undefined ? { creationIndex: spec.creationIndex } : {}),
  };
}
