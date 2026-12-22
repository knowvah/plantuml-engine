/**
 * A colour off a raw `StyleMap`, for the shared theme fields that engines without per-element style queries still read
 * (`style-map-arrow-font.ts`, `style-map-note.ts`), and the signatures those fields' writers share.
 */
import type { StyleMap } from './skinparam.js';
import { resolveStyleCascade } from './style-map-element.js';
import {
  asColorToken,
  parseSimpleColor,
  resolveColorToSvgHex,
  resolveConditionalColor,
} from './klimt/color/HColorSet.js';
import { noGradient, parseColor } from './paint.js';

/** `{root, element, classDiagram, class_}` (`EntityImageClass.java:166-170`), as the flat map spells it. */
export const CLASS_SNAMES = ['root', 'element', 'classdiagram', 'class'] as const;
/** `{root, element, classDiagram, arrow}` (`SvekEdge.java:869-873`). */
export const ARROW_SNAMES = ['root', 'element', 'classdiagram', 'arrow'] as const;

/** The `<style>` key of `PName.FontColor`, lowercased as a `StyleMap` holds it. */
const FONT_COLOR_PROPERTY = 'fontcolor';

/** `raw` as SVG hex, or `undefined` for a value that is not one flat colour. */
function flatHex(raw: string): string | undefined {
  const lower = raw.toLowerCase();
  const flat = lower === 'transparent' || lower === 'background' || parseSimpleColor(raw) !== undefined;
  return flat ? resolveColorToSvgHex(raw) : undefined;
}

/**
 * The last matching declaration as SVG hex, or `undefined` where nothing declares it or its value is not flat: a
 * conditional `#?a:b` (the reader's default matches the jar), or a gradient (the reader takes it from
 * `theme.colors.elements`). A value the jar cannot parse is WHITE, as `ValueImpl#asColor`'s `getColorOrWhite` makes it
 * (`ValueImpl.java:92-108`). A gradient `FontColor` is its first colour: text prints `toSvg`, which is `color1`
 * (`DriverTextSvg.java:178`, `HColorGradient.java:103-105`).
 */
export function cascadeHex(
  styleMap: StyleMap,
  snames: readonly string[],
  property: string,
  stereotypeTags: readonly string[] = [],
): string | undefined {
  const declared = resolveStyleCascade(styleMap, snames, property, stereotypeTags);
  if (declared === undefined) return undefined;
  const token = asColorToken(declared);
  return flatHex(property === FONT_COLOR_PROPERTY ? noGradient(parseColor(token)) : token);
}

/** {@link cascadeHex} of a `FontColor`, whose `#?light:dark[:transparent]` (`HColorScheme`) is resolved against the
 *  background the text lands on. */
export function cascadeFontColorHex(
  styleMap: StyleMap,
  snames: readonly string[],
  localBackgroundHex: string,
  stereotypeTags: readonly string[] = [],
): string | undefined {
  const declared = resolveStyleCascade(styleMap, snames, FONT_COLOR_PROPERTY, stereotypeTags);
  if (declared === undefined) return undefined;
  return resolveConditionalColor(declared, localBackgroundHex) ?? flatHex(noGradient(parseColor(declared)));
}

/** `ValueImpl#asDouble`: the last matching declaration as a number; a non-numeric one contributes nothing. */
export function cascadeNumber(styleMap: StyleMap, snames: readonly string[], property: string): number | undefined {
  const raw = resolveStyleCascade(styleMap, snames, property);
  if (raw === undefined) return undefined;
  const n = Number(raw);
  return Number.isFinite(n) ? n : undefined;
}
