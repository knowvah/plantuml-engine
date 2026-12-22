/**
 * The two colours with no value of their own, `automatic` (`HColorAutomagic`) and `?light:dark[:transparent]`
 * (`HColorScheme`): `HColor#getAppropriateColor(back)` picks one for what lies behind.
 *
 * Text resolves them against its own background (`FontConfiguration#adjustColorForBackground`). Everything else
 * resolves them against the diagram background, when the colour reaches the `UGraphic`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/drawing/AbstractCommonUGraphic.java:121-140
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/HColorScheme.java:50-78
 */
import type { HColor } from '../../style/Value.js';
import { shortenColor } from '../../svg-format.js';
import type { HColorOrPaint } from './ColorMapper.js';
import { HColorAutomagic } from './HColorAutomagic.js';
import { HColorGradient } from './HColorGradient.js';
import { HColorScheme } from './HColorScheme.js';
import { parseSimpleColor, resolveConditionalColor, toSvgHex } from './HColorSet.js';
import { HColorSimple } from './HColorSimple.js';
import { HColors } from './HColors.js';
import { isTransparentColor, noGradient, type Paint } from '../../paint.js';

/** The spelling `HColorSet#parseColor` reads as `HColorAutomagic` (`HColorSet.java:85-86`). */
const AUTOMATIC = 'automatic';

/**
 * A style's colour as a `UGraphic` takes it: a background-relative colour by its spelling, for
 * {@link resolveOnDefaultBackground}. Java's cast for any other class.
 */
export function asDrawable(color: HColor | HColorOrPaint | object | undefined): HColorOrPaint {
  if (isDrawn(color)) return color;
  if (color instanceof HColorAutomagic) return AUTOMATIC;
  if (color instanceof HColorScheme) return color.asPaint();
  throw new Error('ClassCastException: a drawn colour is not an HColorSimple');
}

function isDrawn(color: HColor | HColorOrPaint | object | undefined): color is HColorOrPaint {
  if (color instanceof HColorSimple || color instanceof HColorGradient) return true;
  return typeof color === 'string' || (typeof color === 'object' && 'color1' in color);
}

/**
 * The document background: nothing lies behind it, so a background-relative colour is resolved against the
 * transparent background used when none is set.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/TitledDiagram.java:280-291
 */
export function documentBackground(color: HColor | object | string): HColorSimple | HColorGradient {
  const drawable = asDrawable(color);
  if (drawable instanceof HColorSimple || drawable instanceof HColorGradient) return drawable;
  const resolved = parseSimpleColor(resolveBackgroundRelativeColor(drawable as string, 'transparent') as string);
  return HColors.simple(resolved!);
}

/** True for the spelling of a colour that depends on what lies behind it. */
export function isBackgroundRelativeColor(raw: string): boolean {
  const name = raw.trim().replace(/^#/, '');
  return name.toLowerCase() === AUTOMATIC || (name.startsWith('?') && name.includes(':'));
}

/**
 * `getAppropriateColor(back)` of a colour given by its spelling, with or without its `#`; `undefined` for a colour
 * that has a value of its own. `back` is a solid SVG colour, or `transparent`.
 */
export function resolveBackgroundRelativeColor(raw: string, back: string): string | undefined {
  if (!isBackgroundRelativeColor(raw)) return undefined;
  const name = raw.trim().replace(/^#/, '');
  if (name.startsWith('?')) return resolveConditionalColor(`#${name}`, back);
  return toSvgHex(simpleOf(back).opposite().getAwtColor());
}

/** A background's simple colour; an unreadable one is transparent, whose `opposite()` is white. */
function simpleOf(back: string): HColorSimple {
  const color = parseSimpleColor(back);
  return color === undefined ? HColors.transparent() : HColors.simple(color);
}

/** The solid colour a background answers for: a gradient is its first colour (`HColorGradient.java:108-110`). */
function solidOf(back: HColorOrPaint): string {
  if (typeof back === 'string') return back;
  if (back instanceof HColorSimple) return toSvgHex(back.getAwtColor());
  return back instanceof HColorGradient ? solidOf(back.getColor1()) : back.color1;
}

/**
 * The colour a text is drawn in: one that depends on what lies behind it is resolved on `backcolor`, the fill the text
 * lands on, or on the diagram background where that fill is transparent.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/font/FontConfiguration.java:361-368
 */
export function adjustColorForBackground(color: string, backcolor: Paint, defaultBackground: string): string {
  if (!isBackgroundRelativeColor(color)) return color;
  // The fill was itself resolved on the diagram background when it was applied (`AbstractCommonUGraphic.java:121-140`).
  const fill = noGradient(backcolor);
  const drawn = resolveBackgroundRelativeColor(fill, defaultBackground) ?? fill;
  const back = drawn === 'none' || isTransparentColor(drawn) ? defaultBackground : drawn;
  return resolveBackgroundRelativeColor(color, back) ?? color;
}

/** `AbstractCommonUGraphic#resolve`: `color` as drawn on `defaultBackground`. */
export function resolveOnDefaultBackground(color: HColorOrPaint, defaultBackground: HColorOrPaint): HColorOrPaint {
  if (typeof color !== 'string' || !isBackgroundRelativeColor(color)) return color;
  // The dark partner of a background carries over to the opposite (`HColorSimple.java:202-212`).
  if (defaultBackground instanceof HColorSimple && !color.includes('?')) return defaultBackground.opposite();
  return resolveBackgroundRelativeColor(color, solidOf(defaultBackground)) ?? color;
}

/**
 * A tag with its quoted attributes. No part of it may cross a `<`, which a well-formed attribute value never holds
 * (XML 1.0 `AttValue`), so a run of unclosed tags is read in linear time (CodeQL js/polynomial-redos).
 */
const TAG = /<[A-Za-z](?:[^"'<>]|"[^"<]*"|'[^'<]*')*>/g;
/** A paint attribute, or a paint of a `style` attribute, holding a background-relative colour. */
const RELATIVE_PAINT = /((?:fill|stroke|stop-color)(?:="|:)|background:)(#?(?:automatic(?=[";])|\?[^";:]*:[^";]*))/gi;

/**
 * The colours of a finished SVG document that its emitters left as written, resolved on the diagram background. The
 * emitters that print SVG text have no `UGraphic` to resolve them, so this is their `AbstractCommonUGraphic#apply`.
 */
export function resolveDocumentColors(document: string, background: HColorOrPaint): string {
  if (!/automatic|[":]#?\?/i.test(document)) return document;
  const back = solidOf(background);
  return document.replace(TAG, (tag) =>
    tag.replace(
      RELATIVE_PAINT,
      (whole, name: string, raw: string) =>
        name + shortenColor(resolveBackgroundRelativeColor(raw, back) ?? whole.slice(name.length)),
    ),
  );
}
