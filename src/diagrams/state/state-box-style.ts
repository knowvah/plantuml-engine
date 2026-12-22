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
 * The entity's own `Colors` come first where upstream applies them, then the caller tier (ssq D4,
 * `style-caller-theme.ts`) over the reader's full pre-ssq expression, then the style's value.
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
import { callerThemeValue } from '../../core/style-caller-theme.js';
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
import { shadowingOf, stateStyleBuilder, type Read } from './state-pseudo-style.js';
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
const SKIN_ROUND_CORNER = 25;

/** `plantuml.skin:12`'s text colour, the state image's default before ssq. */
const DEFAULT_TEXT = '#000000';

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

export function readOf(theme: Theme, style: Style): Read {
  return { theme, query: style.getQuery(), style };
}

/** `style`'s `pname` colour as a paint, the caller tier (`themeValue`) first. */
export function styleColor(read: Read, pname: PName, themeValue: Paint | undefined): Paint {
  const value = read.style.value(pname);
  return (
    callerThemeValue(read.theme, read.query, pname, value, themeValue) ?? hcolorToPaint(value.asColor(colorSet()))!
  );
}

/** `colors`' `type` colour as a paint, else {@link styleColor}. */
export function colorsOrStyle(
  read: Read,
  pname: PName,
  type: ColorType,
  themeValue: Paint | undefined,
  colors: Colors | undefined,
): Paint {
  const own = colors?.getColor(type);
  return own === undefined ? styleColor(read, pname, themeValue) : hcolorToPaint(own)!;
}

/** The pre-ssq reads a leaf's caller tier answers with, none of them reading the node's own `#colour`. */
export function legacyOf(state: State, theme: Theme): { stereo: Pick<State, 'stereotype'>; fontSize: number } {
  const stereo: Pick<State, 'stereotype'> = state.stereotype === undefined ? {} : { stereotype: state.stereotype };
  return { stereo, fontSize: resolveStateFontSize(state, theme, stateNameFontSizeOf(theme)) };
}

/** The family a zone draws with: the caller tier, else the style's `FontName` unless it is the skin's. */
export function familyOf(read: Read, theme: Theme): string {
  const value = read.style.value('FontName');
  const name = value.asString();
  return (
    callerThemeValue(theme, read.query, 'FontName', value, stateFontFamily(theme)) ??
    (name === null || name === SKIN_FONT_NAME ? theme.fontFamily : name)
  );
}

export function sizeOf(read: Read, themeValue: number): number {
  const value = read.style.value('FontSize');
  return callerThemeValue(read.theme, read.query, 'FontSize', value, themeValue) ?? read.style.getUFont().getSize();
}

