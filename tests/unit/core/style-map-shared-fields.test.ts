/** The corner and state box fields that engines still take off the theme (csq D3). */
import { describe, it, expect } from 'vitest';
import { computeRoundCornerOverride } from '../../../src/core/style-map-round-corner.js';
import { computeStateBoxOverrides } from '../../../src/core/style-map-state-box.js';
import { styleMap } from '../../helpers/style-map.js';

describe('computeRoundCornerOverride', () => {
  it.each(['root', 'element', 'classdiagram', 'class'])('%s { RoundCorner 15 } (dozude Alice1 shape)', (selector) => {
    expect(computeRoundCornerOverride(styleMap({ [selector]: { roundcorner: '15' } }))).toEqual({
      classCascadeRoundCorner: 15,
    });
  });

  it('ignores another element, and a value that is not a number', () => {
    expect(computeRoundCornerOverride(styleMap({ note: { roundcorner: '15' } }))).toEqual({});
    expect(computeRoundCornerOverride(styleMap({ classdiagram: { roundcorner: 'nope' } }))).toEqual({});
  });
});

describe('computeStateBoxOverrides (EntityImageStateCommon.java:60-61,91-98)', () => {
  it('state { LineThickness; RoundCorner } and the hyperlinks of its zones', () => {
    const style = styleMap({
      state: { linethickness: '2', roundcorner: '5' },
      'state.name': { hyperlinkcolor: 'red', hyperlinkunderlinethickness: '0' },
      'state.description': { hyperlinkcolor: 'green' },
    });
    expect(computeStateBoxOverrides(style)).toEqual({
      stateLineThickness: 2,
      stateRoundCorner: 5,
      stateNameHyperlinkColor: '#FF0000',
      stateNameHyperlinkUnderlineThickness: 0,
      stateDescriptionHyperlinkColor: '#008000',
    });
  });

  it('a class declaration, or a value that is not a number, reaches no state field', () => {
    expect(computeStateBoxOverrides(styleMap({ class: { linethickness: '2' } }))).toEqual({});
    expect(computeStateBoxOverrides(styleMap({ state: { linethickness: 'thick' } }))).toEqual({});
  });
});
