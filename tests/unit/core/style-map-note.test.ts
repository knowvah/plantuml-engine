/** The class note's own signature, `{root, element, classDiagram, note}` (`EntityImageNote.java:283-292`), until #304. */
import { describe, it, expect } from 'vitest';
import { computeNoteOverrides } from '../../../src/core/style-map-note.js';
import { styleMap } from '../../helpers/style-map.js';

describe('computeNoteOverrides -- noteCascadeMaximumWidth (G2 N66)', () => {
  it('a bare element { MaximumWidth N } reaches the note (rubecu-40-cixu870 shape)', () => {
    const override = computeNoteOverrides(styleMap({ element: { maximumwidth: '100' } }));
    expect(override.noteCascadeMaximumWidth).toBe(100);
  });

  it('a bare class { MaximumWidth N } does NOT reach noteCascadeMaximumWidth (nufini-44-jofo787 shape)', () => {
    const override = computeNoteOverrides(styleMap({ note: { maximumwidth: '100' }, class: { maximumwidth: '150' } }));
    expect(override.noteCascadeMaximumWidth).toBe(100);
  });

  it('an explicit note { MaximumWidth N } sets the note field', () => {
    const override = computeNoteOverrides(styleMap({ note: { maximumwidth: '100' } }));
    expect(override.noteCascadeMaximumWidth).toBe(100);
  });

  it('ignores a non-numeric MaximumWidth value', () => {
    const override = computeNoteOverrides(styleMap({ note: { maximumwidth: 'nope' } }));
    expect(override.noteCascadeMaximumWidth).toBeUndefined();
  });

  it('absent when no MaximumWidth declaration exists anywhere', () => {
    const override = computeNoteOverrides(styleMap({ note: { backgroundcolor: 'red' } }));
    expect(override.noteCascadeMaximumWidth).toBeUndefined();
  });
});

describe('computeNoteOverrides -- noteCascadeFontColor (G2 N67 item 49)', () => {
  it('an explicit note { Fontcolor red } sets the note field (nufini-44-jofo787 shape)', () => {
    const override = computeNoteOverrides(styleMap({ note: { fontcolor: 'red' }, class: { fontcolor: 'green' } }));
    expect(override.noteCascadeFontColor).toBe('#FF0000');
  });

  it('a bare element { FontColor N } reaches the note (rubecu-40-cixu870 shape)', () => {
    const override = computeNoteOverrides(styleMap({ element: { fontcolor: 'blue' } }));
    expect(override.noteCascadeFontColor).toBe('#0000FF');
  });

  it('a bare class { FontColor N } does NOT reach noteCascadeFontColor', () => {
    const override = computeNoteOverrides(styleMap({ class: { fontcolor: 'green' } }));
    expect(override.noteCascadeFontColor).toBeUndefined();
  });

  it("resolves the #?light:dark conditional-color ternary against the note's own default background", () => {
    const override = computeNoteOverrides(styleMap({ note: { fontcolor: '#?black:white' } }));
    // NOTE_FILL (#FEFFDD) is a light background by YIQ -- picks colorLight.
    expect(override.noteCascadeFontColor).toBe('#000000');
  });

  it('ignores a non-resolvable FontColor value', () => {
    const override = computeNoteOverrides(styleMap({ note: { fontcolor: 'not-a-color' } }));
    expect(override.noteCascadeFontColor).toBeUndefined();
  });

  it('absent when no FontColor declaration exists anywhere', () => {
    const override = computeNoteOverrides(styleMap({ note: { backgroundcolor: 'red' } }));
    expect(override.noteCascadeFontColor).toBeUndefined();
  });
});

describe('computeNoteOverrides -- skinparam wrapWidth, border and hyperlinks', () => {
  it('skinparam wrapWidth is the note width where no style reaches the note', () => {
    expect(computeNoteOverrides(styleMap({}), 300)).toEqual({ noteCascadeMaximumWidth: 300 });
    expect(computeNoteOverrides(styleMap({ class: { maximumwidth: '150' } }), 300).noteCascadeMaximumWidth).toBe(300);
    expect(computeNoteOverrides(styleMap({ element: { maximumwidth: '100' } }), 300).noteCascadeMaximumWidth).toBe(100);
    expect(computeNoteOverrides(styleMap({}))).toEqual({});
  });

  it('note { LineThickness 3; LineColor green }, and nothing from class {}', () => {
    expect(computeNoteOverrides(styleMap({ note: { linethickness: '3', linecolor: 'green' } }))).toEqual({
      noteCascadeLineThickness: 3,
      noteCascadeBorder: '#008000',
    });
    expect(computeNoteOverrides(styleMap({ class: { linethickness: '2', linecolor: 'red' } }))).toEqual({});
  });

  it('classDiagram { LineColor } reaches the border', () => {
    expect(computeNoteOverrides(styleMap({ classdiagram: { linecolor: 'red' } })).noteCascadeBorder).toBe('#FF0000');
  });

  it('a LineThickness that is not a number is ignored', () => {
    expect(computeNoteOverrides(styleMap({ root: { linethickness: 'thick' } }))).toEqual({});
  });

  it('hyperlink colour and underline', () => {
    const style = styleMap({ note: { hyperlinkcolor: 'red', hyperlinkunderlinethickness: '0' } });
    expect(computeNoteOverrides(style)).toEqual({
      noteCascadeHyperlinkColor: '#FF0000',
      noteCascadeHyperlinkUnderlineThickness: 0,
    });
  });
});
