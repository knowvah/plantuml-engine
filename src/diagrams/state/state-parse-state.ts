/**
 * The state parser's mutable parse state and the shared helpers command implementations call.
 *
 * cms T3: the model is upstream's. `ParseState.diagram` is the `StateDiagram` (`StateDiagram.ts`) every command builds
 * through: its quark namespace resolves names (`CucaDiagram#quarkInContext`), its group stack is the open composite
 * (`gotoGroup`/`endGroup`), its `cpt1` is the creation counter and its `cpt2` names concurrent regions. What the
 * diagram does not model yet lives in two transitional side tables, each removed by a later cms task: the `State`
 * record per entity (`stateOf`, the attributes T7a moves onto the entity) and the transitions filed per composite
 * (`transitionsOf`, the per-scope record T4 replaces, decisions.md D5). `state-ast-from-diagram.ts` projects the
 * finished diagram onto the `StateDiagramAST` layout reads (D3).
 *
 * Split out of `parser.ts` so `state-commands.ts` (the COMMANDS dispatch table) can import these without an import
 * cycle; name resolution lives in `state-parse-resolve.ts`.
 */

import type { Entity } from '../../core/abel/Entity.js';
import type { Link } from '../../core/abel/Link.js';
import { GroupType } from '../../core/abel/GroupType.js';
import type { State, StateKind, StateDiagramAST, StateNote, Transition } from './ast.js';
import type { StateDiagram } from './StateDiagram.js';
import type { PendingNote } from './state-notes.js';
import type { PendingJson } from './state-json-commands.js';
import type { TransitionLabelState } from './state-node-style.js';

/**
 * Mirrors upstream `net.sourceforge.plantuml.command.ParserPass` (`ONE`, `TWO`, `THREE`). Upstream runs the ENTIRE
 * source three times against ONE persistent entity/group tree (`StateDiagram#getRequiredPass`, `StateDiagram.java:
 * 65-68`): pass ONE creates every declaration; pass TWO runs transitions (`CommandLinkStateCommon`, TWO-only) and
 * `note on link`; pass THREE runs attached notes (`CommandFactoryNoteOnEntity`, THREE-only), so an attached note's
 * entity is created after every link of the document (dss T3f).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/StateDiagram.java:65-68
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandLinkStateCommon.java#isEligibleFor
 */
export type Pass = 'one' | 'two' | 'three';

export { PSEUDOSTATE, stereogroupKind, pseudoKindForId, compoundHistoryKind } from './state-pseudokind.js';

export function makeState(
  id: string,
  display: string,
  kind: StateKind,
  opts?: {
    color?: string;
    lineColor?: string;
    stereotype?: string;
    stereogroup?: string;
    container?: 'frame';
    autoPhantom?: true;
    tags?: string[];
    url?: string;
  },
): State {
  return {
    id,
    display,
    kind,
    children: [],
    concurrentRegions: [],
    transitions: [],
    ...(opts?.color !== undefined ? { color: opts.color } : {}),
    ...(opts?.lineColor !== undefined ? { lineColor: opts.lineColor } : {}),
    ...(opts?.stereotype !== undefined ? { stereotype: opts.stereotype } : {}),
    ...(opts?.stereogroup !== undefined ? { stereogroup: opts.stereogroup } : {}),
    ...(opts?.container !== undefined ? { container: opts.container } : {}),
    ...(opts?.autoPhantom !== undefined ? { autoPhantom: opts.autoPhantom } : {}),
    ...(opts?.tags !== undefined ? { tags: opts.tags } : {}),
    ...(opts?.url !== undefined ? { url: opts.url } : {}),
  };
}

export interface ParseState {
  /** The upstream model (cms D2): one per `parseState` call, never module-scoped. */
  readonly diagram: StateDiagram;
  /**
   * Transitional (cms T3, removed by T7a): the `State` record of each entity the commands created, holding the
   * attributes the entity does not carry yet. The projection reads it; the structure comes from the diagram.
   */
  readonly stateOf: Map<Entity, State>;
  /**
   * Transitional (cms D3): the `Transition` record of each kept core `Link` (`state-link-add.ts`), the attributes
   * layout reads. The scope a link files under is `StateDiagram#getLinkScope` (D5).
   */
  readonly transitionOf: Map<Link, Transition>;
  /** cms T8: the `StateNote` record of each NOTE leaf (`state-note-entities.ts`), the attributes layout reads. */
  readonly noteOf: Map<Entity, StateNote>;
  /** Diagram-level AST: `notes`/`hideEmptyDescription`/`rankdir`/annotations/sprites are written here directly. */
  ast: StateDiagramAST;
  /** Non-null while inside a multi-line note block. Reset at the start of each pass (a walk position). */
  pendingNote: PendingNote | null;
  /** Non-null while inside a `json Name { ... }` multi-line body (same reset discipline). */
  pendingJson: PendingJson | null;
  /**
   * The most recently created entity's id, state OR note (upstream `CucaDiagram#lastEntity`), read by a `note <pos>`
   * line with no `of <State>`. Reset at the start of every pass (`CucaDiagram#startingPass`, `CucaDiagram.java:
   * 160-166`; the diagram's own `setLastEntity`, `:213-215`). It stays a name until notes are entities (T8).
   */
  lastEntity: string | null;
  /** Upstream's EXECUTION_ERROR refusal point (`PSystemCommandFactory.java:180-186`), read by `dispatchCommand`. */
  executionError: string | undefined;
  /** The failed result's `getScore()` beside {@link executionError} (`PSystemCommandFactory.java:183`); 0 if unset. */
  executionErrorScore?: number;
  /** snl D1: the node-style branch's skinparam value, clock and leaf count (`state-node-style.ts`). */
  transitionLabels: TransitionLabelState;
}

