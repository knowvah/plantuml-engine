/**
 * `labelText` of a link with a `note on link`, for the drawing half's string-based label: the note block merged with
 * `labelOnly`, LEFT/RIGHT side by side (vertically centred), TOP/BOTTOM stacked (horizontally centred). Moved out of
 * `SvekEdge.ts` (ssd T9), which must not grow.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:318-325
 */
import { HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import { VerticalAlignment } from '../klimt/geom/VerticalAlignment.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { TextBlockUtils } from '../klimt/shape/TextBlockUtils.js';
import type { SvekLinkNotePosition } from './SvekEdge.js';

/** @see SvekEdge.java:318-325 */
export function mergeNote(labelOnly: TextBlock, note: TextBlock, position: SvekLinkNotePosition): TextBlock {
  switch (position) {
    case 'left':
      return TextBlockUtils.mergeLR(note, labelOnly, VerticalAlignment.CENTER);
    case 'right':
      return TextBlockUtils.mergeLR(labelOnly, note, VerticalAlignment.CENTER);
    case 'top':
      return TextBlockUtils.mergeTB(note, labelOnly, HorizontalAlignment.CENTER);
    case 'bottom':
      return TextBlockUtils.mergeTB(labelOnly, note, HorizontalAlignment.CENTER);
  }
}
