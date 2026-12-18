/**
 * The `StateDiagramAST` layout and render read, projected from the finished `StateDiagram` (cms D3). Built once,
 * after the three passes: the state tree from the diagram's groups and leaves in quark order, each concurrent region
 * from its `CONCURRENT_STATE` group, creation ticks from the entity uids, the `[*]` ticks from the start/end leaves,
 * and the global region numbers from the region groups' `CONC<n>` names. Each projected `State` carries its core
 * `Entity` (`State.entity`). The attributes the entity does not give back and the transitions come from the records
 * the commands wrote (`StateRecords.stateOf`, `.transitionOf`, `.noteOf`).
 *
 * Transitional: when the svek umbrellas (#301/#303) move layout onto core entities, this projection goes.
 */
import type { Entity } from '../../core/abel/Entity.js';
import { GroupType } from '../../core/abel/GroupType.js';
import { LeafType } from '../../core/abel/LeafType.js';
import { FRAME } from '../../core/decoration/symbol/USymbols.js';
import type { State, StateDiagramAST, StateNote } from './ast.js';
import type { StateDiagram } from './StateDiagram.js';
import { kindOfEntity, makeState } from './state-records.js';
import {
  type TransitionTables,
  concurrentRegionScopeId,
  entityTick,
  isConcurrentRegion,
  ownerGroup,
  parentOf,
  pseudoTickKey,
  regionNumberOf,
  scopeIdOf,
  transitionsInScope,
} from './state-scopes.js';
import { linkOf } from './state-url.js';

/** The side tables the projection reads: the records of the states, the links and the notes. */
export interface ProjectionTables extends TransitionTables {
  readonly stateOf: Map<Entity, State>;
  readonly noteOf: ReadonlyMap<Entity, StateNote>;
}

/** The tables plus the diagram, threaded through the walk. */
interface Tables extends ProjectionTables {
  readonly diagram: StateDiagram;
}

/** The `CONC<n>` name `StateDiagram#concurrentState` gives a region (`getUniqueSequence2`, `StateDiagram.java:201`). */
const REGION_NAME = /^CONC(\d+)$/;

/** A `[*]` leaf `StateDiagram#getStart`/`getEnd` made: a circle with no record (`[*]` is never a `State`). */
function pseudoWhich(entity: Entity, tables: Tables): 'start' | 'end' | undefined {
  if (tables.stateOf.has(entity)) return undefined;
  if (entity.getLeafType() === LeafType.CIRCLE_START) return 'start';
  if (entity.getLeafType() === LeafType.CIRCLE_END) return 'end';
  return undefined;
}

/** A state of the AST: neither a `[*]` leaf nor a note (`ast.notes` holds those, cms T8). */
function isStateEntity(entity: Entity, tables: Tables): boolean {
  return (
    pseudoWhich(entity, tables) === undefined && !(entity.isGroup() === false && entity.getLeafType() === LeafType.NOTE)
  );
}

/** The notes, from the diagram's NOTE leaves in quark order (creation order), each its `StateNote` record. */
function notesOf(diagram: StateDiagram, tables: Tables): StateNote[] {
  const result: StateNote[] = [];
  for (const quark of diagram.quarks()) {
    const entity = quark.getData();
    const note = entity === undefined ? undefined : tables.noteOf.get(entity);
    if (entity === undefined || note === undefined) continue;
    projectLink(note, entity);
    result.push(note);
  }
  return result;
}

/** A group's direct children, in quark order. */
function childEntities(group: Entity): Entity[] {
  return group
    .getQuark()
    .getChildren()
    .map((q) => q.getData())
    .filter((e): e is Entity => e !== undefined);
}

/**
 * The record of an entity, made for a group the diagram created on its own: a `GroupType.PACKAGE` phantom
 * (`eventuallyBuildPhantomGroups`, `CucaDiagram.java:325-336`) keeps `autoPhantom`, because a package is never
 * autarkic (`abel/Entity.java:691-692`) and its title is bold (`svek/ClusterHeader.java:161-162`).
 */
function recordOf(entity: Entity, tables: Tables): State {
  const known = tables.stateOf.get(entity);
  if (known !== undefined) return known;
  const phantom = entity.isGroup() && entity.getGroupType() === GroupType.PACKAGE;
  const record = makeState(
    entity.getName(),
    entity.getName(),
    kindOfEntity(entity),
    phantom ? { autoPhantom: true } : undefined,
  );
  tables.stateOf.set(entity, record);
  return record;
}

/**
 * The attributes the entity gives back as the AST holds them (cms T7a): the stereotags (`Entity#stereotags`, added by
 * `CommandCreateClassMultilines.addTags`) and the frame container (`USymbols.FRAME`, `CommandCreatePackage2`).
 */
