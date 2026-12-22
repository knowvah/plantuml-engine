import { describe, it, expect } from 'vitest';
import { computeArrowFontOverride, computeCardinalityFontOverride } from '../../../src/core/style-map-arrow-font.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { styleMap } from '../../helpers/style-map.js';

// `{root,element,classDiagram,arrow,cardinality}` (`GraphvizImageBuilder.java:124-126`).
describe('computeCardinalityFontOverride (T1, D3)', () => {
  it('returns nothing for an empty StyleMap -- the caller keeps the Theme default', () => {
    const override = computeCardinalityFontOverride(styleMap({}));
    expect(override).toEqual({});
  });

  it("camuna-58-veca254's arrow { cardinality { FontSize 10 } } resolves to 10, not arrow's own 14", () => {
    const override = computeCardinalityFontOverride(
      styleMap({
        arrow: { fontcolor: 'blue', fontsize: '14', fontstyle: 'bold' },
        'arrow.cardinality': { fontcolor: 'red', fontsize: '10', fontstyle: 'italic' },
      }),
    );
    expect(override.cardinalityFontSize).toBe(10);
  });

  it('a <style> block setting only arrow { FontSize 14 } (no cardinality block) falls through to 14', () => {
    const override = computeCardinalityFontOverride(styleMap({ arrow: { fontsize: '14' } }));
    expect(override.cardinalityFontSize).toBe(14);
  });

  it('resolves FontName the same way -- arrow.cardinality wins over a plain arrow declaration', () => {
    const override = computeCardinalityFontOverride(
      styleMap({
        arrow: { fontname: 'Arial' },
        'arrow.cardinality': { fontname: 'Courier' },
      }),
    );
    expect(override.cardinalityFontFamily).toBe('Courier');
  });

  it('a bare classDiagram {} cascades down (a genuine CARDINALITY_SNAMES ancestor token), but class {} does not', () => {
    const override = computeCardinalityFontOverride(
      styleMap({ classdiagram: { fontsize: '20' }, class: { fontsize: '30' } }),
    );
    expect(override.cardinalityFontSize).toBe(20);
  });

  it('a bare class {} declaration never leaks into the cardinality font -- class is not an arrow ancestor', () => {
    const override = computeCardinalityFontOverride(styleMap({ class: { fontsize: '30' } }));
    expect(override).toEqual({});
  });

  it("non-numeric FontSize is dropped, matching every sibling cascade's guard", () => {
    const override = computeCardinalityFontOverride(styleMap({ arrow: { fontsize: 'not-a-number' } }));
    expect(override.cardinalityFontSize).toBeUndefined();
  });

  it("defaultTheme's own cardinality font is 13/sans-serif -- the plantuml.skin arrow default (:307/:6), used when no override resolves", () => {
    expect(defaultTheme.cardinalityFontSize).toBe(13);
    expect(defaultTheme.cardinalityFontFamily).toBe('sans-serif');
  });

  // T11 (cdd3, Q-5): camuna-58-veca254's own `<style>` block --
  // `arrow { cardinality { FontStyle italic } } }` -- jar draws every
  // cardinality `<text>` `font-style="italic"`.
  it('camuna-58-veca254: arrow.cardinality { FontStyle italic } resolves cardinalityFontStyle to the raw string', () => {
    const override = computeCardinalityFontOverride(
      styleMap({
        arrow: { fontstyle: 'bold' },
        'arrow.cardinality': { fontstyle: 'italic' },
      }),
    );
    expect(override.cardinalityFontStyle).toBe('italic');
  });

  it('a bare arrow { FontStyle bold } (no cardinality block) falls through -- GraphvizImageBuilder.java:124-126 subset-match', () => {
    const override = computeCardinalityFontOverride(styleMap({ arrow: { fontstyle: 'bold' } }));
    expect(override.cardinalityFontStyle).toBe('bold');
  });

  it('no FontStyle declared at all leaves cardinalityFontStyle undefined', () => {
    const override = computeCardinalityFontOverride(styleMap({ arrow: { fontsize: '10' } }));
    expect(override.cardinalityFontStyle).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// T2 (edge-label-box-followups, D3): `computeArrowFontOverride` --
// `{root,element,classDiagram,arrow}` (`GraphvizImageBuilder.java:234-235`,
// SvekEdge's `labelFont`). Building block only -- no caller yet (D4/Batch 3
// wires it).
// ---------------------------------------------------------------------------
describe('computeArrowFontOverride (T2, D3)', () => {
  it('returns nothing for an empty StyleMap -- the caller keeps the Theme default', () => {
    expect(computeArrowFontOverride(styleMap({}))).toEqual({});
  });

  it('camuna shape: arrow { FontSize 14  FontStyle bold } resolves size/style, no family', () => {
    const override = computeArrowFontOverride(styleMap({ arrow: { fontsize: '14', fontstyle: 'bold' } }));
    expect(override).toEqual({ arrowFontSize: 14, arrowFontStyle: 'bold' });
  });

  it('arrow { cardinality { FontSize 10 } } alone (no plain arrow FontSize) does NOT leak into the arrow font', () => {
    const override = computeArrowFontOverride(styleMap({ 'arrow.cardinality': { fontsize: '10' } }));
    expect(override).toEqual({});
  });

  it('a plain arrow { FontSize N } declaration is NOT shadowed by a sibling arrow.cardinality block', () => {
    const override = computeArrowFontOverride(
      styleMap({
        arrow: { fontsize: '14' },
        'arrow.cardinality': { fontsize: '10' },
      }),
    );
    expect(override.arrowFontSize).toBe(14);
  });

  it('ticuxa shape: resolves FontName alongside FontSize/FontStyle', () => {
    const override = computeArrowFontOverride(
      styleMap({ arrow: { fontsize: '58', fontname: 'Courier', fontstyle: 'italic' } }),
    );
    expect(override).toEqual({
      arrowFontSize: 58,
      arrowFontFamily: 'Courier',
      arrowFontStyle: 'italic',
    });
  });

  it('a bare class {} declaration never leaks into the arrow font -- class is not an arrow ancestor', () => {
    expect(computeArrowFontOverride(styleMap({ class: { fontsize: '30' } }))).toEqual({});
  });

  it("non-numeric FontSize is dropped, matching every sibling cascade's guard", () => {
    const override = computeArrowFontOverride(styleMap({ arrow: { fontsize: 'not-a-number' } }));
    expect(override.arrowFontSize).toBeUndefined();
  });
});

// ---------------------------------------------------------------------------
// SI26 T2 (D4/D5): `arrow { FontColor }` / `arrow { cardinality { FontColor } }`
// -- oracle experiment ids refer to `plans/arrow-label-font-colour/
// decisions.md`. Precedence is `resolveStyleCascade`'s source-order walk
// (`StyleIndex#computeMergedStyle`, `style/StyleIndex.java:220-229`),
// no specificity: i/k/l/m fall out with no new logic.
// ---------------------------------------------------------------------------
describe('computeArrowFontOverride / computeCardinalityFontOverride -- FontColor (SI26 T2)', () => {
  it('f/e: arrow { FontColor blue } -> arrowFontColor #0000FF, cardinality colour absent (inherits)', () => {
    const map = styleMap({ arrow: { fontcolor: 'blue' } });
    expect(computeArrowFontOverride(map).arrowFontColor).toBe('#0000FF');
    // CARDINALITY_SNAMES is a superset of ARROW_SNAMES, so the bare `arrow`
    // declaration satisfies it too -- the cardinality override CARRIES it.
    // `resolveCardinalityFontColor`'s `?? arrow` covers the absent case.
    expect(computeCardinalityFontOverride(map).cardinalityFontColor).toBe('#0000FF');
  });

  it('camuna: arrow { FontColor Blue ... cardinality { FontColor red } } -> #0000FF and #FF0000', () => {
    const map = styleMap({
      arrow: { fontcolor: 'Blue', fontsize: '14', fontstyle: 'bold' },
      'arrow.cardinality': { fontcolor: 'red', fontsize: '10', fontstyle: 'italic' },
    });
    expect(computeArrowFontOverride(map).arrowFontColor).toBe('#0000FF');
    expect(computeCardinalityFontOverride(map).cardinalityFontColor).toBe('#FF0000');
  });

  it('with a background, #?light:dark resolves against it; without one the plain path runs', () => {
    const map = styleMap({ arrow: { fontcolor: '#?red:green' } });
    expect(computeArrowFontOverride(map, [], '#FFFFFF').arrowFontColor).toBe('#FF0000');
    expect(computeArrowFontOverride(map, [], '#000000').arrowFontColor).toBe('#008000');
    expect(computeCardinalityFontOverride(map, [], '#000000').cardinalityFontColor).toBe('#008000');
    // `cascadeHex` (no background) drops the unresolvable-as-plain token.
    expect(computeArrowFontOverride(map).arrowFontColor).toBeUndefined();
  });

  it('a StyleMap that never touches arrow yields no colour field on either override', () => {
    const map = styleMap({ class: { fontcolor: 'red' } });
    expect(computeArrowFontOverride(map)).toEqual({});
    expect(computeCardinalityFontOverride(map)).toEqual({});
  });
});
