/**
 * Name resolution for the state parser, through the diagram (cms T3). Each entry point mirrors the command whose
 * action it is: `endpointEntity` is `CommandLinkStateCommon#getEntity`/`getEntityStart`/`getEntityEnd`, `declareState`
 * is `CommandCreateState` (a leaf) and `declareGroup` is `CommandCreatePackageState` (a composite opener),
 * `resolveDescriptionTarget` is `CommandAddField`. Names resolve with `CucaDiagram#quarkInContext`, entities come
 * from `reallyCreateLeaf`/`gotoGroup`, and each entity's `State` record (the attributes the entity does not carry
 * yet, `ParseState.stateOf`) is bound here. The core methods it calls are `CucaDiagram.java:220-288` upstream.
 */

import type { Entity } from '../../core/abel/Entity.js';
import { isNormal } from '../../core/abel/EntityPosition.js';
import { GroupType } from '../../core/abel/GroupType.js';
import { LeafType } from '../../core/abel/LeafType.js';
import { DiagramRefusal } from '../../core/error/error-diagrams.js';
import { Display } from '../../core/klimt/creole/Display.js';
import type { Quark } from '../../core/plasma/Quark.js';
import type { State, StateKind } from './ast.js';
import {
  type ParseState,
  type Pass,
  PSEUDOSTATE,
  pseudoKindForId,
  compoundHistoryKind,
  makeState,
} from './state-parse-state.js';
import { stripSyncBarEquals } from './state-transitions.js';
import { applyFrameAttributes, applyGroupAttributes, applyLeafAttributes } from './state-entity-attributes.js';
import { FRAME } from '../../core/decoration/symbol/USymbols.js';

/** The leaf type each record kind is created with (`Stereogroup#getLeafType`, `Stereogroup.java:114-136`, and the
 *  commands' own types: `CommandLinkStateCommon.java` SYNCHRO_BAR/STATE_TRANSITION_LABEL, `CommandCreateJson` JSON). */
const LEAF_TYPE_OF_KIND: Readonly<Record<StateKind, LeafType>> = {
  normal: LeafType.STATE,
  initial: LeafType.CIRCLE_START,
  final: LeafType.CIRCLE_END,
  junction: LeafType.JUNCTION,
  history: LeafType.PSEUDO_STATE,
  deepHistory: LeafType.DEEP_HISTORY,
  fork: LeafType.STATE_FORK_JOIN,
  join: LeafType.STATE_FORK_JOIN,
  choice: LeafType.STATE_CHOICE,
  syncBar: LeafType.SYNCHRO_BAR,
  json: LeafType.JSON,
  transitionLabel: LeafType.STATE_TRANSITION_LABEL,
};

function refuse(message: string): never {
  throw new DiagramRefusal(message, undefined, 'state');
}

/** Binds a record to its entity both ways: the side table and the `State.entity` back-pointer (cms D3). */
function bindRecord(ps: ParseState, entity: Entity, record: State): void {
  ps.stateOf.set(entity, record);
  record.entity = entity;
}

/** `reallyCreateLeaf` on `quark` (`CucaDiagram.java:220-244`), binding `record` to the new entity. */
export function createLeafFor(ps: ParseState, quark: Quark<Entity>, record: State): Entity {
  const display = Display.getWithNewlines(ps.diagram.getPragma(), record.display);
  const entity = ps.diagram.reallyCreateLeaf(undefined, quark, display, LEAF_TYPE_OF_KIND[record.kind], undefined);
  bindRecord(ps, entity, record);
  return entity;
}

/** The record of an entity the diagram made on its own (`ensureParentState`, `getHistorical`'s group). */
function recordOf(ps: ParseState, entity: Entity, kind: StateKind = 'normal'): State {
  let record = ps.stateOf.get(entity);
  if (record === undefined) {
    record = makeState(entity.getName(), entity.getName(), kind);
    bindRecord(ps, entity, record);
  }
  return record;
}

/** Records for the groups `StateDiagram#ensureParentState` just made above `quark`. @see StateDiagram.java:268-280 */
function ensureParentState(ps: ParseState, quark: Quark<Entity>): void {
  ps.diagram.ensureParentState(undefined, quark);
  for (let q = quark.getParent(); q !== undefined && !q.isRoot(); q = q.getParent()) {
    const data = q.getData();
    if (data !== undefined) recordOf(ps, data);
  }
}

/**
 * `getHistorical`/`getDeepHistory`, both overloads, binding records to what they created (`StateDiagram.java:
 * 125-192`). The one-argument forms name the leaf after the CURRENT group (`*historical*` + its name).
 */
