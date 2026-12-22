/**
 * ssq T7 (#244): a state leaf box's paints and fonts, read off its own images' merged styles through the entity
 * (`entity.getSkinParam().getCurrentStyleBuilder()`), as upstream's images read them:
 *
 * - `EntityImageState` (a plain leaf): the `state` style for the outline (`getStyleState`: LineColor, RoundCorner,
 *   stroke, and the back colour `applyColor` puts on the single shape), the `name` zone for the name's font and the
 *   north back colour, the `description` zone for the fields' font and the south back colour
 *   (`EntityImageState.java:75-96,138-150`, `EntityImageStateCommon.java:75-82,91-106,131-151`);
 * - `EntityImageStateEmptyDescription` (`hide empty description`): the same name font, and the back colour of the
 *   protected `getStyleStateDescription()`, which merges the `name` zone (`EntityImageStateEmptyDescription.java:72`,
 *   `EntityImageStateCommon.java:113-116`);
 * - `EntityImageState2` (`<<sdlreceive>>`): `StyleQueries.STATE.add(getStyleName())` with no stereotype, whose
 *   `getSymbolContext(set)` takes no `Colors` (`EntityImageState2.java:62-80`, `Style.java:287-303`), and whose text is
 *   `BodyEnhanced1` over `style.getFontConfiguration(set, entity.getColors())` (`BodyEnhanced1.java:92-93`).
 *
 * The entity's own `Colors` come first where upstream applies them, then the style's value.
 *
 * The queries are core's `EntityImageStateCommon` statics; the drawing classes (`EntityImageState.java`,
 * `EntityImageStateEmptyDescription.java`, `EntityImageState2.java`) are not ported (#302).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageStateCommon.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageStateEmptyDescription.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageState2.java
 */
import type { Colors } from '../../core/abel/Colors.js';
import { ColorType } from '../../core/abel/ColorType.js';
import type { Entity } from '../../core/abel/Entity.js';
import { NORMAL_FONT_FACE, type FontFace } from '../../core/klimt/shape/UText.js';
import { HColorSet } from '../../core/klimt/color/HColorSet.js';
import { BOLD_CSS_WEIGHT } from '../../core/klimt/font/FontConfigurationBridge.js';
import { isSdlReceive } from './sdl-receive.js';
import { noGradient, type Paint } from '../../core/paint.js';
import type { PName } from '../../core/style/PName.js';
import type { Style } from '../../core/style/Style.js';
import {
  getStyleState,
  getStyleStateDescription,
  getStyleStateDescriptionOfImage,
  getStyleStateName,
} from '../../core/svek/image/EntityImageStateCommon.js';
import { getStyleName } from '../../core/svek/diagram-type-style-name.js';
import type { CreoleHyperlinkStyle } from '../../core/svek/image/creole-text-lines.js';
import { getStyle as getState2Style } from '../../core/svek/image/EntityImageState2Style.js';
import type { Theme } from '../../core/theme.js';
import type { State } from './ast.js';
import type { StateNodeGeo } from './state-geo-types.js';
import { hcolorToPaint } from './state-colors.js';
import { isBorderPoint } from './state-entity-position.js';
import { dashOf, shadowingOf, stateStyleBuilder } from './state-pseudo-style.js';
import {
  STATE_DEFAULT_BACKGROUND,
  resolveStateBorder,
  resolveStateFillBucketed,
  resolveStateFontColor,
  resolveStateFontSize,
  stateFontFamily,
  stateLineThickness,
  stateRoundCornerOf,
} from './state-render-colors.js';
import { stateCreoleOpts, stateHyperlinkStyle, type StateCreoleOpts } from './state-creole-opts.js';
import type { FontSpec } from '../../core/measurer.js';
import { STATE_DESCRIPTION_BUCKET, STATE_NAME_BUCKET } from './state-bucket-colors.js';
import { stateNameFontSizeOf } from '../../core/state-style-facts.js';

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

/** The two differing back colours of a leaf drawn through `RoundedContainer` (`EntityImageState.java:138-150`). */
export interface StateBoxZones {
  readonly north: Paint;
  readonly south: Paint;
}