/**
 * Consume and return the next creation tick: the diagram's own `cpt1` (cms D6), which every entity and link built
 * through core ticks too, so records still created the old way share its sequence (core
 * `CucaDiagram#getUniqueSequenceValue`, upstream `CucaDiagram.java:741-743`).
 */
export function nextCreationIndex(ps: ParseState): number {
  return ps.diagram.getUniqueSequenceValue();
}

/** Composite key of a `[*]` pseudostate's tick in `StateDiagramAST.pseudoCreationIndex` (ast.ts). */
export function pseudoTickKey(scopeId: string, which: 'start' | 'end'): string {
  return `${scopeId}::${which}`;
}

/** What separates a composite's id from its region number in a scope id. */
export const CONCURRENT_SCOPE_MARK = '::CONC';

/**
 * Scope id of a concurrent region's content: region 0 (before the first separator) keeps the owner's id; region `n`
 * (upstream's `n`-th `CONCURRENT_STATE` group inside the owner, darime-88-moda428's `S.CONC1.a`) gets this suffix.
 * `regionNumber` is the owner-local 1-based index, `State.concurrentRegions[regionNumber - 1]`.
 */
export function concurrentRegionScopeId(ownerId: string, regionNumber: number): string {
  return `${ownerId}${CONCURRENT_SCOPE_MARK}${regionNumber}`;
}

/** True for a `StateDiagram#concurrentState` region group. @see StateDiagram.java:204 */
export function isConcurrentRegion(group: Entity): boolean {
  return group.isGroup() && group.getGroupType() === GroupType.CONCURRENT_STATE;
}

/** The group whose scope a line inside `group` belongs to: a concurrent region's composite, else `group` itself. */
export function ownerGroup(group: Entity): Entity {
  return isConcurrentRegion(group) ? (group.getParentContainer() as Entity) : group;
}

/** The owner-local 1-based number of a concurrent region among its composite's regions, in quark order. */
export function regionNumberOf(region: Entity): number {
  const owner = region.getParentContainer() as Entity;
  const regions = owner
    .getQuark()
    .getChildren()
    .map((q) => q.getData())
    .filter((e): e is Entity => e !== undefined && isConcurrentRegion(e));
  return regions.indexOf(region) + 1;
}

/** A group's scope id: `''` for root, the composite's name, or {@link concurrentRegionScopeId} for a region. */
export function scopeIdOf(group: Entity): string {
  if (group.isRoot()) return '';
  if (!isConcurrentRegion(group)) return group.getName();
  return concurrentRegionScopeId(scopeIdOf(ownerGroup(group)), regionNumberOf(group));
}

/** The current group's scope id (region-aware), where a note or a `[*]` tick declared now belongs. */
export function noteScopeId(ps: ParseState): string {
  return scopeIdOf(ps.diagram.getCurrentGroup());
}

/** The composite record whose scope is open now, or `null` at root. */
export function currentOwner(ps: ParseState): State | null {
  const group = ownerGroup(ps.diagram.getCurrentGroup());
  return group.isRoot() ? null : (ps.stateOf.get(group) ?? null);
}

/** What {@link transitionsInScope} reads: the link records. */
export interface TransitionTables {
  readonly transitionOf: ReadonlyMap<Link, Transition>;
}

/**
 * The transitions filed under `scope` (a composite, or root), in add order: each kept link with a transition record
 * (a note's link has none) whose recorded scope (`StateDiagram#getLinkScope`, D5) belongs to it.
 */
export function transitionsInScope(diagram: StateDiagram, tables: TransitionTables, scope: Entity): Transition[] {
  const result: Transition[] = [];
  for (const link of diagram.getLinks()) {
    const t = tables.transitionOf.get(link);
    if (t !== undefined && ownerGroup(diagram.getLinkScope(link)) === scope) result.push(t);
  }
  return result;
}

/**
 * Append a description/body line to a state: `entity.getBodier().addFieldOrMethod(text)` (`CommandAddField`,
 * `CommandCreateState`'s ADDFIELD, cms T7b), once per `State : text` line. The record keeps the line as written too:
 * `BodierSimple` splits it at each newline (`BodierSimple.java:61-66`), and layout reads the written lines.
 */
export function addDescriptionLine(state: State, text: string): void {
  state.entity?.getBodier().addFieldOrMethod(text);
  (state.description ??= []).push(text);
}
