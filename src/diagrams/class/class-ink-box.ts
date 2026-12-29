/**
 * Ink-extent accumulation (InkBox + per-shape ink adders + buildInkBox) for
 * class-diagram document sizing. Split out of `layout-ink-extent.ts` (line
 * cap). Shared margin/ink constants are exported here (single owner).
 */

import type { ClassifierGeo } from './class-geo-types.js';
import type { NoteGeo } from './note-layout-types.js';
import { addNoteInk } from './class-ink-note.js';
import type { InkBox } from './class-ink-shapes.js';
import { newInkBox } from './class-ink-shapes.js';
export type { InkBox } from './class-ink-shapes.js';

/**
 * The extent of what class draws itself: one `LimitFinder`-shaped pass over its notes, a tip anchored on its
 * classifier. Core walks the clusters, the leaves it draws and the lines (`class-svek-pass.ts`).
 */
export function buildInkBox(classifiers: readonly ClassifierGeo[], notes: readonly NoteGeo[]): InkBox {
  const box = newInkBox();
  addNoteInk(box, notes, classifiers);
  return box;
}
