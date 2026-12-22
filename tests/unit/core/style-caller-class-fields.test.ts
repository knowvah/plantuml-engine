/**
 * The document's class declarations as theme fields, for a caller that replaced `colors.elements` (#312). Every colour is
 * what the jar draws for the declaration named in the case.
 */
import { describe, it, expect } from 'vitest';
import { withClassFieldsForCaller } from '../../../src/core/style-caller-class-fields.js';
import { defaultTheme, type Theme } from '../../../src/core/theme.js';
import type { StyleMap } from '../../../src/core/skinparam.js';
import type { StyleSkinparamSegment } from '../../../src/core/style-skinparam-segments.js';
import { styleMap } from '../../helpers/style-map.js';

const styleRun = (map: StyleMap): StyleSkinparamSegment => ({ kind: 'style', styleMap: map });
const skinparamRun = (entries: Record<string, string>): StyleSkinparamSegment => ({
  kind: 'skinparam',
  entries: new Map(Object.entries(entries)),
});

/** The graph fields one `<style>` run leaves on the default theme. */
function classFields(map: StyleMap): Theme['colors']['graph'] {
  return withClassFieldsForCaller(defaultTheme, [styleRun(map)]).colors.graph;
}

describe('withClassFieldsForCaller (G2 N36)', () => {
  it('resolves a bare classDiagram {} BackGroundColor to hex (cilaba-36-zogi212 shape)', () => {
    const override = classFields(styleMap({ classdiagram: { backgroundcolor: 'Green' } }));
    expect(override.classCascadeBackground).toBe('#008000');
  });

  it('resolves root/classDiagram/class BackGroundColor/LineColor/FontColor together (bikuka-40-pezi068 shape)', () => {
    const override = classFields(
      styleMap({
        root: { fontcolor: 'Blue', backgroundcolor: 'Red' },
        classdiagram: { backgroundcolor: 'Green', linecolor: 'yellow' },
        class: { linecolor: 'lightblue' },
      }),
    );
    expect(override.classCascadeBackground).toBe('#008000'); // classDiagram wins over root
    expect(override.classCascadeBorder).toBe('#ADD8E6'); // class (lightblue) wins over classDiagram (yellow)
    expect(override.classCascadeFontColor).toBe('#0000FF'); // root only source of FontColor
    expect(override.classCascadeArrowColor).toBe('#FFFF00'); // classDiagram's LineColor, arrow has no class-level override
    expect(override.spotCascadeBackground).toBe('#FF0000'); // root only (classDiagram excluded from spot signature)
    expect(override.spotCascadeFont).toBe('#0000FF');
  });

  it('a nested classDiagram.class selector reaches the same fields as a bare class {} (fumalu/bajula shape)', () => {
    const override = classFields(styleMap({ 'classdiagram.class': { fontcolor: 'blue', backgroundcolor: 'yellow' } }));
    expect(override.classCascadeBackground).toBe('#FFFF00');
    expect(override.classCascadeFontColor).toBe('#0000FF');
  });

  it('a header-nested override wins for classCascadeHeaderFontColor but not classCascadeFontColor (momaku-69-duxe918 shape)', () => {
    const override = classFields(
      styleMap({
        'classdiagram.class': { fontcolor: 'blue' },
        'classdiagram.class.header': { fontcolor: 'violet' },
      }),
    );
    expect(override.classCascadeFontColor).toBe('#0000FF');
    expect(override.classCascadeHeaderFontColor).toBe('#EE82EE');
  });

  it('a header-nested BackgroundColor override sets classCascadeHeaderBackground, distinct from classCascadeBackground (fumalu-64-vude116 shape; jar EntityImageClassHeader.java:93-101, EntityImageClass.java:204-208)', () => {
    const override = classFields(
      styleMap({
        'classdiagram.class': { backgroundcolor: 'yellow' },
        'classdiagram.class.header': { backgroundcolor: 'red' },
      }),
    );
    expect(override.classCascadeBackground).toBe('#FFFF00');
    expect(override.classCascadeHeaderBackground).toBe('#FF0000');
  });

  it('an arrow-scoped nested selector under classDiagram sets classCascadeArrowColor (rakici-44-tivo701 shape)', () => {
    const override = classFields(styleMap({ 'classdiagram.arrow': { linecolor: 'blue' } }));
    expect(override.classCascadeArrowColor).toBe('#0000FF');
  });

  it('leaves the graph fields unchanged for a StyleMap with no matching selectors', () => {
    const override = classFields(styleMap({ database: { backgroundcolor: '#000' } }));
    expect(override).toEqual(defaultTheme.colors.graph);
  });

  it('a bare document {} selector never leaks into any class-cascade field', () => {
    const override = classFields(styleMap({ document: { backgroundcolor: 'Navy' } }));
    expect(override).toEqual(defaultTheme.colors.graph);
  });
});

