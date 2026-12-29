/** A core colour as tests name it: `HColorSimple#asString` (`#RRGGBB`), `undefined` for none or a non-plain colour. */
import { HColorSimple } from '../../src/core/klimt/color/HColorSimple.js';

export function hexOf(color: object | undefined | null): string | undefined {
  return color instanceof HColorSimple ? color.asString() : undefined;
}
