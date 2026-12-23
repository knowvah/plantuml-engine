import { describe, it, expect } from 'vitest';
import { computeArrowFontOverride } from '../../../src/core/style-map-arrow-font.js';
import { styleMap } from '../../helpers/style-map.js';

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
describe('computeArrowFontOverride -- FontColor (SI26 T2)', () => {
  it('f/e: arrow { FontColor blue } -> arrowFontColor #0000FF', () => {
    const map = styleMap({ arrow: { fontcolor: 'blue' } });
    expect(computeArrowFontOverride(map).arrowFontColor).toBe('#0000FF');
  });

  it('camuna: arrow { FontColor Blue ... cardinality { FontColor red } } -> #0000FF, not the cardinality red', () => {
    const map = styleMap({
      arrow: { fontcolor: 'Blue', fontsize: '14', fontstyle: 'bold' },
      'arrow.cardinality': { fontcolor: 'red', fontsize: '10', fontstyle: 'italic' },
    });
    expect(computeArrowFontOverride(map).arrowFontColor).toBe('#0000FF');
  });

  it('with a background, #?light:dark resolves against it; without one the plain path runs', () => {
    const map = styleMap({ arrow: { fontcolor: '#?red:green' } });
    expect(computeArrowFontOverride(map, [], '#FFFFFF').arrowFontColor).toBe('#FF0000');
    expect(computeArrowFontOverride(map, [], '#000000').arrowFontColor).toBe('#008000');
    // `cascadeHex` (no background) drops the unresolvable-as-plain token.
    expect(computeArrowFontOverride(map).arrowFontColor).toBeUndefined();
  });

  it('a StyleMap that never touches arrow yields no colour field', () => {
    const map = styleMap({ class: { fontcolor: 'red' } });
    expect(computeArrowFontOverride(map)).toEqual({});
  });
});
