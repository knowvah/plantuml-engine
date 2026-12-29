/**
 * The opale fold of `GraphvizImageBuilder#buildImage`: a note leaf with exactly one visible link, to a non-note, is
 * handed that link (`EntityImageNote#setOpaleLine`) and the link is marked opale, so the note draws notched towards
 * the entity and `SvekEdge#drawU` skips the link. The note is still a DOT node: `printEntities` ran before the links.
 * `SvekEdgeLine#solveLine` clears the mark when the spline is more than one bezier (`SvekEdge.java:821-822`).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GraphvizImageBuilder.java:132-147, 251-265, 334-347
 */
import type { Entity } from '../abel/Entity.js';
import { LeafType } from '../abel/LeafType.js';
import type { Link } from '../abel/Link.js';
import type { Bibliotekon } from './Bibliotekon.js';
import { EntityImageNote, type OpaleLine } from './image/EntityImageNote.js';
import type { SvekEdgeLine } from './svek-edge-line.js';
import type { SvekNode } from './SvekNode.js';
import { ClassCastException } from '../real/AbstractReal.js';

/** @see GraphvizImageBuilder.java:334-347 */
function onlyOneLink(ent: Entity, links: readonly Link[]): Link | undefined {
  let single: Link | undefined;
  for (const link of links) {
    if (link.isInvis()) continue;
    if (!link.contains(ent)) continue;

    if (single !== undefined) return undefined;
    single = link;
  }
  return single;
}

/** @see GraphvizImageBuilder.java:132-147 */
export function isOpalisable(entity: Entity, links: readonly Link[], strictUmlStyle: boolean): boolean {
  if (strictUmlStyle) return false;
  if (entity.isGroup()) return false;
  if (entity.getLeafType() !== LeafType.NOTE) return false;

  const single = onlyOneLink(entity, links);
  if (single === undefined) return false;

  return single.getOther(entity).getLeafType() !== LeafType.NOTE;
}

/** `setOpaleLine(line, node, other)`: the line's moved path and the note node's moved corner, read when drawn. */
function opaleLineOf(line: SvekEdgeLine, node: SvekNode, other: SvekNode): OpaleLine {
  return {
    isOpale: () => line.isOpale(),
    getDotPath: () => line.getDotPath(),
    get nodeMin() {
      return node.getPosition();
    },
    other,
  };
}

/** @see GraphvizImageBuilder.java:251-265 */
export function foldOpaleNote(line: SvekEdgeLine, bibliotekon: Bibliotekon, note: Entity, otherEnd: Entity): void {
  const node = bibliotekon.getNode(note)!;
  const other = bibliotekon.getNode(otherEnd);
  if (other === undefined) return;

  const image = node.getImage();
  if (!(image instanceof EntityImageNote))
    throw new ClassCastException('ClassCastException: an opalisable note without its image');
  image.setOpaleLine(opaleLineOf(line, node, other));
  line.setOpale(true);
}
