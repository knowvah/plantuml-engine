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
import { FontStyle } from '../klimt/shape/UText.js';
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
