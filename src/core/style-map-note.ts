/**
 * The class note's style values, off a raw `StyleMap`. #304 replaces them with the note's own query
 * (`EntityImageNote#getStyle`, `EntityImageNote.java:108-118,283-292`): text colour, border, line thickness, wrap width and
 * hyperlink styles.
 */
import type { StyleMap } from './skinparam.js';
import type { Theme } from './theme.js';
import { cascadeFontColorHex, cascadeHex, cascadeNumber } from './style-map-cascade-color.js';

/** `{root, element, classDiagram, note}`: a note's `getStyleName()` is `classDiagram` (`AbstractEntityImage.java:96`). */
const NOTE_SNAMES = ['root', 'element', 'classdiagram', 'note'] as const;

/** `--note-background` (`plantuml.skin:3`, read at `:350`), what a conditional `FontColor` is resolved against. */
const DEFAULT_NOTE_BACKGROUND = '#FEFFDD';

type NoteOverride = Pick<
  Theme['colors']['graph'],
  | 'noteCascadeFontColor'
  | 'noteCascadeBorder'
  | 'noteCascadeLineThickness'
  | 'noteCascadeMaximumWidth'
  | 'noteCascadeHyperlinkColor'
  | 'noteCascadeHyperlinkUnderlineThickness'
>;

/** `skinparamWrapWidth`: `skinparam wrapWidth` is `element { MaximumWidth }` (`FromSkinparamToStyle.java:250`), below
 *  any `<style>` declaration here. */
export function computeNoteOverrides(styleMap: StyleMap, skinparamWrapWidth?: number): NoteOverride {
  const values: { [K in keyof NoteOverride]: NoteOverride[K] | undefined } = {
    noteCascadeFontColor: cascadeFontColorHex(styleMap, NOTE_SNAMES, DEFAULT_NOTE_BACKGROUND),
    noteCascadeBorder: cascadeHex(styleMap, NOTE_SNAMES, 'linecolor'),
    noteCascadeLineThickness: cascadeNumber(styleMap, NOTE_SNAMES, 'linethickness'),
    noteCascadeMaximumWidth: cascadeNumber(styleMap, NOTE_SNAMES, 'maximumwidth') ?? skinparamWrapWidth,
    noteCascadeHyperlinkColor: cascadeHex(styleMap, NOTE_SNAMES, 'hyperlinkcolor'),
    noteCascadeHyperlinkUnderlineThickness: cascadeNumber(styleMap, NOTE_SNAMES, 'hyperlinkunderlinethickness'),
  };
  return Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined));
}
