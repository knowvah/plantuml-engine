/**
 * The font a legacy `FontParam` is given by `skinparam` lines (`FontConfiguration.create(skinParam, param, stereotype)`):
 * `<param>fontsize<<label>>`, then `<param>fontsize`, then `defaultfontsize`, and the same for the name, the style and
 * the colour. No `<style>` rule is read. A value no line names is absent, and the caller takes the `FontParam`'s own
 * default.
 *
 * Upstream: `skin/SkinParam.java:453-565` (`getFontSize`, `getFontFamily`, `getFontHtmlColor`, `getFontFace`),
 * `klimt/font/FontConfiguration.java#create`.
 */
import { eventuallyRemoveStartingAndEndingDoubleQuote } from '../url/Url.js';
import { colorOrWhite, resolveColorToSvgHex } from '../klimt/color/HColorSet.js';
import { ARROW_LABEL_FONT_SIZE } from '../klimt/font/FontParam.js';
import { FontStyle, type FontConfiguration } from '../klimt/shape/UText.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../stereo/StereotypeDecoration.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import { javaParseInt } from '../style/ValueImpl.js';

export interface SkinParamFont {
  readonly size?: number;
  readonly family?: string;
  /** The raw colour value; {@link skinParamColorHex} resolves it. */
  readonly color?: string;
  readonly styles?: ReadonlySet<FontStyle>;
}

/** `getIHtmlColorSet().getColorOrWhite(value)` as SVG hex: a name no colour has is white (`HColorSet.java:58-63`). */
export function skinParamColorHex(value: string): string {
  return resolveColorToSvgHex(colorOrWhite(value));
}

const DIGITS_RE = /^\d+$/;

function stylesOf(value: string): ReadonlySet<FontStyle> {
  const lower = value.toLowerCase();
  const styles = new Set<FontStyle>();
  if (lower.includes('bold')) styles.add(FontStyle.BOLD);
  if (lower.includes('italic')) styles.add(FontStyle.ITALIC);
  return styles;
}

/** @param param the `FontParam`'s name, as `getValue` cleans it: `PACKAGE_STEREOTYPE` is `packagestereotype`. */
export function skinParamFont(
  skinParam: { getValue(key: string): string | null },
  param: string,
  stereotype: Stereotype | undefined,
): SkinParamFont {
  const label = stereotype === undefined ? undefined : String(stereotype.getLabel(GUILLEMET_DOUBLE_COMPARATOR) ?? null);
  /** Each tier in order; `accept` is the size's own `isDigits`. */
  const first = (suffix: string, accept: (value: string) => boolean = () => true): string | undefined => {
    const keys = [`${param}${suffix}`, `default${suffix}`];
    if (label !== undefined) keys.unshift(`${param}${suffix}${label}`);
    return keys.map((key) => skinParam.getValue(key)).find((value) => value !== null && accept(value)) ?? undefined;
  };
  const size = first('fontsize', (value) => DIGITS_RE.test(value));
  const family = first('fontname');
  const color = first('fontcolor');
  const style = first('fontstyle');
  return {
    ...(size === undefined ? {} : { size: javaParseInt(size) }),
    ...(family === undefined ? {} : { family: eventuallyRemoveStartingAndEndingDoubleQuote(family) }),
    ...(color === undefined ? {} : { color }),
    ...(style === undefined ? {} : { styles: stylesOf(style) }),
  };
}

/** `FontParam.ARROW`'s family and colour when no line names one. @see FontParam.java:46-47, 56, 155-157 */
const ARROW_FAMILY = 'sans-serif';
const ARROW_COLOR = '#000000';

/**
 * `FontConfiguration.create(skinParam, FontParam.ARROW, null)`: the arrow font of the `skinparam` lines alone, with no
 * `<style>` rule.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/font/FontConfiguration.java:202-206
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/skin/SkinParam.java:325-331, 1077-1081
 */
export function arrowFontConfiguration(skinParam: { getValue(key: string): string | null }): FontConfiguration {
  const own = skinParamFont(skinParam, 'arrow', undefined);
  const hyperlink = skinParam.getValue('hyperlinkcolor');
  return {
    family: own.family ?? ARROW_FAMILY,
    size: own.size ?? ARROW_LABEL_FONT_SIZE,
    color: skinParamColorHex(own.color ?? ARROW_COLOR),
    styles: own.styles ?? new Set(),
    ...(hyperlink === null ? {} : { hyperlinkColor: skinParamColorHex(hyperlink) }),
    ...(skinParam.getValue('hyperlinkunderline')?.toLowerCase() === 'false' ? { hyperlinkUnderlineStroke: null } : {}),
  };
}