/** The face of the zone's font, `style.getUFont().getFontFace()`: the caller tier's text is plain. */
function faceOf(read: Read): Pick<StateZoneText, 'fontFace'> {
  const plain = callerThemeValue(read.theme, read.query, 'FontStyle', read.style.value('FontStyle'), true) ?? false;
  if (plain) return {};
  const fontFace = read.style.getUFont().getFontFace();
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

export function hyperlinkOf(read: Read, zone: 'name' | 'description'): CreoleHyperlinkStyle {
  const legacy = stateHyperlinkStyle(read.theme, zone);
  const color = callerThemeValue(
    read.theme,
    read.query,
    'HyperLinkColor',
    read.style.value('HyperLinkColor'),
    legacy.color ?? '',
  );
  const own = noGradient(hcolorToPaint(read.style.value('HyperLinkColor').asColor(colorSet()))!);
  // The description's stroke is the legacy `useUnderlineForHyperlink` (`FontConfiguration.create(skinParam, style)`,
  // `Entity.java:623`), not the style's thickness.
  const underlineThickness =
    zone === 'name'
      ? (callerThemeValue(
          read.theme,
          read.query,
          'HyperlinkUnderlineThickness',
          read.style.value('HyperlinkUnderlineThickness'),
          legacy.underlineThickness,
        ) ?? read.style.value('HyperlinkUnderlineThickness').asDouble())
      : legacy.underlineThickness;
  const resolved = color === undefined || color === '' ? own : color;
  return { color: resolved, underlineThickness };
}

export function zoneText(read: Read, theme: Theme, fill: string, fontSize: number): StateZoneText {
  return {
    fill,
    fontSize: sizeOf(read, fontSize),
    fontFamily: familyOf(read, theme),
    hyperlink: hyperlinkOf(read, 'name'),
    ...faceOf(read),
  };
}

/** The stroke a box draws with: `colors`' own line stroke, else the caller tier, else the style's. */
export function strokeOf(
  read: Read,
  theme: Theme,
  colors: Colors | undefined,
): Pick<StateBoxStyle, 'strokeWidth' | 'strokeDasharray'> {
  const stroke = read.style.getStroke(colors);
  const own = colors?.getSpecificLineStroke() !== undefined;
  const thickness = own
    ? stroke.getThickness()
    : (callerThemeValue(
        theme,
        read.query,
        'LineThickness',
        read.style.value('LineThickness'),
        stateLineThickness(theme),
      ) ?? stroke.getThickness());
  const visible = stroke.getDashVisible();
  return {
    strokeWidth: thickness,
    ...(visible === 0 ? {} : { strokeDasharray: `${visible},${stroke.getDashSpace()}` }),
  };
}

export function roundCornerOf(read: Read, theme: Theme): number {
  return (
    callerThemeValue(
      theme,
      read.query,
      'RoundCorner',
      read.style.value('RoundCorner'),
      stateRoundCornerOf(theme) ?? SKIN_ROUND_CORNER,
    ) ?? read.style.value('RoundCorner').asDouble()
  );
}

/** Text paint of a zone: gradient text prints its first colour (`DriverTextSvg.java:178`). */
export function textFill(read: Read, colors: Colors | undefined, themeValue: string): string {
  const own = colors?.getColor(ColorType.TEXT);
  if (own !== undefined) return noGradient(hcolorToPaint(own)!);
  const value = read.style.value('FontColor');
  return (
    callerThemeValue(read.theme, read.query, 'FontColor', value, themeValue) ??
    noGradient(hcolorToPaint(value.asColor(colorSet()))!)
  );
}

/** The two zones' back colours, or `undefined` when equal (`EntityImageState.java:141`: gradients never are). */
function zonesOf(entity: Entity, state: State, theme: Theme): StateBoxZones | undefined {
  const builder = stateStyleBuilder(entity);
  const stereotype = entity.getStereotype();
  const { stereo } = legacyOf(state, theme);
  const nameRead = readOf(theme, getStyleStateName(stereotype, builder));
  const descRead = readOf(theme, getStyleStateDescription(stereotype, builder));
  const north = styleColor(
    nameRead,
    'BackGroundColor',
    resolveStateFillBucketed(stereo, theme, STATE_DEFAULT_BACKGROUND, STATE_NAME_BUCKET),
  );
  const south = styleColor(
    descRead,
    'BackGroundColor',
    resolveStateFillBucketed(stereo, theme, STATE_DEFAULT_BACKGROUND, STATE_DESCRIPTION_BUCKET),
  );
  return typeof north === 'string' && north === south ? undefined : { north, south };
}

/** A plain leaf (`EntityImageState`) or an empty-description one (`hideEmpty`). */
function leafBoxStyle(entity: Entity, state: State, theme: Theme, hideEmpty: boolean): StateBoxStyle {
  const builder = stateStyleBuilder(entity);
  const stereotype = entity.getStereotype();
  const colors = entity.getColors();
  const { stereo, fontSize } = legacyOf(state, theme);
  const stateRead = readOf(theme, getStyleState(stereotype, builder));
  const nameRead = readOf(theme, getStyleStateName(stereotype, builder));
  const descRead = readOf(theme, getStyleStateDescription(stereotype, builder));
  // `EntityImageStateEmptyDescription#drawU` applies the colour of the protected `getStyleStateDescription()`: `name`.
  const backRead = hideEmpty ? readOf(theme, getStyleStateDescriptionOfImage(stereotype, builder)) : stateRead;
  const legacyFill = resolveStateFillBucketed(stereo, theme, STATE_DEFAULT_BACKGROUND);
  const nameText = textFill(
    nameRead,
    colors,
    noGradient(resolveStateFontColor(stereo, theme, DEFAULT_TEXT, STATE_NAME_BUCKET)),
  );
  const descriptionText = textFill(
    descRead,
    undefined,
    resolveStateFontColor(stereo, theme, DEFAULT_TEXT, STATE_DESCRIPTION_BUCKET),
  );
  const zones = hideEmpty ? undefined : zonesOf(entity, state, theme);
  return {
    fill: colorsOrStyle(backRead, 'BackGroundColor', ColorType.BACK, legacyFill, colors),
    border: colorsOrStyle(stateRead, 'LineColor', ColorType.LINE, resolveStateBorder(stereo, theme), colors),
    ...strokeOf(stateRead, theme, colors),
    roundCorner: roundCornerOf(stateRead, theme),
    ...(zones === undefined ? {} : { zones }),
    ...shadowingOf(stateRead, theme.shadowing ?? 0),
    name: zoneText(nameRead, theme, nameText, fontSize),
    description: {
      ...zoneText(descRead, theme, descriptionText, fontSize),
      hyperlink: hyperlinkOf(descRead, 'description'),
    },
  };
}

/**
 * `EntityImageState2`: the `state` + diagram-name style, no stereotype, no colours on the symbol. The theme's corner is
 * the `stateDiagram` skin's, so a class document's frame (`allow_mixing`) takes its own style's under a caller theme too.
 */
function sdlReceiveStyle(entity: Entity, state: State, theme: Theme): StateBoxStyle {
  const styleName = getStyleName(entity.getDiagramType());
  const styled = getState2Style(stateStyleBuilder(entity), styleName);
  if (styled === undefined) throw new Error('NullPointerException: no state2 style merged');
  const read: Read = { theme, ...styled };
  const { stereo, fontSize } = legacyOf(state, theme);
  const text = zoneText(
    read,
    theme,
    textFill(read, entity.getColors(), resolveStateFontColor(stereo, theme, DEFAULT_TEXT)),
    fontSize,
  );
  return {
    fill: styleColor(read, 'BackGroundColor', resolveStateFillBucketed(stereo, theme, STATE_DEFAULT_BACKGROUND)),
    border: styleColor(read, 'LineColor', resolveStateBorder(stereo, theme)),
    ...strokeOf(read, theme, undefined),
    roundCorner:
      styleName === 'stateDiagram' ? roundCornerOf(read, theme) : styled.style.value('RoundCorner').asDouble(),
    // `Style#getSymbolContext` carries it (`Style.java:302-305`); the frame drew none before csq T14.
    ...shadowingOf(read, 0),
    name: text,
    description: text,
  };
}

/**
 * `EntityImageStateBorder` (`<<entryPoint>>` and the other border points): `STATEDIAG_STATE` with the entity's
 * stereotype, no zones. The outline colour is the style's alone, the back colour the entity's BACK colour else the
 * style's, the label font the style's (`EntityImageStateBorder.java:61-65,84-98`, `AbstractEntityImageBorder.java:60-70`).
 */
function borderPointStyle(entity: Entity, state: State, theme: Theme): StateBoxStyle {
  const style = getStyleState(entity.getStereotype(), stateStyleBuilder(entity));
  const read = readOf(theme, style);
  const { stereo, fontSize } = legacyOf(state, theme);
  const text = zoneText(
    read,
    theme,
    textFill(read, undefined, resolveStateFontColor(stereo, theme, DEFAULT_TEXT)),
    fontSize,
  );
  return {
    fill: colorsOrStyle(
      read,
      'BackGroundColor',
      ColorType.BACK,
      resolveStateFillBucketed(stereo, theme, STATE_DEFAULT_BACKGROUND),
      entity.getColors(),
    ),
    border: styleColor(read, 'LineColor', resolveStateBorder(stereo, theme)),
    ...strokeOf(read, theme, undefined),
    roundCorner: roundCornerOf(read, theme),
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
  if (isBorderPoint(state)) return borderPointStyle(entity, state, theme);
  const hidden = hideEmpty && (state.description?.length ?? 0) === 0;
  return isSdlReceive(state) && !hidden
    ? sdlReceiveStyle(entity, state, theme)
    : leafBoxStyle(entity, state, theme, hidden);
}

/** `{ boxStyle }` for a leaf with an entity, else `{}`: spread into the geometry's text fields. */
export function boxStyleFields(state: State, theme: Theme, hideEmpty: boolean): { boxStyle?: StateBoxStyle } {
  const boxStyle = boxStyleOf(state, theme, hideEmpty);
  return boxStyle === undefined ? {} : { boxStyle };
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
