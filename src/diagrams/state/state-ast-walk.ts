/**
 * Port-only reads of the state AST that the parser and the layout share: every state record, the records by entity,
 * and the diagram's rankdir. Upstream reads these off its `CucaDiagram` (`getRankdir`, the entity tree); state keeps
 * the AST beside it, so the reads are written once here.
 */
import type { Entity } from '../../core/abel/Entity.js';
import { Rankdir } from '../../core/klimt/geom/Rankdir.js';
import type { State, StateDiagramAST } from './ast.js';

/** Every state record, depth first: a state, then its children, then its concurrent regions' states. */
export function allStates(states: readonly State[]): State[] {
  return states.flatMap((s) => [s, ...allStates(s.children), ...s.concurrentRegions.flatMap(allStates)]);
}

/** Every state record that has an entity, by that entity (in {@link allStates} order). */
export function statesByEntity(states: readonly State[]): Map<Entity, State> {
  return new Map(allStates(states).flatMap((s) => (s.entity === undefined ? [] : [[s.entity, s] as const])));
}

/** The diagram's rankdir (`skinparam`/`left to right direction`), as core takes it (`ISkinParam#getRankdir`). */
export function rankdirOf(ast: Pick<StateDiagramAST, 'rankdir'>): Rankdir {
  return ast.rankdir === 'left-to-right' ? Rankdir.LEFT_TO_RIGHT : Rankdir.TOP_TO_BOTTOM;
}

/** {@link rankdirOf} as state's sizers take it. */
export function tbLrOf(ast: Pick<StateDiagramAST, 'rankdir'>): 'TB' | 'LR' {
  return ast.rankdir === 'left-to-right' ? 'LR' : 'TB';
}