describe('withClassFieldsForCaller -- unresolvable color guard (G2 N36 regression)', () => {
  // G2 N48 (item 29): `#?light:dark[:transparent]` (`HColorScheme`) is no
  // longer an "unresolvable" token discarded by the N36 guard -- it is now
  // RESOLVED against the classifier's own local background
  // (`cascadeFontColorHex`/`resolveConditionalColor`, `plans/g2-class-svg
  // /ledger.md` N48). These two cases pre-date that mechanism and asserted
  // the OLD "discard, fall back to caller's own default" behavior;
  // corrected in place to the jar-verified resolved values (diagnosis.md:
  // a PRE-fix-encoded test, not a live regression -- both fixtures cited
  // in their own titles, `xalaco-64-vuzu312`/(unnamed), now render
  // zero-diff against the real jar oracle with these exact values).
  it("resolves jar's `#?black:white` conditional-color ternary against the DEFAULT classifier background (xalaco-64-vuzu312 shape, no BackgroundColor override -- light, not dark -- picks colorLight)", () => {
    const override = classFields(styleMap({ root: { fontcolor: '#?black:white' } }));
    expect(override.classCascadeFontColor).toBe('#000000');
  });

  it('resolves `#?black:white` against an explicit BackgroundColor override on the SAME declaration (Red is dark by YIQ -- picks colorDark)', () => {
    const override = classFields(styleMap({ root: { fontcolor: '#?black:white', backgroundcolor: 'Red' } }));
    expect(override.classCascadeFontColor).toBe('#FFFFFF');
    expect(override.classCascadeBackground).toBe('#FF0000');
  });

  it('still resolves the transparent keyword (not swallowed by the unresolvable-color guard)', () => {
    const override = classFields(styleMap({ classdiagram: { backgroundcolor: 'transparent' } }));
    expect(override.classCascadeBackground).toBe('#00000000');
  });
});

describe('withClassFieldsForCaller -- MaximumWidth word-wrap (G2 N65 item 35)', () => {
  it('a bare class { MaximumWidth N } sets BOTH the member and header fields to the same value (nucite/nufini shape)', () => {
    const override = classFields(styleMap({ class: { maximumwidth: '150' } }));
    expect(override.classCascadeMaximumWidth).toBe(150);
    expect(override.classCascadeHeaderMaximumWidth).toBe(150);
  });

  it('a header-nested override wins for classCascadeHeaderMaximumWidth but not classCascadeMaximumWidth', () => {
    const override = classFields(
      styleMap({
        class: { maximumwidth: '150' },
        'class.header': { maximumwidth: '80' },
      }),
    );
    expect(override.classCascadeMaximumWidth).toBe(150);
    expect(override.classCascadeHeaderMaximumWidth).toBe(80);
  });

  it('ignores a non-numeric MaximumWidth value', () => {
    const override = classFields(styleMap({ class: { maximumwidth: 'nope' } }));
    expect(override.classCascadeMaximumWidth).toBeUndefined();
    expect(override.classCascadeHeaderMaximumWidth).toBeUndefined();
  });

  it('absent when no MaximumWidth declaration exists anywhere', () => {
    const override = classFields(styleMap({ class: { backgroundcolor: 'red' } }));
    expect(override.classCascadeMaximumWidth).toBeUndefined();
    expect(override.classCascadeHeaderMaximumWidth).toBeUndefined();
  });
});

