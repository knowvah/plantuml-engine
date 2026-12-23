/**
 * class-ink-note.ts — the note-leaf ink term of `buildInkBox`'s
 * `LimitFinder`-shaped walk. Split out of `class-ink-box.ts` (cdd3-T15,
 * line cap).
 */
import type { ClassifierGeo } from './class-geo-types.js';
import type { NoteGeo } from './note-layout-types.js';
import { resolveTips } from './note-tips-resolve.js';
import { addPlainInk } from './class-ink-shapes.js';
import type { InkBox } from './class-ink-shapes.js';

/**
 * Each note's box, by the plain rule: `Opale#drawU` draws its outline as a `UPath`, which `LimitFinder` counts without
 * the polygon's x pad. A tip whose `::member` matches no row draws nothing (`EntityImageTips#drawU`'s early return),
 * and that is found here, as the draw pass finds it (`note-tips-resolve.ts`).
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/drawing/LimitFinder.java:162-165
 */
export function addNoteInk(box: InkBox, notes: readonly NoteGeo[], classifiers: readonly ClassifierGeo[]): void {
  const tips = resolveTips(notes, classifiers);
  for (const nt of notes) {
    if (nt.kind === 'tips' && tips.get(nt.id) === 'dropped') continue;
    addPlainInk(box, nt.x, nt.y, nt.width, nt.height);
  }
}
