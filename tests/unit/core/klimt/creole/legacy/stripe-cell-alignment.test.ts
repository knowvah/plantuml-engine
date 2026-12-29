/**
 * `StripeSimple#manageCellAlignment`: the one marker a stripe's line may open with.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/creole/legacy/StripeSimple.java:160-197
 */
import { describe, expect, it } from 'vitest';

import { manageCellAlignment } from '../../../../../../src/core/klimt/creole/legacy/stripe-cell-alignment.js';
import { HorizontalAlignment } from '../../../../../../src/core/klimt/geom/HorizontalAlignment.js';

describe('manageCellAlignment', () => {
  it.each([
    ['<l>x', HorizontalAlignment.LEFT],
    ['<left>x', HorizontalAlignment.LEFT],
    ['<c>x', HorizontalAlignment.CENTER],
    ['<center>x', HorizontalAlignment.CENTER],
    ['<r>x', HorizontalAlignment.RIGHT],
    ['<right>x', HorizontalAlignment.RIGHT],
  ])('strips %s and sets its alignment', (line, alignment) => {
    expect(manageCellAlignment(line)).toEqual({ line: 'x', alignment });
  });

  it('keeps what follows the marker, a leading space included', () => {
    expect(manageCellAlignment('<r> right')).toEqual({ line: ' right', alignment: HorizontalAlignment.RIGHT });
  });

  it('strips only the first marker', () => {
    expect(manageCellAlignment('<r><c>x')).toEqual({ line: '<c>x', alignment: HorizontalAlignment.RIGHT });
  });

  it('sets nothing for a line that opens with no marker', () => {
    expect(manageCellAlignment('x <r>')).toEqual({ line: 'x <r>' });
    expect(manageCellAlignment('<b>x</b>')).toEqual({ line: '<b>x</b>' });
    expect(manageCellAlignment('')).toEqual({ line: '' });
  });
});