describe('withClassFieldsForCaller -- FontSize/FontStyle (cdd-B7FU-R3)', () => {
  it('a bare class { FontSize N } sets classCascadeFontSize only, not the header field', () => {
    const override = classFields(styleMap({ class: { fontsize: '18' } }));
    expect(override.classCascadeFontSize).toBe(18);
  });

  it('a bare class { FontStyle italic } sets classCascadeFontItalic true, FontBold false/absent', () => {
    const override = classFields(styleMap({ class: { fontstyle: 'italic' } }));
    expect(override.classCascadeFontItalic).toBe(true);
    expect(override.classCascadeFontBold).toBe(false);
  });

  it('a bare class { FontStyle bold } sets classCascadeFontBold true, FontItalic false', () => {
    const override = classFields(styleMap({ class: { fontstyle: 'bold' } }));
    expect(override.classCascadeFontBold).toBe(true);
    expect(override.classCascadeFontItalic).toBe(false);
  });

  it('a combined "bold italic" value sets BOTH flags true', () => {
    const override = classFields(styleMap({ class: { fontstyle: 'bold italic' } }));
    expect(override.classCascadeFontBold).toBe(true);
    expect(override.classCascadeFontItalic).toBe(true);
  });

  it('a header-nested FontStyle wins for classCascadeHeaderFontBold/Italic but not the plain fields (ropera-76-jico895 shape)', () => {
    const override = classFields(
      styleMap({
        class: { fontstyle: 'italic', fontsize: '18' },
        'class.header': { fontstyle: 'bold', fontsize: '14' },
      }),
    );
    expect(override.classCascadeFontItalic).toBe(true);
    expect(override.classCascadeFontBold).toBe(false);
    expect(override.classCascadeFontSize).toBe(18);
    expect(override.classCascadeHeaderFontBold).toBe(true);
    expect(override.classCascadeHeaderFontItalic).toBe(false);
    expect(override.classCascadeHeaderFontSize).toBe(14);
  });

  it('with no header-nested FontStyle, the header field is absent (caller falls back to the plain value)', () => {
    const override = classFields(styleMap({ class: { fontstyle: 'italic' } }));
    expect(override.classCascadeHeaderFontBold).toBeUndefined();
    expect(override.classCascadeHeaderFontItalic).toBeUndefined();
  });

  it('ignores a non-numeric FontSize value', () => {
    const override = classFields(styleMap({ class: { fontsize: 'nope' } }));
    expect(override.classCascadeFontSize).toBeUndefined();
  });

  it('absent when no FontSize/FontStyle declaration exists anywhere', () => {
    const override = classFields(styleMap({ class: { backgroundcolor: 'red' } }));
    expect(override.classCascadeFontSize).toBeUndefined();
    expect(override.classCascadeFontBold).toBeUndefined();
    expect(override.classCascadeFontItalic).toBeUndefined();
    expect(override.classCascadeHeaderFontBold).toBeUndefined();
    expect(override.classCascadeHeaderFontItalic).toBeUndefined();
  });
});

describe('withClassFieldsForCaller -- classTagCascade (G2 N37)', () => {
  it('resolves BackgroundColor/RoundCorner/FontColor/FontStyle for a nested .tagname (dozude shape)', () => {
    const override = classFields(
      styleMap({
        classdiagram: { roundcorner: '15' },
        'classdiagram..mystyle': {
          roundcorner: '5',
          backgroundcolor: 'cyan',
          fontstyle: 'Bold',
          fontcolor: 'red',
        },
      }),
    );
    expect(override.classTagCascade?.mystyle).toEqual({
      background: '#00FFFF',
      roundCorner: 5,
      fontColor: '#FF0000',
      fontBold: true,
      fontItalic: false,
    });
  });

  it('resolves TWO distinct tags to DIFFERENT entries (rakici-44-tivo701 shape)', () => {
    const override = classFields(
      styleMap({
        'classdiagram..x': { backgroundcolor: '#00ffff' },
        'classdiagram..y': { backgroundcolor: '#ff0000' },
      }),
    );
    expect(override.classTagCascade?.x?.background).toBe('#00FFFF');
    expect(override.classTagCascade?.y?.background).toBe('#FF0000');
  });

  it('a tag with NO class-relevant declaration contributes no entry', () => {
    const override = classFields(styleMap({ 'note..faint': { backgroundcolor: 'red' } }));
    expect(override.classTagCascade).toBeUndefined();
  });
});

describe('withClassFieldsForCaller -- visibilityIcon cascade (cdd2-T8, S-7)', () => {
  it('a nested visibilityIcon.protected block sets both colour cascades (tuguku-78-zega630 shape)', () => {
    const override = classFields(
      styleMap({
        'visibilityicon.protected': { linecolor: 'DarkGoldenRod', backgroundcolor: 'DarkGoldenRod' },
      }),
    );
    expect(override.visibilityIconLineCascade).toEqual({ protected: '#B8860B' });
    expect(override.visibilityIconBackgroundCascade).toEqual({ protected: '#B8860B' });
  });

  it('only the declared kind is populated -- public is untouched', () => {
    const override = classFields(styleMap({ 'visibilityicon.protected': { linecolor: 'red' } }));
    expect(override.visibilityIconLineCascade).toEqual({ protected: '#FF0000' });
    expect(override.visibilityIconLineCascade?.public).toBeUndefined();
  });

  it('a bare visibilityIcon {} block (no nested kind) cascades to every kind', () => {
    const override = classFields(styleMap({ visibilityicon: { linecolor: 'blue' } }));
    expect(override.visibilityIconLineCascade).toEqual({
      public: '#0000FF',
      private: '#0000FF',
      protected: '#0000FF',
      package: '#0000FF',
      iemandatory: '#0000FF',
    });
  });

  it('a StyleMap that never touches visibilityIcon yields no cascade field', () => {
    const override = classFields(styleMap({ class: { fontcolor: 'red' } }));
    expect(override.visibilityIconLineCascade).toBeUndefined();
    expect(override.visibilityIconBackgroundCascade).toBeUndefined();
  });
});

