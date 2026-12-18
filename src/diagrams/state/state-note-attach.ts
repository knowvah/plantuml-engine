/**
 * stdd T5b: `B --> N` where `N` is a `note as N`. Upstream creates the link to the note leaf like any other
 * (`CommandLinkStateCommon`, `getOrCreateLeaf`), and a note with ONE visible link whose other end is not a note is an
 * `Opale` (core `isOpalisable`, `GraphvizImageBuilder.java:132-147`): the link is the note's own connector
 * (`EntityImageNote#drawU`'s `opaleLink`), drawn as the notch, never as a `<g class="link">`; the DOT edge stays the
 * link's. Here that is an attached note whose position follows the link's direction, and the transition itself is
 * dropped from state's spec builders.
 *
 * @see src/core/svek/graphviz-image-builder-opale.ts (`isOpalisable`)
 */
import type { Link } from '../../core/abel/Link.js';
import { isOpalisable } from '../../core/svek/graphviz-image-builder-opale.js';
import type { NotePosition, State, StateDiagramAST, StateNote, Transition, TransitionDirection } from './ast.js';

/** `A --> N` ranks the note below `A`; `-left->`/`-right->`/`-up->` place it on that side. */
function positionFor(direction: TransitionDirection | undefined, noteIsSource: boolean): NotePosition {
  const dir = direction ?? 'down';
  if (noteIsSource) return dir === 'down' ? 'top' : dir === 'up' ? 'bottom' : dir === 'left' ? 'right' : 'left';
  return dir === 'down' ? 'bottom' : dir === 'up' ? 'top' : dir;
}

/** The opale notes by the one link each folds: the note and whether it is the link's source. */
type OpaleByLink = ReadonlyMap<Link, StateNote>;

function attachIn(transitions: readonly Transition[], opales: OpaleByLink): Transition[] {
  const kept: Transition[] = [];
  for (const t of transitions) {
    const note = t.link === undefined ? undefined : opales.get(t.link);
    if (note === undefined || note.target !== undefined) {
      kept.push(t);
      continue;
    }
    const noteIsSource = t.from === note.id;
    note.target = noteIsSource ? t.to : t.from;
    note.position = positionFor(t.direction, noteIsSource);
  }
  return kept;
}

function attachInStates(states: readonly State[], opales: OpaleByLink): State[] {
  return states.map((s) => ({
    ...s,
    transitions: attachIn(s.transitions, opales),
    children: attachInStates(s.children, opales),
  }));
}

/** The AST with every freestanding note core opalises folded into that note's attachment (a hand-built AST with no
 *  core model folds nothing). */
export function attachLinkedNotes(ast: StateDiagramAST): StateDiagramAST {
  const diagram = ast.diagram;
  if (diagram === undefined) return ast;
  const links = diagram.getLinks();
  const strict = diagram.getSkinParam().strictUmlStyle();
  const opales = new Map<Link, StateNote>();
  for (const n of ast.notes ?? []) {
    const entity = n.entity;
    if (n.target !== undefined || entity === undefined || !isOpalisable(entity, links, strict)) continue;
    const link = links.find((l) => !l.isInvis() && l.contains(entity));
    if (link !== undefined) opales.set(link, n);
  }
  if (opales.size === 0) return ast;
  return {
    ...ast,
    states: attachInStates(ast.states, opales),
    ...(ast.rootRegions === undefined
      ? {}
      : { rootRegions: ast.rootRegions.map((region) => attachInStates(region, opales)) }),
    transitions: attachIn(ast.transitions, opales),
  };
}