/** A leaf box's paints. `zones` is absent when the name and description back colours are equal. */
export interface StateBoxStyle {
  /** The colour of the single shape (`applyColor`'s back: the entity's BACK colour, else the style's). */
  readonly fill: Paint;
  readonly border: Paint;
  readonly strokeWidth: number;
  readonly strokeDasharray?: string;
  /** The style's `RoundCorner` as written (the renderer halves it for the SVG `rx`). */
  readonly roundCorner: number;
  readonly zones?: StateBoxZones;
  readonly name: StateZoneText;
  readonly description: StateZoneText;
  /** `getStyleState().getShadowing()` (`EntityImageStateCommon.java:151`, `EntityImageState.java:145`); absent for none. */
  readonly shadowing?: number;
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
export function familyOf(style: Style, theme: Theme): string {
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
 * A zone's hyperlink look. The description's stroke is the legacy `useUnderlineForHyperlink`
 * (`FontConfiguration.create(skinParam, style)`, `Entity.java:623`), not the style's thickness.
 */
export function hyperlinkOf(style: Style, theme: Theme, zone: 'name' | 'description'): CreoleHyperlinkStyle {
  return {
    color: noGradient(styleColor(style, 'HyperLinkColor')),
    underlineThickness:
      zone === 'name'
        ? style.value('HyperlinkUnderlineThickness').asDouble()
        : stateHyperlinkStyle(theme, zone).underlineThickness,
  };
}

export function zoneText(style: Style, theme: Theme, fill: string): StateZoneText {
  return {
    fill,
    fontSize: style.getUFont().getSize(),
    fontFamily: familyOf(style, theme),
    hyperlink: hyperlinkOf(style, theme, 'name'),
    ...faceOf(style),
  };
}

/** The stroke a box draws with: `colors`' own line stroke, else the style's. */
export function strokeOf(
  style: Style,
  colors: Colors | undefined,
): Pick<StateBoxStyle, 'strokeWidth' | 'strokeDasharray'> {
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

/** The two zones' back colours, or `undefined` when equal (`EntityImageState.java:141`: gradients never are). */
function zonesOf(name: Style, description: Style): StateBoxZones | undefined {
  const north = styleColor(name, 'BackGroundColor');
  const south = styleColor(description, 'BackGroundColor');
  return typeof north === 'string' && north === south ? undefined : { north, south };
}

/** A plain leaf (`EntityImageState`) or an empty-description one (`hideEmpty`). */
function leafBoxStyle(entity: Entity, theme: Theme, hideEmpty: boolean): StateBoxStyle {
  const builder = stateStyleBuilder(entity);
  const stereotype = entity.getStereotype();
  const colors = entity.getColors();
  const style = getStyleState(stereotype, builder);
  const name = getStyleStateName(stereotype, builder);
  const description = getStyleStateDescription(stereotype, builder);
  // `EntityImageStateEmptyDescription#drawU` applies the colour of the protected `getStyleStateDescription()`: `name`.
  const back = hideEmpty ? getStyleStateDescriptionOfImage(stereotype, builder) : style;
  const zones = hideEmpty ? undefined : zonesOf(name, description);
  return {
    fill: colorsOrStyle(back, 'BackGroundColor', ColorType.BACK, colors),
    border: colorsOrStyle(style, 'LineColor', ColorType.LINE, colors),
    ...strokeOf(style, colors),
    roundCorner: roundCornerOf(style),
    ...(zones === undefined ? {} : { zones }),
    ...shadowingOf(style),
    name: zoneText(name, theme, textFill(name, colors)),
    description: {
      ...zoneText(description, theme, textFill(description, undefined)),
      hyperlink: hyperlinkOf(description, theme, 'description'),
    },
  };
}

/** `EntityImageState2`: the `state` + diagram-name style, no stereotype, no colours on the symbol. */
function sdlReceiveStyle(entity: Entity, theme: Theme): StateBoxStyle {
  const style = getState2Style(stateStyleBuilder(entity), getStyleName(entity.getDiagramType()));
  if (style === undefined) throw new Error('NullPointerException: no state2 style merged');
  const text = zoneText(style, theme, textFill(style, entity.getColors()));
  return {
    fill: styleColor(style, 'BackGroundColor'),
    border: styleColor(style, 'LineColor'),
    ...strokeOf(style, undefined),
    roundCorner: roundCornerOf(style),
    // `Style#getSymbolContext` carries it (`Style.java:302-305`).
    ...shadowingOf(style),
    name: text,
    description: text,
  };
}

/**
 * `EntityImageStateBorder` (`<<entryPoint>>` and the other border points): `STATEDIAG_STATE` with the entity's
 * stereotype, no zones. The outline colour is the style's alone, the back colour the entity's BACK colour else the
 * style's, the label font the style's (`EntityImageStateBorder.java:61-65,84-98`, `AbstractEntityImageBorder.java:60-70`).
 */
function borderPointStyle(entity: Entity, theme: Theme): StateBoxStyle {
  const style = getStyleState(entity.getStereotype(), stateStyleBuilder(entity));
  const text = zoneText(style, theme, textFill(style, undefined));
  return {
    fill: colorsOrStyle(style, 'BackGroundColor', ColorType.BACK, entity.getColors()),
    border: styleColor(style, 'LineColor'),
    ...strokeOf(style, undefined),
    roundCorner: roundCornerOf(style),
    name: text,
    description: text,
  };
}

/**
 * The box paints of a `kind:'normal'` leaf with an entity, `undefined` for any other kind or a record with no entity (a
 * hand-built AST: the renderer then draws the skin's defaults, {@link fallbackBoxStyle}).
 */
export function boxStyleOf(state: State, theme: Theme, hideEmpty: boolean): StateBoxStyle | undefined {
  const { entity } = state;
  if (entity === undefined || state.kind !== 'normal') return undefined;
  if (state.children.length > 0 || state.concurrentRegions.length > 0) return undefined;
  if (isBorderPoint(state)) return borderPointStyle(entity, theme);
  const hidden = hideEmpty && (state.description?.length ?? 0) === 0;
  return isSdlReceive(state) && !hidden ? sdlReceiveStyle(entity, theme) : leafBoxStyle(entity, theme, hidden);
}

/** One zone's measuring font and creole options. */
export interface StateZoneContext {
  readonly font: FontSpec;
  readonly opts: StateCreoleOpts;
}

/**
 * The name block's and the fields block's font and creole options: the box's zones when it has them, else
 * `legacyFont` (a hand-built geometry, a kind with no box image) with the theme's own options.
 */
export function zoneContexts(
  box: StateBoxStyle | undefined,
  theme: Theme,
  wrap: boolean,
  legacyFont: FontSpec,
): { name: StateZoneContext; fields: StateZoneContext } {
  const of = (zone: 'name' | 'description', text: StateZoneText | undefined): StateZoneContext => ({
    font: text === undefined ? legacyFont : zoneFont(text),
    opts: {
      ...stateCreoleOpts(theme, zone === 'name' ? wrap : true, zone),
      ...(text === undefined ? {} : { hyperlink: text.hyperlink }),
    },
  });
  return { name: of('name', box?.name), fields: of('description', box?.description) };
}

/** What the pre-ssq readers took off a node. */
export type LegacyBoxNode = Pick<StateNodeGeo, 'stereotype' | 'stateColors' | 'color' | 'emptyDescription'>;

/** The pre-ssq zone back colours of a bucket-styled leaf: `undefined` when equal (a gradient never is). */
function legacyZones(node: LegacyBoxNode, theme: Theme): StateBoxZones | undefined {
  const stereo: Pick<State, 'stereotype'> = node.stereotype === undefined ? {} : { stereotype: node.stereotype };
  const north = resolveStateFillBucketed(stereo, theme, STATE_DEFAULT_BACKGROUND, STATE_NAME_BUCKET);
  const south = resolveStateFillBucketed(stereo, theme, STATE_DEFAULT_BACKGROUND, STATE_DESCRIPTION_BUCKET);
  return typeof north === 'string' && north === south ? undefined : { north, south };
}

/**
 * What a geometry with no entity draws a leaf box with: only a hand-built record has none, and it keeps the pre-ssq
 * reader exactly (ssq D1): the per-diagram theme buckets, `*ByStereo` maps and graph fields, then the skin default.
 */
export function fallbackBoxStyle(node: LegacyBoxNode, theme: Theme): StateBoxStyle {
  const sdl = isSdlReceive(node);
  const own = node.stateColors?.lineStroke;
  const fontSize = resolveStateFontSize(node, theme, stateNameFontSizeOf(theme));
  const zoneText = (zone: 'name' | 'description'): StateZoneText => ({
    // `EntityImageStateEmptyDescription` and the sdl frame drew the plain colour before ssq.
    fill: noGradient(
      resolveStateFontColor(
        node,
        theme,
        DEFAULT_TEXT,
        node.emptyDescription === true || sdl
          ? undefined
          : zone === 'name'
            ? STATE_NAME_BUCKET
            : STATE_DESCRIPTION_BUCKET,
      ),
    ),
    fontSize,
    fontFamily: stateFontFamily(theme),
    hyperlink: stateHyperlinkStyle(theme, zone),
  });
  const zones = sdl ? undefined : legacyZones(node, theme);
  return {
    fill: resolveStateFillBucketed(node, theme, STATE_DEFAULT_BACKGROUND),
    border: resolveStateBorder(node, theme),
    strokeWidth: own?.thickness ?? stateLineThickness(theme),
    ...(own?.dash === undefined ? {} : { strokeDasharray: `${own.dash[0]},${own.dash[1]}` }),
    roundCorner: stateRoundCornerOf(theme) ?? SKIN_ROUND_CORNER,
    ...(zones === undefined ? {} : { zones }),
    name: zoneText('name'),
    description: zoneText('description'),
  };
}