function historyEntity(ps: ParseState, kind: 'history' | 'deepHistory', idShort?: string): Entity {
  const entity =
    kind === 'history' ? ps.diagram.getHistorical(undefined, idShort) : ps.diagram.getDeepHistory(undefined, idShort);
  const parent = entity.getParentContainer();
  if (idShort !== undefined && parent !== undefined) recordOf(ps, parent);
  const created = !ps.stateOf.has(entity);
  const record = recordOf(ps, entity, kind);
  if (created) ps.lastEntity = record.id;
  return entity;
}

/** The record behind an existing entity reached by a transition endpoint. */
function existingRecord(ps: ParseState, entity: Entity): State | undefined {
  return ps.stateOf.get(entity);
}

/** `quarkInContext(true, cleanId(code))` (`CucaDiagram.java:246-248`). */
function quarkOf(ps: ParseState, code: string): Quark<Entity> {
  return ps.diagram.quarkInContext(true, ps.diagram.cleanId(code) as string);
}

/**
 * `CommandLinkStateCommon#getEntityStart`/`getEntityEnd`/`getEntity`, in upstream's branch order: a transition
 * endpoint's entity. `isFrom` picks `getStart` or `getEnd` for `[*]` (leaves with no `State` record); a `note as N`
 * alias is its NOTE leaf (cms T8).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandLinkStateCommon.java#getEntity
 */
export function endpointEntity(ps: ParseState, id: string, isFrom: boolean, kind: StateKind = 'normal'): Entity {
  // #lizard forgives -- CCN 14: `getEntityStart`/`getEntityEnd`/`getEntity`'s own branch chain
  // (CommandLinkStateCommon.java), in upstream order; do-not-refactor-while-porting.
  if (id === PSEUDOSTATE) return isFrom ? ps.diagram.getStart(undefined) : ps.diagram.getEnd(undefined);

  const pseudoKind = pseudoKindForId(id);
  if (pseudoKind === 'history' || pseudoKind === 'deepHistory') return historyEntity(ps, pseudoKind);
  const compound = compoundHistoryKind(id);
  if (compound !== undefined) return historyEntity(ps, compound.kind as 'history' | 'deepHistory', compound.idShort);

  if (pseudoKind === 'syncBar') return syncBar(ps, stripSyncBarEquals(id));

  const current = ps.diagram.getCurrentGroup();
  if (current.getName() === id) return current;

  const quark = quarkOf(ps, id);
  if (!ps.diagram.checkConcurrentStateOk(quark)) refuse(`The state ${id} cannot be used here.`);
  const data = quark.getData();
  if (data !== undefined) return data;
  if (quark.getParent()?.getData() === undefined) refuse(`The state ${id} cannot be used here.`);

  const record = makeState(quark.getName(), quark.getName(), kind);
  ps.lastEntity = record.id;
  return createLeafFor(ps, quark, record);
}

/** `getEntity`'s `=name=` branch: the stripped name, a SYNCHRO_BAR leaf. @see CommandLinkStateCommon.java#getEntity */
function syncBar(ps: ParseState, code: string): Entity {
  const quark = quarkOf(ps, code);
  const data = quark.getData();
  if (data !== undefined) return data;
  const record = makeState(quark.getName(), quark.getName(), 'syncBar');
  ps.lastEntity = record.id;
  return createLeafFor(ps, quark, record);
}

/**
 * Apply a declaration's content onto the canonical record, on pass ONE only (`CommandCreateState`'s
 * `if (currentPass == ParserPass.ONE)` guard). A defaulted display (no `as`, `display === id`) is the quark's own
 * name (`CommandCreateState.java:181-183`), so `state B.A.X` shows `X`.
 */
function applyDeclaredContent(target: State, source: State, pass: Pass): void {
  if (pass !== 'one') return;
  target.display = source.display === source.id ? target.id : source.display;
  target.kind = source.kind;
  if (source.color !== undefined) target.color = source.color;
  if (source.stereotype !== undefined) target.stereotype = source.stereotype;
  if (source.stereogroup !== undefined) target.stereogroup = source.stereogroup;
  // stdd T3d: `CommandCreateState.java` / `CommandCreatePackageState.java:181-186` `addUrl` when the line has one.
  if (source.url !== undefined) target.url = source.url;
  // `container` and `tags` are the entity's (`USymbols.FRAME`, `Entity#stereotags`), projected (cms T7a).
}

/**
 * The record a fresh entity of a declaration gets: the declaration's own record when its id is the quark's name
 * (an undotted id), else a fresh record named after the quark with the declaration's content applied.
 */
function freshRecord(source: State, quark: Quark<Entity>, pass: Pass): State {
  if (source.id === quark.getName()) return source;
  const record = makeState(quark.getName(), quark.getName(), 'normal');
  applyDeclaredContent(record, source, pass);
  return record;
}