describe('withClassFieldsForCaller -- the generic box, the qualifier, the stroke and the links', () => {
  it('camuna-58-veca254: class { generic { BackgroundColor purple } } is #800080', () => {
    const graph = classFields(
      styleMap({ class: { backgroundcolor: 'yellow' }, 'class.generic': { backgroundcolor: 'purple' } }),
    );
    expect(graph.genericCascadeBackground).toBe('#800080');
    expect(graph.classCascadeBackground).toBe('#FFFF00');
  });

  it('a bare class {} reaches the generic box, whose signature holds the class one', () => {
    const graph = classFields(styleMap({ class: { backgroundcolor: 'yellow', linecolor: 'blue' } }));
    expect(graph.genericCascadeBackground).toBe('#FFFF00');
    expect(graph.genericCascadeBorder).toBe('#0000FF');
  });

  it('classDiagram { generic { LineColor } } sets the border alone', () => {
    const graph = classFields(styleMap({ 'classdiagram.generic': { linecolor: 'red' } }));
    expect(graph.genericCascadeBorder).toBe('#FF0000');
    expect(graph.genericCascadeBackground).toBeUndefined();
  });

  it('class { qualified {} } sets the qualifier, its conditional text on its own fill', () => {
    const graph = classFields(
      styleMap({ 'class.qualified': { backgroundcolor: 'black', linecolor: 'red', fontcolor: '#?black:white' } }),
    );
    expect(graph.classCascadeQualifiedBackground).toBe('#000000');
    expect(graph.classCascadeQualifiedBorder).toBe('#FF0000');
    expect(graph.classCascadeQualifiedFontColor).toBe('#FFFFFF');
  });

  it('LineThickness of the class, and none for a value that is not a number', () => {
    expect(classFields(styleMap({ class: { linethickness: '2' } })).classCascadeLineThickness).toBe(2);
    expect(classFields(styleMap({ root: { linethickness: 'thick' } })).classCascadeLineThickness).toBeUndefined();
  });

  it('root { LineThickness } reaches the class', () => {
    expect(classFields(styleMap({ root: { linethickness: '1.0' } })).classCascadeLineThickness).toBe(1);
  });

  it('a FontSize of 0 or less sets no size', () => {
    for (const fontsize of ['0', '-3']) {
      const graph = classFields(styleMap({ class: { fontsize } }));
      expect([graph.classCascadeFontSize, graph.classCascadeHeaderFontSize]).toEqual([undefined, undefined]);
    }
    expect(classFields(styleMap({ class: { fontsize: '9' } })).classCascadeFontSize).toBe(9);
  });

  it('a bare element { } reaches the members and the name', () => {
    const graph = classFields(styleMap({ element: { maximumwidth: '100', fontcolor: 'blue' } }));
    expect([graph.classCascadeMaximumWidth, graph.classCascadeHeaderMaximumWidth]).toEqual([100, 100]);
    expect([graph.classCascadeFontColor, graph.classCascadeHeaderFontColor]).toEqual(['#0000FF', '#0000FF']);
  });

  it('hyperlink colour and underline, for the members and for the name', () => {
    const graph = classFields(
      styleMap({
        class: { hyperlinkcolor: 'red', hyperlinkunderlinethickness: '0' },
        'class.header': { hyperlinkcolor: 'green' },
      }),
    );
    expect(graph.classCascadeHyperlinkColor).toBe('#FF0000');
    expect(graph.classCascadeHyperlinkUnderlineThickness).toBe(0);
    expect(graph.classCascadeHeaderHyperlinkColor).toBe('#008000');
  });

  it('a tagged arrow keeps its own colour and thickness', () => {
    const graph = classFields(styleMap({ 'arrow..t': { linecolor: 'red', linethickness: '3' } }));
    expect(graph.arrowTagCascade).toEqual({ t: { color: '#FF0000', thickness: 3 } });
  });
});

