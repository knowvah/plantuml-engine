/**
 * `transparent` and `background` (any case, with or without `#`) are `HColors.none()`, the colour
 * `XColor(0, 0, 0, 0)` (`HColorSet.java:78-92`, `HColors.java:129-135` at b066ee08c), for the seven colour
 * builtins, which read it through `HColorSet#getColor` (`ReverseColor.java:71`, `Darken.java:71`, ...).
 * The expected strings are the jar's, read from a note rendered with `scripts/oracle-render.sh`
 * (`%reverse_color("transparent")` ... `%is_dark("transparent")`).
 */
import { describe, expect, it } from 'vitest';
import { Darken } from '../../../../../src/core/tim/builtin/Darken.js';
import { IsDark } from '../../../../../src/core/tim/builtin/IsDark.js';
import { IsLight } from '../../../../../src/core/tim/builtin/IsLight.js';
import { Lighten } from '../../../../../src/core/tim/builtin/Lighten.js';
import { ReverseColor } from '../../../../../src/core/tim/builtin/ReverseColor.js';
import { ReverseHsluvColor } from '../../../../../src/core/tim/builtin/ReverseHsluvColor.js';
import { TValue } from '../../../../../src/core/tim/expression/TValue.js';
import { LOC, NO_NAMED, fakeContext } from '../../../../helpers/tim-builtin.js';

interface Callable {
  executeReturnFunction(...args: Parameters<ReverseColor['executeReturnFunction']>): TValue;
}

const call = (fn: Callable, ...args: TValue[]): string =>
  fn.executeReturnFunction(fakeContext(), undefined, LOC, args, NO_NAMED).toString();

const KEYWORDS = ['transparent', 'background', '#Transparent', 'BACKGROUND'];

describe.each(KEYWORDS)('the colour keyword %s', (word) => {
  const colour = TValue.fromString(word);
  const ratio = TValue.fromInt(20);
  it('%reverse_color answers white', () => expect(call(new ReverseColor(), colour)).toBe('#FFFFFF'));
  it('%reverse_hsluv_color answers #767676', () => expect(call(new ReverseHsluvColor(), colour)).toBe('#767676'));
  it('%darken answers black', () => expect(call(new Darken(), colour, ratio)).toBe('#000000'));
  it('%lighten answers black', () => expect(call(new Lighten(), colour, ratio)).toBe('#000000'));
  it('%is_dark is true', () => expect(call(new IsDark(), colour)).toBe('1'));
  it('%is_light is false', () => expect(call(new IsLight(), colour)).toBe('0'));
});
