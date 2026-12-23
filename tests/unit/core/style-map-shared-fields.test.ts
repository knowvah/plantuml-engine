/** The corner field that engines still take off the theme (csq D3). */
import { describe, it, expect } from 'vitest';
import { computeRoundCornerOverride } from '../../../src/core/style-map-round-corner.js';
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
