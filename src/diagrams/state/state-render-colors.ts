/**
 * Colour and text helpers of what state still draws itself: a composite's own box (`renderer-composite-box.ts`,
 * `state-cluster-style.ts`) and a note (`renderer-note.ts`). Core draws every leaf box and pseudo-state (#303), so no
 * leaf reads these.
 *
 * The defaults are the `state` style's: fill `#F1F1F1`, border `#181818` at 0.5 (jocela-05-niba392,
 * cekolo-21-gini183), which a composite reads through `InnerStateAutonom.java:100-120`.
 * @see ~/git/plantuml/.../svek/InnerStateAutonom.java
 */
import type { StateNodeGeo } from './state-geo-types.js';
import { resolveColorToSvgHex } from '../../core/klimt/color/HColorSet.js';
import { resolveBareOrBackColor } from '../../core/color-override.js';
import type { Theme } from '../../core/theme.js';
import { parseColor, type Paint } from '../../core/paint.js';

/** Default box fill (`skinparam stateBackgroundColor`'s own terminal
 *  default) — jar-verified jocela-05-niba392 / votoki-67-gufa610 /
 *  gefefe-91-xoge233 / cekolo-21-gini183 (history + choice). */
export const STATE_DEFAULT_BACKGROUND = '#F1F1F1';

/** Box/divider/history/choice border stroke-width — jar-verified for state
 *  directly (not assumed from class's own identical `0.5` default). */
export const STATE_BORDER_STROKE_WIDTH = 0.5;

/**
 * `Colors#getColor(BackGroundColor)` — a per-node `#color`/`#back:color`
 * inline override (`State.color`, the SAME raw grammar `Classifier.color`
 * uses upstream, `CommandCreateState.java:111,123-125`)
 * wins over `fallback`. Jar-verified jocela-05-niba392 (`state state1
 * #red` → `fill="#FF0000"`).
 */
export function resolveStateFill(node: Pick<StateNodeGeo, 'color'>, fallback: Paint): Paint {
  const override = resolveBareOrBackColor(node.color);
  return override !== undefined ? inlineBack(override) : fallback;
}

/**
 * An inline `#a-b` is a gradient, as `HColorSet` splits every colour token (`HColorSet.java:109-116`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/HColorSet.java:109-116
 */
export function inlineBack(token: string): Paint {
  const paint = parseColor(token);
  return typeof paint === 'string' ? resolveColorToSvgHex(paint) : paint;
}

/** stdd T3d: `Style#getUFont` of the `state` style (`EntityImageStateCommon.java:72-80`, `InnerStateAutonom.java:92`,
 *  `ClusterHeader.java:156`): `state { FontName }` (`skinparam state { FontName }`, `FromSkinparamToStyle.java:206`),
 *  else the root's. `SvgGraphics#text` prints it only when it is not the root's (`SvgGraphics.java:726-727`). */
export function stateFontFamily(theme: Pick<Theme, 'colors' | 'fontFamily'>): string {
  return theme.colors.elements?.['state']?.fontFamily ?? theme.fontFamily;
}

/**
 * `fontSize - fontSize/4.5` — the SAME content-independent ascent-from-
 * line-top formula the class engine uses (`class-layout-helpers.ts`'s
 * `fontSpec.size - measurer.getDescent(fontSpec, '')`), reproduced
 * arithmetically here since the renderer has no `StringMeasurer` of its own
 * — every measurer in this codebase returns a content-independent descent
 * (`core/measurer.ts`'s own `getDescent` implementations all ignore their
 * `text` parameter), so this is exact, not an approximation.
 */
export function textAscent(fontSize: number): number {
  return fontSize - fontSize / 4.5;
}
