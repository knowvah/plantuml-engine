/**
 * The zone text and paint reads a composite's style is built from (`state-cluster-style.ts`): a style's colours with
 * the entity's `Colors` first where upstream applies them, a zone's font and hyperlink look, its stroke and corner.
 * Core's images read a leaf's own styles (#303).
 */
import type { Colors } from '../../core/abel/Colors.js';
import { ColorType } from '../../core/abel/ColorType.js';
import { NORMAL_FONT_FACE, type FontFace } from '../../core/klimt/shape/UText.js';
import { HColorSet } from '../../core/klimt/color/HColorSet.js';
import { BOLD_CSS_WEIGHT } from '../../core/klimt/font/FontConfigurationBridge.js';
import { noGradient, type Paint } from '../../core/paint.js';
import type { PName } from '../../core/style/PName.js';
import type { Style } from '../../core/style/Style.js';
import type { CreoleHyperlinkStyle } from '../../core/svek/image/creole-text-lines.js';
import type { Theme } from '../../core/theme.js';
import { hcolorToPaint } from './state-colors.js';
import { dashOf } from './state-pseudo-style.js';
import type { FontSpec } from '../../core/measurer.js';

/** `plantuml.skin:6`'s `root { FontName SansSerif }`: a zone naming it draws with the theme's family. */
const SKIN_FONT_NAME = 'SansSerif';

/** `plantuml.skin:277-278`: `state { RoundCorner 25 }`. */
export const SKIN_ROUND_CORNER = 25;

/** `plantuml.skin:12`'s text colour, the state image's default before ssq. */
export const DEFAULT_TEXT = '#000000';

/** What one zone's text block is measured and drawn with. */
export interface StateZoneText {
  readonly fill: string;
  readonly fontSize: number;
  readonly fontFamily: string;
  readonly hyperlink: CreoleHyperlinkStyle;
  /** The merged `FontStyle`'s face (`style.getUFont().getFontFace()`); absent when it is the plain one. */
  readonly fontFace?: FontFace;
}

const colorSet = (): HColorSet => HColorSet.instance();

// Code review: hcolorToPaint returns undefined for scheme ('?light:dark') and automatic colours, and '!' passes it
// through unpainted. Revisit if these must draw as the jar does.
/** `style`'s `pname` colour as a paint. */
export function styleColor(style: Style, pname: PName): Paint {
  return hcolorToPaint(style.value(pname).asColor(colorSet()))!;
}

/** `colors`' `type` colour as a paint, else {@link styleColor}. */
export function colorsOrStyle(style: Style, pname: PName, type: ColorType, colors: Colors | undefined): Paint {
  const own = colors?.getColor(type);
  return own === undefined ? styleColor(style, pname) : hcolorToPaint(own)!;
}

/** The family a zone draws with: the style's `FontName`, or the theme's family where the skin's own name is unset. */
function familyOf(style: Style, theme: Theme): string {
  const name = style.value('FontName').asString();
  return name === null || name === SKIN_FONT_NAME ? theme.fontFamily : name;
}

/** The face of the zone's font, `style.getUFont().getFontFace()`. */
function faceOf(style: Style): Pick<StateZoneText, 'fontFace'> {
  const fontFace = style.getUFont().getFontFace();
  return fontFace.cssWeight === NORMAL_FONT_FACE.cssWeight && !fontFace.italic ? {} : { fontFace };
}

/** One zone's measuring font. */
export function zoneFont(text: StateZoneText): FontSpec {
  return {
    family: text.fontFamily,
    size: text.fontSize,
    ...((text.fontFace?.cssWeight ?? 0) >= BOLD_CSS_WEIGHT ? { weight: 'bold' as const } : {}),
    ...(text.fontFace?.italic === true ? { style: 'italic' as const } : {}),
  };
}

/**
 * A merged style's hyperlink look, the same for every text: `Style#getFontConfiguration` (`Style.java:276-293`) for a
 * name and a transition label, `FontConfiguration.create(skinParam, style)` (`FontConfiguration.java:212-222`) for a
 * description (`Entity.java:626`). Both take the colour and the underline from the style.
 */
function hyperlinkOf(style: Style): CreoleHyperlinkStyle {
  return {
    color: noGradient(styleColor(style, 'HyperLinkColor')),
    underlineThickness: style.value('HyperlinkUnderlineThickness').asDouble(),
  };
}

export function zoneText(style: Style, theme: Theme, fill: string): StateZoneText {
  return {
    fill,
    fontSize: style.getUFont().getSize(),
    fontFamily: familyOf(style, theme),
    hyperlink: hyperlinkOf(style),
    ...faceOf(style),
  };
}

/** The stroke a box draws with: `colors`' own line stroke, else the style's. */
export function strokeOf(style: Style, colors: Colors | undefined): { strokeWidth: number; strokeDasharray?: string } {
  const stroke = style.getStroke(colors);
  return { strokeWidth: stroke.getThickness(), ...dashOf(stroke) };
}

export function roundCornerOf(style: Style): number {
  return style.value('RoundCorner').asDouble();
}

/** Text paint of a zone: gradient text prints its first colour (`DriverTextSvg.java:178`). */
export function textFill(style: Style, colors: Colors | undefined): string {
  return noGradient(colorsOrStyle(style, 'FontColor', ColorType.TEXT, colors));
}
