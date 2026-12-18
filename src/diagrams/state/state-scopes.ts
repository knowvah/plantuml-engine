/**
 * The scope ids layout files things under: a composite's name, a concurrent region's id inside its owner, and the
 * `[*]` pseudostates each scope has. Read off the diagram's groups (`StateDiagram.java:197-211`).
 */
import type { Entity } from '../../core/abel/Entity.js';
import { GroupType } from '../../core/abel/GroupType.js';
import type { Link } from '../../core/abel/Link.js';
import type { Transition } from './ast.js';
import type { StateDiagram } from './StateDiagram.js';

/** The code a transition writes for its scope's start or end pseudostate. @see CommandLinkStateCommon.java:123-125 */
export const PSEUDOSTATE = '[*]';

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

/** The prefixes of `StringUtils.getUid(prefix, cpt1)`: an entity's (`Entity.java:173`) and a link's (`Link.java:135`). */
const ENTITY_UID_PREFIX = 'ent';
const LINK_UID_PREFIX = 'lnk';

/** The number in a uid (`StringUtils.java:444-446`): the `cpt1` tick its owner was made on. */
function uidTick(uid: string, prefix: string): number {
  const tick = uid.startsWith(prefix) ? Number(uid.slice(prefix.length)) : Number.NaN;
  if (Number.isNaN(tick)) throw new Error(`The uid ${uid} is not ${prefix} and a number`);
  return tick;
}

/** The creation tick of an entity; root has none. */
export function entityTick(entity: Entity): number {
  return uidTick(entity.getUid(), ENTITY_UID_PREFIX);
}

/** The creation tick of a link. */
export function linkTick(link: Link): number {
  return uidTick(link.getUid(), LINK_UID_PREFIX);
}

/** The group `entity` is in. Root, which is in none, is a caller's error. */
export function parentOf(entity: Entity): Entity {
  const parent = entity.getParentContainer();
  if (parent === undefined) throw new Error(`${entity.getName()} is in no group`);
  return parent;
}

/** True for a `StateDiagram#concurrentState` region group. @see StateDiagram.java:207 */
export function isConcurrentRegion(group: Entity): boolean {
  return group.isGroup() && group.getGroupType() === GroupType.CONCURRENT_STATE;
}

/** The group whose scope a line inside `group` belongs to: a concurrent region's composite, else `group` itself. */
export function ownerGroup(group: Entity): Entity {
  return isConcurrentRegion(group) ? parentOf(group) : group;
}

/** The owner-local 1-based number of a concurrent region among its composite's regions, in quark order. */
export function regionNumberOf(region: Entity): number {
  const owner = parentOf(region);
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