function projectAttributes(record: State, entity: Entity): void {
  const tags = entity.stereotags().map((tag) => tag.getName());
  if (tags.length > 0) record.tags = tags;
  else delete record.tags;
  if (entity.getUSymbol() === FRAME) record.container = 'frame';
  else delete record.container;
  projectLink(record, entity);
}

/** `record.link` from the entity's url. */
function projectLink(record: State | StateNote, entity: Entity): void {
  const link = linkOf(entity.getUrl99());
  if (link === undefined) delete record.link;
  else record.link = link;
}

/** The records of a group's direct children that are states (no region, no `[*]` leaf), each projected. */
function statesIn(group: Entity, tables: Tables): State[] {
  const result: State[] = [];
  for (const child of childEntities(group)) {
    if (isConcurrentRegion(child) || !isStateEntity(child, tables)) continue;
    result.push(project(child, tables));
  }
  return result;
}

/** One entity's record, with its structure, tick and back-pointer filled from the diagram. */
function project(entity: Entity, tables: Tables): State {
  const record = recordOf(entity, tables);
  record.entity = entity;
  record.creationIndex = entityTick(entity);
  projectAttributes(record, entity);
  if (!entity.isGroup()) return record;
  record.children = statesIn(entity, tables);
  const regions = childEntities(entity).filter(isConcurrentRegion);
  if (regions.length > 0) {
    record.concurrentRegions = regions.map((region) => statesIn(region, tables));
    record.concurrentRegionCreationIndexes = regions.map(entityTick);
  }
  record.transitions = transitionsInScope(tables.diagram, tables, entity);
  return record;
}

/** The states directly under root, in quark order. */
function rootStates(diagram: StateDiagram, tables: Tables): State[] {
  const root = diagram.getRootGroup();
  const result: State[] = [];
  for (const quark of diagram.quarks()) {
    const entity = quark.getData();
    if (entity === undefined || entity.isRoot()) continue;
    const parent = parentOf(entity);
    if (parent !== root || isConcurrentRegion(entity)) continue;
    if (!isStateEntity(entity, tables)) continue;
    result.push(project(entity, tables));
  }
  return result;
}

/** The regions opened at root (`--` outside every composite). */
function projectRootRegions(base: StateDiagramAST, diagram: StateDiagram, tables: Tables): void {
  const regions = childEntities(diagram.getRootGroup()).filter(isConcurrentRegion);
  if (regions.length === 0) return;
  base.rootRegions = regions.map((region) => statesIn(region, tables));
  base.rootRegionCreationIndexes = regions.map(entityTick);
}

/** Each `[*]` leaf's tick, keyed by its scope (`pseudoTickKey`), in creation order. */
function pseudoTicks(diagram: StateDiagram, tables: Tables): Map<string, number> {
  const result = new Map<string, number>();
  for (const quark of diagram.quarks()) {
    const entity = quark.getData();
    if (entity === undefined) continue;
    const which = pseudoWhich(entity, tables);
    if (which === undefined) continue;
    result.set(pseudoTickKey(scopeIdOf(parentOf(entity)), which), entityTick(entity));
  }
  return result;
}

/** Each region's global `CONC<n>` number, keyed by its owner-local scope id, in creation order. */
function regionNumbers(diagram: StateDiagram): Map<string, number> {
  const result = new Map<string, number>();
  for (const quark of diagram.quarks()) {
    const entity = quark.getData();
    if (entity === undefined || !isConcurrentRegion(entity)) continue;
    const match = REGION_NAME.exec(entity.getName());
    if (match === null) continue;
    const owner = ownerGroup(entity);
    result.set(concurrentRegionScopeId(scopeIdOf(owner), regionNumberOf(entity)), Number(match[1]));
  }
  return result;
}

/**
 * Projects `diagram` onto `base`, which carries what the diagram does not model yet (annotations, sprites, notes).
 * Runs the phantom-group step upstream's export runs first (`CucaDiagram#getTextBlock`, `CucaDiagram.java:464`).
 */
export function stateAstFromDiagram(
  diagram: StateDiagram,
  base: StateDiagramAST,
  projectionTables: ProjectionTables,
): StateDiagramAST {
  diagram.eventuallyBuildPhantomGroups(undefined);
  const tables: Tables = { ...projectionTables, diagram };
  base.states = rootStates(diagram, tables);
  projectRootRegions(base, diagram, tables);
  base.transitions = transitionsInScope(diagram, tables, diagram.getRootGroup());
  base.pseudoCreationIndex = pseudoTicks(diagram, tables);
  base.styleBuilder = diagram.getSkinParam().getCurrentStyleBuilder();
  base.concurrentGlobalIds = regionNumbers(diagram);
  base.notes = notesOf(diagram, tables);
  return base;
}
