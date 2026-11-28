/**
 * `hide`/`show`/`remove`/`restore` for state diagrams, read from the core model (cms T5). The commands feed
 * `CucaDiagram#hideOrShow2`/`removeOrRestore` (`CommandHideShow2`, `CommandRemoveRestore`); upstream asks each entity at
 * export whether it is removed (`GraphvizImageBuilder` skips it) or hidden (`SvekResult.java:85,98` draws it through
 * `UHidden`). Here the layout-input boundary asks the same questions of every projected state's and note's entity:
 * `Entity#isRemoved`/`isHidden`, which fold `HideOrShow` over the entity, follow a single-link note to its host,
 * walk the parents, and drop a node-style transition label whose other end is gone (core `CucaDiagram`, upstream
 * `CucaDiagram.java:778-833`). A hand-built AST with no entities removes and hides nothing.
 */

import type { Entity } from '../../core/abel/Entity.js';
import type { State, StateDiagramAST, StateNote, Transition } from './ast.js';

/** Every projected state (any depth, regions included) and note that has an entity, by its AST id. */
function entitiesById(ast: StateDiagramAST): [string, Entity][] {
  const out: [string, Entity][] = [];
  const walk = (states: readonly State[]): void => {
    for (const s of states) {
      if (s.entity !== undefined) out.push([s.id, s.entity]);
      walk(s.children);
      for (const region of s.concurrentRegions) walk(region);
    }
  };
  walk(ast.states);
  for (const n of ast.notes ?? []) if (n.entity !== undefined) out.push([n.id, n.entity]);
  return out;
}

/** The AST ids whose entity answers `ask`. */
function idsWhere(ast: StateDiagramAST, ask: (entity: Entity) => boolean): Set<string> {
  return new Set(entitiesById(ast).flatMap(([id, entity]) => (ask(entity) ? [id] : [])));
}

/** The ids of every removed state and note (`Entity#isRemoved`, `Entity.java:443-455`). */
export function computeRemovedIds(ast: StateDiagramAST): Set<string> {
  return idsWhere(ast, (entity) => entity.isRemoved());
}

/** The ids of every hidden state and note (`Entity#isHidden`, `Entity.java:429-441`), descendants included. */
export function computeHiddenIds(ast: StateDiagramAST): Set<string> {
  return idsWhere(ast, (entity) => entity.isHidden());
}

/** The creation ticks of every hidden transition link (`Link#isHidden`, `Link.java:458-460`). */
export function computeHiddenLinkTicks(ast: StateDiagramAST): Set<number> {
  const out = new Set<number>();
  const add = (transitions: readonly Transition[]): void => {
    for (const t of transitions)
      if (t.link?.isHidden() === true && t.creationIndex !== undefined) out.add(t.creationIndex);
  };
  const walk = (states: readonly State[]): void => {
    for (const s of states) {
      add(s.transitions);
      walk(s.children);
      for (const region of s.concurrentRegions) walk(region);
    }
  };
  add(ast.transitions);
  walk(ast.states);
  return out;
}

function pruneState(s: State, removed: ReadonlySet<string>): State {
  if (s.children.length === 0 && s.concurrentRegions.length === 0 && s.transitions.length === 0) {
    return s;
  }
  return {
    ...s,
    children: pruneStates(s.children, removed),
    concurrentRegions: s.concurrentRegions.map((region) => pruneStates(region, removed)),
    transitions: s.transitions.filter((t) => !removed.has(t.from) && !removed.has(t.to)),
  };
}

function pruneStates(states: readonly State[], removed: ReadonlySet<string>): State[] {
  return states.filter((s) => !removed.has(s.id)).map((s) => pruneState(s, removed));
}

/**
 * The AST without its removed entities, their links, and the notes on them: the layout's input, as upstream's export
 * skips `isRemoved` entities and the links that touch them. Same object back when nothing is removed.
 */
export function filterRemovedEntities(ast: StateDiagramAST): StateDiagramAST {
  const removed = computeRemovedIds(ast);
  if (removed.size === 0) return ast;
  return {
    ...ast,
    states: pruneStates(ast.states, removed),
    transitions: ast.transitions.filter((t) => !removed.has(t.from) && !removed.has(t.to)),
    notes: (ast.notes ?? []).filter(
      (n: StateNote) => !removed.has(n.id) && (n.target === undefined || !removed.has(n.target)),
    ),
  };
}
