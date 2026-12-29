/**
 * The records the state commands leave for layout (clst D4): the written tokens `StateDiagramAST` still carries and the
 * core `Entity` and `Link` do not give back, because they hold the parsed form (`Display`, `Colors`, `Stereotype`,
 * `Url`). A command writes its record as its last step; `state-ast-from-diagram.ts` reads them.
 *
 * PORT-ONLY, retires with the projection, which #303 and #304 left in place: when layout reads the entities, this file
 * goes and nothing else in the commands changes.
 */
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { Link } from '../../core/abel/Link.js';
import { type Clock, DEFAULT_CLOCK } from '../../core/clock.js';
import type { Stereogroup } from '../../core/stereo/Stereogroup.js';
import type { State, StateKind, StateNote, Transition } from './ast.js';

/** What layout reads and the entity does not give back (D4). */
export interface StateRecords {
  /** The attributes of each state entity. A `[*]` leaf has none, which is how the projection knows it. */
  readonly stateOf: Map<Entity, State>;
  /** The attributes of each link the diagram kept. */
  readonly transitionOf: Map<Link, Transition>;
  /** The attributes of each NOTE leaf. */
  readonly noteOf: Map<Entity, StateNote>;
  /** The injected clock standing in for `System.currentTimeMillis()` (snl D1, `CommandLinkStateCommon.java:394`). */
  clock: Clock;
  /** Transition-label leaves made so far: the id's millis are `clock.nowMillis()` plus this count (snl D1). */
  transitionLabels: number;
}

export function createStateRecords(): StateRecords {
  return {
    stateOf: new Map(),
    transitionOf: new Map(),
    noteOf: new Map(),
    clock: DEFAULT_CLOCK,
    transitionLabels: 0,
  };
}

/** The attributes a record may start with. */
type StateAttributes = Pick<
  State,
  'color' | 'lineColor' | 'stereotype' | 'stereogroup' | 'container' | 'autoPhantom' | 'tags'
>;

export function makeState(id: string, display: string, kind: StateKind, attributes?: StateAttributes): State {
  return { id, display, kind, children: [], concurrentRegions: [], transitions: [], ...attributes };
}

/** The kind of a leaf the diagram or a link command made, from its type; a declaration names its own. */
const KIND_OF_LEAF_TYPE: ReadonlyMap<LeafType, StateKind> = new Map<LeafType, StateKind>([
  [LeafType.PSEUDO_STATE, 'history'],
  [LeafType.DEEP_HISTORY, 'deepHistory'],
  [LeafType.SYNCHRO_BAR, 'syncBar'],
  [LeafType.JSON, 'json'],
  [LeafType.MAP, 'map'],
  [LeafType.STATE_TRANSITION_LABEL, 'transitionLabel'],
]);

/** The kind of an entity no declaration recorded: a group is a composite, else {@link KIND_OF_LEAF_TYPE}. */
export function kindOfEntity(entity: Entity): StateKind {
  if (entity.isGroup()) return 'normal';
  return KIND_OF_LEAF_TYPE.get(entity.getLeafType() as LeafType) ?? 'normal';
}

/** The record of `entity`, made on the first ask with `kind`. Its id is the entity's name. */
export function stateRecordOf(records: StateRecords, entity: Entity, kind: StateKind = kindOfEntity(entity)): State {
  let record = records.stateOf.get(entity);
  if (record === undefined) {
    record = makeState(entity.getName(), entity.getName(), kind);
    record.entity = entity;
    records.stateOf.set(entity, record);
  }
  return record;
}

/** `record[key] = value`, or no such key when the command wrote none. */
export function setOrDelete<K extends 'color' | 'lineColor' | 'stereogroup' | 'stereotype'>(
  record: State,
  key: K,
  value: string | undefined,
): void {
  if (value === undefined) delete record[key];
  else record[key] = value;
}

/**
 * `Stereogroup#getLeafType`'s answer as this port's `StateKind`: upstream reads the FIRST `<<label>>` of the group,
 * lower-cased, against `choice`/`fork`/`join`/`start`/`junction`/`end`/`history`/`history*`; anything else keeps
 * `LeafType.STATE` (our `'normal'`). `<<entrypoint>>`/`<<exitpoint>>` stay normal: the independent `EntityPosition`
 * axis (`./state-entity-position.ts`) classifies them. ssq T4: read through the core `Stereogroup`, so the port's
 * former `deephistory` key is gone (the jar draws `state x <<deepHistory>>` as a plain state, probe
 * `probe_deephistory_label`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/stereo/Stereogroup.java:115-139
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandCreateState.java:189-192
 */
const KIND_OF_STEREOGROUP_TYPE: ReadonlyMap<LeafType, StateKind> = new Map<LeafType, StateKind>([
  [LeafType.STATE_CHOICE, 'choice'],
  [LeafType.PSEUDO_STATE, 'history'],
  [LeafType.DEEP_HISTORY, 'deepHistory'],
  [LeafType.CIRCLE_START, 'initial'],
  [LeafType.CIRCLE_END, 'final'],
  [LeafType.JUNCTION, 'junction'],
]);

/** `fork` and `join` share `LeafType.STATE_FORK_JOIN`; the port's kinds keep the written word. */
const JOIN_LABEL = 'join';

export function stereogroupKind(stereogroup: Stereogroup): StateKind {
  const type = stereogroup.getLeafType();
  if (type === undefined) return 'normal';
  if (type === LeafType.STATE_FORK_JOIN)
    return stereogroup.getLabels()[0]!.toLowerCase() === JOIN_LABEL ? 'join' : 'fork';
  return KIND_OF_STEREOGROUP_TYPE.get(type) ?? 'normal';
}