describe('withClassFieldsForCaller -- run order (SkinParam.java:227-234)', () => {
  const graphOf = (...segments: StyleSkinparamSegment[]): Theme['colors']['graph'] =>
    withClassFieldsForCaller(defaultTheme, segments).colors.graph;

  it.each([
    ['arrowColor', 'arrow', 'linecolor', 'classCascadeArrowColor'],
    ['classBackgroundColor', 'class', 'backgroundcolor', 'classCascadeBackground'],
    ['classBackgroundColor', 'class', 'backgroundcolor', 'classCascadeHeaderBackground'],
    ['classBorderColor', 'class', 'linecolor', 'classCascadeBorder'],
    ['classFontColor', 'class', 'fontcolor', 'classCascadeHeaderFontColor'],
    ['classAttributeFontColor', 'class', 'fontcolor', 'classCascadeFontColor'],
  ] as const)('a later skinparam %s drops what %s { %s } wrote', (key, selector, property, field) => {
    const style = styleRun(styleMap({ [selector]: { [property]: 'red' } }));
    expect(graphOf(style)[field]).toBe('#FF0000');
    expect(graphOf(style, skinparamRun({ [key]: 'blue' }))[field]).toBeUndefined();
    expect(graphOf(skinparamRun({ [key]: 'blue' }), style)[field]).toBe('#FF0000');
  });

  it('a later skinparam classFontStyle drops the name face and keeps the member one', () => {
    const style = styleRun(styleMap({ class: { fontstyle: 'plain' }, 'class.header': { fontstyle: 'bold' } }));
    const graph = graphOf(style, skinparamRun({ classFontStyle: 'italic' }));
    expect(graphOf(style).classCascadeHeaderFontBold).toBe(true);
    expect(graph.classCascadeHeaderFontBold).toBeUndefined();
    expect(graph.classCascadeFontBold).toBe(false);
  });

  it('a later skinparam classFontSize drops the name size and keeps the member size', () => {
    const graph = graphOf(styleRun(styleMap({ class: { fontsize: '20' } })), skinparamRun({ classFontSize: '9' }));
    expect(graph.classCascadeHeaderFontSize).toBeUndefined();
    expect(graph.classCascadeFontSize).toBe(20);
  });

  it('a style LineThickness wins over an earlier skinparam classBorderThickness, and loses to a later one', () => {
    const theme = deepBorder(4);
    const style = styleRun(styleMap({ class: { linethickness: '2' } }));
    const run = skinparamRun({ classBorderThickness: '4' });
    expect(withClassFieldsForCaller(theme, [run, style]).colors.graph.classBorderThickness).toBeUndefined();
    expect(withClassFieldsForCaller(theme, [style, run]).colors.graph.classBorderThickness).toBe(4);
  });

  it('the later of two style runs wins per field', () => {
    const graph = graphOf(
      styleRun(styleMap({ class: { backgroundcolor: 'red', linecolor: 'blue' } })),
      styleRun(styleMap({ class: { backgroundcolor: 'green' } })),
    );
    expect(graph.classCascadeBackground).toBe('#008000');
    expect(graph.classCascadeBorder).toBe('#0000FF');
  });
});

describe('withClassFieldsForCaller -- skinparam wrapWidth (FromSkinparamToStyle.java:250)', () => {
  const wrapped = { ...defaultTheme, wrapWidth: 300 };

  it('is the width of the name and the members where no style declares one', () => {
    const { graph } = withClassFieldsForCaller(wrapped, []).colors;
    expect(graph.classCascadeMaximumWidth).toBe(300);
    expect(graph.classCascadeHeaderMaximumWidth).toBe(300);
  });

  it('stands below class { MaximumWidth }', () => {
    const { graph } = withClassFieldsForCaller(wrapped, [
      styleRun(styleMap({ class: { maximumwidth: '150' } })),
    ]).colors;
    expect(graph.classCascadeMaximumWidth).toBe(150);
    expect(graph.classCascadeHeaderMaximumWidth).toBe(150);
  });

  it('stands below element { MaximumWidth } too', () => {
    const { graph } = withClassFieldsForCaller(wrapped, [
      styleRun(styleMap({ element: { maximumwidth: '100' } })),
    ]).colors;
    expect([graph.classCascadeMaximumWidth, graph.classCascadeHeaderMaximumWidth]).toEqual([100, 100]);
  });
});

function deepBorder(classBorderThickness: number): Theme {
  const graph = { ...defaultTheme.colors.graph, classBorderThickness };
  return { ...defaultTheme, colors: { ...defaultTheme.colors, graph } };
}
