/**
 * Moves one geometry record by `(dx, dy)`: its box, as everything else in it is relative to that box.
 */
import type { ClassifierGeo, ClassLeafGeo, NamespaceGeo } from './class-geo-types.js';
import { isNoteGeo } from './class-geo-types.js';
import type { NoteGeo } from './note-layout-types.js';

export function shiftClassifierGeo(c: ClassifierGeo, dx: number, dy: number): ClassifierGeo {
  return { ...c, x: c.x + dx, y: c.y + dy };
}

export function shiftNamespaceGeo(n: NamespaceGeo, dx: number, dy: number): NamespaceGeo {
  return { ...n, x: n.x + dx, y: n.y + dy };
}

function shiftNoteGeo(note: NoteGeo, dx: number, dy: number): NoteGeo {
  return { ...note, x: note.x + dx, y: note.y + dy };
}

export function shiftLeafGeo(leaf: ClassLeafGeo, dx: number, dy: number): ClassLeafGeo {
  return isNoteGeo(leaf) ? shiftNoteGeo(leaf, dx, dy) : shiftClassifierGeo(leaf, dx, dy);
}
