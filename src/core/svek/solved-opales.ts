/**
 * The notes a solved pass folds their one link into, read back for an engine that still draws its own notes (#304).
 *
 * @see src/core/svek/graphviz-image-builder-opale.ts (`isOpalisable`, `foldOpaleNote`)
 */
import type { Entity } from '../abel/Entity.js';
import { LeafType } from '../abel/LeafType.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import type { Bibliotekon } from './Bibliotekon.js';
import { resolveOpaleConnector } from './image/Opale.js';
import type { SvekEdgeLine } from './svek-edge-line.js';

/** Where a note's outline points: the side, and the two ends in the note's own frame. */
export type NoteOpale = NonNullable<ReturnType<typeof resolveOpaleConnector>>;

/**
 * The opale of each note core folded its one link into (`isOpalisable`, `GraphvizImageBuilder.java:132-147, 283-297`):
 * the link's path in the note's frame, its far end pulled to the other image's border.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageNote.java:237-260
 */
function opaleOf(line: SvekEdgeLine, bibliotekon: Bibliotekon, sb: StringBounder) {
  const link = line.getLink();
  const onFirst = link.getEntity1().getLeafType() === LeafType.NOTE;
  const note = onFirst ? link.getEntity1() : link.getEntity2();
  const node = bibliotekon.getNode(note)!; // `isOpale()` holds only after `foldOpaleNote` found both nodes
  // Code review: a line graphviz lost stays opale but unsolved, so getSolved() is undefined here and `.points` throws a
  // bare TypeError. Revisit if the layout can drop a note's edge.
  const points = line.getSolved()!.points.map((p) => ({ x: p.x + line.getDelta().x, y: p.y + line.getDelta().y }));
  const size = { width: node.getWidth(), height: node.getHeight() };
  const opale = resolveOpaleConnector(size, node.getPosition(), points);
  if (opale === undefined) return undefined;
  const other = bibliotekon.getNode(link.getOther(note))!; // as `node`
  const force = other.getMagneticBorder().getForceAt(points.at(-1)!, sb);
  return { note, opale: { ...opale, pp2: { x: opale.pp2.x + force.getDx(), y: opale.pp2.y + force.getDy() } } };
}

/** The opale of every note a line of the solved pass is folded into. */
export function opalesOf(bibliotekon: Bibliotekon, sb: StringBounder): Map<Entity, NoteOpale> {
  const out = new Map<Entity, NoteOpale>();
  for (const line of bibliotekon.allLines()) {
    if (!line.isOpale()) continue;
    const found = opaleOf(line, bibliotekon, sb);
    if (found !== undefined) out.set(found.note, found.opale);
  }
  return out;
}
