/**
 * hnh T2a (#204, D1): a class/object `NOTE` or `TIPS` leaf's hidden flag, carried onto
 * its {@link NoteGeo} so the renderer can draw it under `UHidden` (nothing).
 */
import type { ClassNote } from './ast.js';
import type { NoteGeo } from './note-layout-types.js';

/**
 * Marks every `'note'` or `'tips'` geo whose id is in `hiddenIds` as `hidden: true`.
 * `hiddenIds` is `class-visibility.ts#hiddenClassIds`' set (core `isHidden`, `CucaDiagram.java:778-794`), which already gives a note with
 * exactly one non-invisible link to a non-note its host's own flag
 * (`CucaDiagram#isHidden`, `net/atmp/CucaDiagram.java:778-794`,
 * `isNoteWithSingleLinkAttachedTo` `:835-853`) and lets any other note fold
 * `hide`/`show` by itself. `SvekResult#drawU` then draws the node through
 * `UHidden` (`svek/SvekResult.java:82-90`).
 *
 * A `'tips'` geo takes its `TIPS` leaf's own answer: `isNoteWithSingleLinkAttachedTo`
 * returns null for anything but `LeafType.NOTE` (`CucaDiagram.java:836-837`), so the
 * leaf folds `hides2` by itself (`:786-788`). A hidden host does not reach it (D2),
 * and `hide *` hides it whatever `show` names its host (#277 ruling 2026-11-24, cmc T9).
 *
 * An attached note's connector is its record's core link (cmc T10): `connectorHidden` is that link's `isHidden()`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekResult.java#drawU
 */
export function markHiddenNotes(
  notes: readonly NoteGeo[],
  hiddenIds: ReadonlySet<string>,
  records: readonly ClassNote[] = [],
): NoteGeo[] {
  const linkHidden = new Set(records.filter((r) => r.link?.isHidden() === true).map((r) => r.id));
  return notes.map((n) => {
    if (!hiddenIds.has(n.id) && !linkHidden.has(n.id)) return n;
    return {
      ...n,
      ...(hiddenIds.has(n.id) ? { hidden: true as const } : {}),
      ...(linkHidden.has(n.id) ? { connectorHidden: true as const } : {}),
    };
  });
}
