/**
 * `Rose#getHtmlColor(skin, stereotype, colorParam)` over `SkinParam#getHtmlColor`: the stereotype's own
 * `<param>color<<label>>`, then `<param>color`, else the parameter's default. `background` and `arrowHead` read
 * `transparent`/`none` as transparent. Moved from `GroupMakerActivity` (ssd T8), where `SvekEdge#addVisibilityModifier`
 * needs the same lookup for the visibility icon's colour.
 *
 * Port-only: the skin param is read through `getValue` alone. State's and legacy activity's slices answer
 * `getHtmlColor` with `null` (`SkinParamFresh`'s), so the lookup is done here over the block's values, as
 * `SkinParam#getHtmlColor` does.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/skin/rose/Rose.java:68-80
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:390-415, 431
 */
import { HColorSet } from '../klimt/color/HColorSet.js';
import type { Paint } from '../paint.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import { asPaintColor, type PaintColor } from './image/leaf-image-support.js';

/** `getParamName(param, false)`'s suffix. @see SkinParam.java:431 */
const COLOR_SUFFIX = 'color';
/** `ColorParam.background`'s name. @see ColorParam.java:43 */
export const COLOR_PARAM_BACKGROUND = 'background';
/** The two parameters whose `transparent`/`none` is transparent. @see SkinParam.java:403-405 */
const TRANSPARENT_PARAMS: ReadonlySet<string> = new Set([COLOR_PARAM_BACKGROUND, 'arrowHead']);

/** What the lookup reads of a skin param. */
export interface ColorValueSource {
  getValue(key: string): string | null;
}

/** A `ColorParam`: its name and default. */
export interface RoseColorParam {
  readonly name: string;
  readonly defaultValue: Paint;
}

function isTransparent(value: string): boolean {
  return value.toLowerCase() === 'transparent' || value.toLowerCase() === 'none';
}

/**
 * `SkinParam#getHtmlColor(param, null, false)`: `<param>color`, `transparent`/`none` as transparent for `background`
 * and `arrowHead`, any other value through `getColorOrWhite`; `null` when unset. @see SkinParam.java:399-415
 */
export function skinParamHtmlColor(skinParam: ColorValueSource, paramName: string): PaintColor | null {
  const value = skinParam.getValue(`${paramName}${COLOR_SUFFIX}`);
  if (value === null) return null;
  const set = HColorSet.instance();
  if (TRANSPARENT_PARAMS.has(paramName) && isTransparent(value))
    return asPaintColor(set.getColorOrWhite('transparent'));
  return asPaintColor(set.getColorOrWhite(value));
}

/** @see Rose.java:72-80, SkinParam.java:390-415 */
export function roseHtmlColor(
  skinParam: ColorValueSource,
  stereo: Stereotype | undefined,
  param: RoseColorParam,
): PaintColor {
  const set = HColorSet.instance();
  if (stereo !== undefined)
    for (const s of stereo.getMultipleLabels()) {
      const value = skinParam.getValue(`${param.name}${COLOR_SUFFIX}<<${s}>>`);
      if (value !== null) return asPaintColor(set.getColorOrWhite(value));
    }
  const fromParam = skinParamHtmlColor(skinParam, param.name);
  if (fromParam !== null) return fromParam;
  // Every `ColorParam` default is a plain `HColor` constant, never a gradient (ColorParam.java:45-117).
  if (typeof param.defaultValue !== 'string') throw new Error(`ColorParam ${param.name} has a gradient default`);
  return asPaintColor(set.getColorOrWhite(param.defaultValue));
}
