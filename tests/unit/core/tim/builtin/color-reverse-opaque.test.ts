/**
 * `%reverse_color` and `%reverse_hsluv_color` answer an opaque colour, whatever the alpha of the
 * argument: upstream builds `new XColor(r, g, b)` (`ColorOrder.getReverse`, ColorOrder.java:65-68;
 * `ColorUtils.reverseHsluv`, ColorUtils.java:112 at b066ee08c). The expected strings are the jar's,
 * read from the title of an SVG rendered with `scripts/oracle-render.sh` (`title %reverse_color(...)`).
 */
import { describe, expect, it } from 'vitest';
import { TValue } from '../../../../../src/core/tim/expression/TValue.js';
import { ReverseColor } from '../../../../../src/core/tim/builtin/ReverseColor.js';
import { ReverseHsluvColor } from '../../../../../src/core/tim/builtin/ReverseHsluvColor.js';
import { LOC, NO_NAMED, fakeContext } from '../../../../helpers/tim-builtin.js';

const run = (fn: ReverseColor | ReverseHsluvColor, color: string): string =>
  fn.executeReturnFunction(fakeContext(), undefined, LOC, [TValue.fromString(color)], NO_NAMED).toString();

describe('the reverse of a translucent colour', () => {
  it('%reverse_color drops the alpha', () => {
    expect(run(new ReverseColor(), '#80336699')).toBe('#7FCC99');
  });
  it('%reverse_hsluv_color drops the alpha', () => {
    expect(run(new ReverseHsluvColor(), '#80336699')).toBe('#E7A5CC');
  });
});
