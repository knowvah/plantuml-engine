/**
 * The arrow-label font, off a raw `StyleMap`, as theme fields: `arrow-label-font.ts` is their one reader, for the
 * engines that take a link's font off the theme. The cardinality font is core's (`svek-edge-texts.ts#cardinalityFontOf`).
 */
import type { StyleMap } from './skinparam.js';
import { resolveStyleCascade } from './style-map-element.js';
import { ARROW_SNAMES, cascadeHex, cascadeFontColorHex } from './style-map-cascade-color.js';

/** SI26 D4: `arrow { FontColor }`
 *  (`GraphvizImageBuilder.java:234-241`; skinparam twin `FromSkinparamToStyle
 *  .java:149,424-429`), merged last-declared-wins by `StyleIndex
 *  #computeMergedStyle` (`style/StyleIndex.java:220-229`) = `resolveStyle
 *  Cascade`'s source-order walk, no specificity. With `backgroundHex` (the
 *  canvas the label paints on) `#?light:dark` resolves via {@link
 *  cascadeFontColorHex}; without one, plain {@link cascadeHex}. */
function cascadeArrowFontColor(
  styleMap: StyleMap,
  snames: readonly string[],
  stereotypeTags: readonly string[],
  backgroundHex: string | undefined,
): string | undefined {
  return backgroundHex === undefined
    ? cascadeHex(styleMap, snames, 'fontcolor', stereotypeTags)
    : cascadeFontColorHex(styleMap, snames, backgroundHex, stereotypeTags);
}

/** D3: arrow `labelFont` (`GraphvizImageBuilder.java:234-235`); `fontstyle` rides UNPARSED -- `arrow-label-font.ts` is the ONE reader (`klimt/font/FontStyle.java`). SI26: `arrowFontColor` via {@link cascadeArrowFontColor}. */
export function computeArrowFontOverride(
  styleMap: StyleMap,
  stereotypeTags: readonly string[] = [],
  backgroundHex?: string,
): { arrowFontSize?: number; arrowFontFamily?: string; arrowFontStyle?: string; arrowFontColor?: string } {
  const size = Number(resolveStyleCascade(styleMap, ARROW_SNAMES, 'fontsize', stereotypeTags));
  const family = resolveStyleCascade(styleMap, ARROW_SNAMES, 'fontname', stereotypeTags);
  const style = resolveStyleCascade(styleMap, ARROW_SNAMES, 'fontstyle', stereotypeTags);
  const color = cascadeArrowFontColor(styleMap, ARROW_SNAMES, stereotypeTags, backgroundHex);
  return {
    ...(Number.isFinite(size) && size > 0 ? { arrowFontSize: size } : {}),
    ...(family !== undefined ? { arrowFontFamily: family } : {}),
    ...(style !== undefined ? { arrowFontStyle: style } : {}),
    ...(color !== undefined ? { arrowFontColor: color } : {}),
  };
}
