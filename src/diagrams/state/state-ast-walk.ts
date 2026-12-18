/**
 * Port-only reads of the state AST that the parser and the layout share: every state record, the records by entity,
 * and the diagram's rankdir. Upstream reads these off its `CucaDiagram` (`getRankdir`, the entity tree); state keeps
 * the AST beside it, so the reads are written once here.
 */
import type { Entity } from '../../core/abel/Entity.js';
import { Rankdir } from '../../core/klimt/geom/Rankdir.js';
import type { State, StateDiagramAST, Transition } from './ast.js';
import { PSEUDOSTATE, concurrentRegionScopeId, entityTick, pseudoTickKey } from './state-scopes.js';

/** Every state record, depth first: a state, then its children, then its concurrent regions' states. */
export function allStates(states: readonly State[]): State[] {
  return states.flatMap((s) => [s, ...allStates(s.children), ...s.concurrentRegions.flatMap(allStates)]);
}

/** Every state record that has an entity, by that entity (in {@link allStates} order). */
export function statesByEntity(states: readonly State[]): Map<Entity, State> {
  return new Map(allStates(states).flatMap((s) => (s.entity === undefined ? [] : [[s.entity, s] as const])));
}

/** The states of root and of root's regions. */
export function topStates(ast: Pick<StateDiagramAST, 'states' | 'rootRegions'>): readonly State[] {
  return ast.rootRegions === undefined ? ast.states : [...ast.states, ...ast.rootRegions.flat()];
}

/**
 * Root as the owner of its regions, for the pass builders that take a composite. Upstream needs none: a region's parent
 * is the root group like any other (`StateDiagram.java:197-211`).
 */
export function rootOwnerOf(ast: StateDiagramAST): State {
  return {
    id: '',
    display: '',
    kind: 'normal',
    children: ast.states,
    concurrentRegions: ast.rootRegions ?? [],
    concurrentRegionCreationIndexes: ast.rootRegionCreationIndexes ?? [],
    transitions: ast.transitions,
  };
}

/** Whether `t` is a `[*] --> [*]` whose circles are `scopeId`'s: neither end names a state to place it by. */
function isPseudoPairOf(t: Transition, scopeId: string, ticks: ReadonlyMap<string, number> | undefined): boolean {
  if (t.from !== PSEUDOSTATE || t.to !== PSEUDOSTATE) return false;
  const start = t.link?.getEntity1();
  return start !== undefined && ticks?.get(pseudoTickKey(scopeId, 'start')) === entityTick(start);
}

/** The transitions of one concurrent pass, of `scopeId`: those that touch a member, and its own `[*] --> [*]`. */
export function passTransitions(
  transitions: readonly Transition[],
  members: readonly State[],
  scopeId: string,
  ticks: ReadonlyMap<string, number> | undefined,
): Transition[] {
  const ids = new Set(members.map((s) => s.id));
  return transitions.filter((t) => ids.has(t.from) || ids.has(t.to) || isPseudoPairOf(t, scopeId, ticks));
}

/** The root transitions that belong to root's own pass: every one that is not of a root region's pass. */
export function rootPassTransitions(ast: StateDiagramAST): readonly Transition[] {
  if (ast.rootRegions === undefined) return ast.transitions;
  const inRegion = new Set(
    ast.rootRegions.flatMap((members, i) =>
      passTransitions(ast.transitions, members, concurrentRegionScopeId('', i + 1), ast.pseudoCreationIndex),
    ),
  );
  return ast.transitions.filter((t) => !inRegion.has(t));
}

/** The diagram's rankdir (`skinparam`/`left to right direction`), as core takes it (`ISkinParam#getRankdir`). */
export function rankdirOf(ast: Pick<StateDiagramAST, 'rankdir'>): Rankdir {
  return ast.rankdir === 'left-to-right' ? Rankdir.LEFT_TO_RIGHT : Rankdir.TOP_TO_BOTTOM;
}

/** {@link rankdirOf} as state's sizers take it. */
export function tbLrOf(ast: Pick<StateDiagramAST, 'rankdir'>): 'TB' | 'LR' {
  return ast.rankdir === 'left-to-right' ? 'LR' : 'TB';
}