/**
 * `CommandCreateState#executeArg`: resolve, check the concurrent region, create the leaf or reuse the entity
 * (`setLastEntity`), `ensureParentState`, then the pass-ONE content. Returns the canonical record.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandCreateState.java#executeArg
 */
export function declareState(ps: ParseState, state: State, pass: Pass): State {
  const quark = quarkOf(ps, state.id);
  if (!ps.diagram.checkConcurrentStateOk(quark))
    refuse(`The state ${state.id} has been created in a concurrent state : it cannot be used here.`);
  const data = quark.getData();
  const display = state.display === state.id ? quark.getName() : state.display;
  let record: State;
  let entity: Entity;
  if (data === undefined) {
    record = freshRecord(state, quark, pass);
    entity = createLeafFor(ps, quark, record);
  } else {
    ps.diagram.setLastEntity(data);
    entity = data;
    record = recordOf(ps, data);
    applyDeclaredContent(record, state, pass);
  }
  ensureParentState(ps, quark);
  if (pass === 'one') {
    applyLeafAttributes(ps, entity, state, display);
    checkBorderPointPlacement(ps, entity);
  }
  ps.lastEntity = record.id;
  return record;
}

/** `CommandExecutionResult.error(...)`'s message for a border point outside a composite. */
const BORDER_POINT_AT_ROOT = 'You cannot use this stereotype here';

/**
 * A border point (`<<entryPoint>>`, `<<exitPoint>>`, a pin, an expansion) declared at the root is the command's
 * execution error, score 0 (`CommandExecutionResult.java:89-91`); a colour error raised first keeps its own.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandCreateState.java:236-238
 */
function checkBorderPointPlacement(ps: ParseState, entity: Entity): void {
  if (ps.executionError !== undefined) return;
  if (entity.getParentContainer()?.isRoot() === true && !isNormal(entity.getEntityPosition())) {
    ps.executionError = BORDER_POINT_AT_ROOT;
    ps.executionErrorScore = 0;
  }
}

/** What a `frame X {` line adds over a composite opener: `CommandCreatePackage2`'s optional stereotype. */
export interface FrameDeclaration {
  readonly stereotype: string | undefined;
}

/**
 * `CommandCreatePackageState#executeArg`: `quarkInContext(true, idShort)` (no `cleanId`), then `gotoGroup(…, STATE)`,
 * which creates the group or mutes an existing leaf into one, then the attributes on every pass. A `frame` is
 * `CommandCreatePackage2`: `quarkInContext(true, cleanId(idShort))` and `gotoGroup(…, PACKAGE, USymbols.FRAME)`.
 * `lastEntity` is untouched (`gotoGroup` never sets it).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandCreatePackageState.java#executeArg
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandCreatePackage2.java#executeArg
 */
export function declareGroup(ps: ParseState, state: State, pass: Pass, frame?: FrameDeclaration): State {
  const quark = frame === undefined ? ps.diagram.quarkInContext(true, state.id) : quarkOf(ps, state.id);
  const existing = quark.getData();
  const explicitDisplay = state.display !== state.id;
  const display = Display.getWithNewlines(ps.diagram.getPragma(), explicitDisplay ? state.display : quark.getName());
  if (frame === undefined) ps.diagram.gotoGroup(undefined, quark, display, GroupType.STATE);
  else ps.diagram.gotoGroup(undefined, quark, display, GroupType.PACKAGE, FRAME);
  const group = ps.diagram.getCurrentGroup();
  if (frame === undefined) applyGroupAttributes(ps, group, state, explicitDisplay);
  else applyFrameAttributes(ps, group, state, frame.stereotype);
  let record: State;
  if (existing === undefined) {
    record = freshRecord(state, quark, pass);
    bindRecord(ps, group, record);
  } else {
    record = recordOf(ps, group);
    applyDeclaredContent(record, state, pass);
  }
  return record;
}

/**
 * `CommandAddField#executeArg`: the current group when the code is its name, else `quarkInContext`, creating a STATE
 * leaf when the quark has no entity.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandAddField.java#executeArg
 */
export function resolveDescriptionTarget(ps: ParseState, code: string): State | undefined {
  const current = ps.diagram.getCurrentGroup();
  if (current.getName() === code) return existingRecord(ps, current);
  const quark = quarkOf(ps, code);
  const data = quark.getData();
  if (data !== undefined) return existingRecord(ps, data);
  const record = makeState(quark.getName(), quark.getName(), 'normal');
  createLeafFor(ps, quark, record);
  ps.lastEntity = record.id;
  return record;
}
