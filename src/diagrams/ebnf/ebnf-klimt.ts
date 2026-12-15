/**
 * PORT-ONLY: the `HColor` → paint casts the EBNF tiles need where Java applies a colour straight to a `UGraphic`
 * (`ug.apply(color)`, `ug.apply(color.bg())`). The same seam as `nwdiag/nwdiag-klimt.ts#fore`/`back`.
 */
import { Back } from '../../core/klimt/Back.js';
import { Fore } from '../../core/klimt/Fore.js';
import type { HColor } from '../../core/style/Value.js';
import { asDrawable } from '../../core/klimt/color/background-relative-color.js';
import type { HColorOrPaint } from '../../core/klimt/color/ColorMapper.js';

/** `(HColorSimple) color`: Java's cast where the port's driver needs a paint. */
export function paintOf(color: HColor): HColorOrPaint {
  return asDrawable(color);
}

/** `ug.apply(color)`. */
export function fore(color: HColor): Fore {
  return new Fore(paintOf(color));
}

/** `ug.apply(color.bg())`. */
export function back(color: HColor): Back {
  return new Back(paintOf(color));
}
