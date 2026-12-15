import { Back } from '../../core/klimt/Back.js';
import type { HColor } from '../../core/style/Value.js';
import { asDrawable } from '../../core/klimt/color/background-relative-color.js';
import type { HColorOrPaint } from '../../core/klimt/color/ColorMapper.js';

/** `(HColorSimple) color`: Java's cast where the port's driver needs a paint. */
function drawable(color: HColor): HColorOrPaint {
  return asDrawable(color);
}

/** `ug.apply(color.bg())`. @see GitCurve.java:104 */
export function back(color: HColor): Back {
  return new Back(drawable(color));
}
