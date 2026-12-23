/**
 * One note leaf's draw, by the image `GeneralImageBuilder#createEntityImageBlock` gives its leaf type: `EntityImageTips`
 * for a `TIPS` leaf, `EntityImageNote` for a `NOTE` (`GeneralImageBuilder.java:118-119, 219-220`).
 */
import type { NoteGeo } from './note-layout-types.js';
import type { ScaledTheme } from './class-scale-geo.js';
import type { TipResolution } from './note-tips-resolve.js';
import { renderPlainNote, renderTipNote, renderOpaleNote } from './renderer-note.js';
import { linkWrap } from '../../core/svg.js';
import { wrapEntity } from './renderer-group.js';

/** Every tip's draw-time resolution, by note id. */
export type NoteTips = ReadonlyMap<string, TipResolution>;

/** A `TIPS` leaf draws its tip without a group, and nothing for one whose `::member` matches no row. */
function tipMarkup(note: NoteGeo, tip: TipResolution | undefined, theme: ScaledTheme): string {
  return tip === undefined || tip === 'dropped' ? '' : renderTipNote(note, tip, theme);
}

/**
 * One note's markup. A hidden one draws through `UHidden` and neither image writes a comment, so nothing is left of it
 * (`SvekResult.java:82-90`). Its link is core's to draw, or part of the outline when core folded it in.
 */
export function renderOneNote(note: NoteGeo, tips: NoteTips, theme: ScaledTheme): string {
  if (note.hidden === true) return '';
  if (note.kind === 'tips') return tipMarkup(note, tips.get(note.id), theme);
  const raw =
    note.opale === undefined ? renderPlainNote(note, theme).entityParts.join('') : renderOpaleNote(note, theme);
  // G2 N70: a note's `[[url]]` wraps its whole body in one anchor inside the group (`danozo-79-nunu375`).
  const inner = note.url === undefined ? raw : linkWrap(raw, note.url);
  return wrapEntity(note.id, note.uid, note.id, false, inner);
}
