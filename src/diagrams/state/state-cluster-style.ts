/**
 * ssq T8 (#244): a state composite's paints and fonts, read off its own merged styles through the entity
 * (`entity.getSkinParam().getCurrentStyleBuilder()`), as the two images that draw a group read them:
 *
 * - `InnerStateAutonom` (a group with no link in or out, drawn by `RoundedContainer`): the title is
 *   `getStyleStateName(...).getFontConfiguration(colorSet)` with no `Colors` (`InnerStateAutonom.java:76,92-93`), the
 *   outline `getStyleState` (`:77,80-81,99-104`), the zone back colours the entity's BACK colour else the
 *   `name`/`description`/`body` zones (`:106-118`);
 * - `Cluster#drawUState` (a group a link crosses): the title is `ClusterHeader`'s `STATEDIAG_STATE_NAME` style with the
 *   entity's `Colors` (`ClusterHeader.java:135-146,174-185`), the corner radius and shadowing come from the group style
 *   `Cluster.getDefaultStyleDefinition('stateDiagram', ...)` = `STATEDIAG_STATE_GROUP` with the stereotype
 *   (`Cluster.java:288-298,387-393`, `:311-325`), the border, stroke and zone back colours as the autonom's
 *   (`Cluster.java:450-484`);
 * - the description of both is `Entity#getStateDescription` over `getStyleStateDescription`, with no `Colors`
 *   (`Entity.java:614-625`);
 * - a `frame X { }` group is drawn by `Cluster#drawU` through `ClusterDecoration` (`Cluster.java:353-376`) over the group
 *   style, and titled by `ClusterHeader` with `composite.title` plus the symbol's names.
 *
 * The entity's own `Colors` come first where upstream applies them, then the style's value.
 *
 * Not ported: `ClusterHeader`'s drawing (#302), `Cluster`/`InnerStateAutonom` themselves; the queries are core's
 * `EntityImageStateCommon` statics and `Cluster.getDefaultStyleDefinition`.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/InnerStateAutonom.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterHeader.java
 */
import { ColorType } from '../../core/abel/ColorType.js';
import type { Entity } from '../../core/abel/Entity.js';
import { bridgeFontConfiguration } from '../../core/klimt/font/FontConfigurationBridge.js';
import { HColorSet } from '../../core/klimt/color/HColorSet.js';
import { FontStyle, type FontConfiguration } from '../../core/klimt/shape/UText.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { isTransparentColor, noGradient, type Paint } from '../../core/paint.js';
import { stateNameFontSizeOf } from '../../core/state-style-facts.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import type { Style } from '../../core/style/Style.js';
import { Cluster } from '../../core/svek/Cluster.js';
import { getStyle as getClusterHeaderStyle } from '../../core/svek/ClusterHeader.js';
import {
  getStyleState,
  getStyleStateBody,
  getStyleStateDescription,
  getStyleStateName,
} from '../../core/svek/image/EntityImageStateCommon.js';
import type { Theme } from '../../core/theme.js';
import type { State } from './ast.js';
import type { StateNodeGeo } from './state-geo-types.js';
import { resolveBareOrBackColor } from '../../core/color-override.js';
import {
  colorsOrStyle,
  DEFAULT_TEXT,
  hyperlinkOf,
  roundCornerOf,
  SKIN_ROUND_CORNER,
  strokeOf,
  styleColor,
  textFill,
  zoneFont,
  zoneText,
  type StateZoneText,
} from './state-box-style.js';
import { shadowingOf, stateStyleBuilder } from './state-pseudo-style.js';
import {
  STATE_BORDER_STROKE_WIDTH,
  STATE_DEFAULT_BACKGROUND,
  inlineBack,
  resolveStateFill,
  stateFontFamily,
} from './state-render-colors.js';
import { STATE_BUCKET, stateBucketPaint } from './state-bucket-colors.js';
import { measureBodyTextLines, measureTextLines } from './state-sizing.js';
import { stateCreoleOpts } from './state-sizing-creole.js';
import type { StateCreoleOpts } from './state-creole-opts.js';
import type { FontSpec } from '../../core/measurer.js';
import type { StateStyledTextLine } from './state-sizing-creole.js';

/** What the composite's title reads, as `Style#getHorizontalAlignment` names it (`SheetBlock1`'s stripe placement). */
export type StateClusterAlignment = 'left' | 'center' | 'right';

/** A composite's drawn paints and zone fonts (`RoundedContainer`'s inputs). */
export interface StateClusterStyle {
  /** The north (`name`) zone's back colour, or the entity's BACK colour for every zone. */
  readonly fill: Paint;
  /** The centre (`description`) zone's. */
  readonly centerFill: Paint;
  /** The south (`body`) zone's, `undefined` when it is transparent and `RoundedSouth` draws nothing. */
  readonly southFill?: Paint;
  readonly border: Paint;
  readonly strokeWidth: number;
  readonly strokeDasharray?: string;
  /** `RoundCorner` as written (the renderer halves it for the SVG `rx`). */
  readonly roundCorner: number;
  /** The title: `name` zone font, the `Colors` text colour only in a `Cluster` (not an autonom). */
  readonly name: StateZoneText;
  /** The description block's `description` zone font. */
  readonly description: StateZoneText;
  readonly alignment: StateClusterAlignment;
  /** The dashed rule between concurrent regions: `STATEDIAG_STATE`'s `LineColor`, no stereotype (`ConcurrentStates.java:111-120`). */
  readonly separator: Paint;
  /** `getStyleState()`'s for an autonom (`InnerStateAutonom.java:92`), the group style's for a cluster (`Cluster.java:363`). */
  readonly shadowing?: number;
}

/** What a `frame X { }` draws with (`Cluster#drawU`, `ClusterDecoration#drawU`). */
export interface StateFrameStyle {
  readonly border: Paint;
  readonly roundCorner: number;
  /** `Cluster.getStrokeInternal`: the group's own stroke, else the style's (`Cluster.java:402-407`). */
  readonly stroke: UStroke;
  /** The frame's back colour: the entity's BACK colour, else the style's (`group { BackGroundColor transparent }`). */
  readonly fill: Paint;
  readonly title: FontConfiguration;
  /** The group style's (`Cluster.java:363,403`), as `StateClusterStyle.shadowing`. */
  readonly shadowing?: number;
  readonly alignment: StateClusterAlignment;
}

const colorSet = (): HColorSet => HColorSet.instance();

function alignmentOf(style: Style): StateClusterAlignment {
  return (style.getHorizontalAlignment()?.toLowerCase() ?? 'center') as StateClusterAlignment;
}

/** The three zone back colours of `InnerStateAutonom.java:106-118` / `Cluster.java:459-471`. */
function zoneFills(entity: Entity): Pick<StateClusterStyle, 'fill' | 'centerFill' | 'southFill'> {
  const builder = stateStyleBuilder(entity);
  const stereotype = entity.getStereotype();
  const colors = entity.getColors();
  const fillOf = (style: Style): Paint => colorsOrStyle(style, 'BackGroundColor', ColorType.BACK, colors);
  // `body { BackGroundColor transparent }` (`plantuml.skin:279-281`): the south zone nothing draws on.
  const south = fillOf(getStyleStateBody(stereotype, builder));
  return {
    fill: fillOf(getStyleStateName(stereotype, builder)),
    centerFill: fillOf(getStyleStateDescription(stereotype, builder)),
    ...(isTransparentColor(south) ? {} : { southFill: south }),
  };
}

/**
 * The paints and fonts of a composite drawn as an `InnerStateAutonom` (`autonom`) or a `Cluster#drawUState`.
 * `undefined` for a record with no entity (a hand-built AST): the renderer then draws the skin's defaults.
 */
export function clusterStyleOf(state: State, theme: Theme, autonom: boolean): StateClusterStyle | undefined {
  const { entity } = state;
  if (entity === undefined) return undefined;
  const builder = stateStyleBuilder(entity);
  const colors = entity.getColors();
  const style = getStyleState(entity.getStereotype(), builder);
  // `Cluster.getStyle()` (`Cluster.java:387-393`): the group style, for the corner radius and the shadow only.
  const roundStyle = autonom ? style : groupStyle(entity);
  return {
    ...zoneFills(entity),
    border: colorsOrStyle(style, 'LineColor', ColorType.LINE, colors),
    ...strokeOf(style, colors),
    roundCorner: roundCornerOf(roundStyle),
    ...shadowingOf(roundStyle),
    ...zoneTexts(entity, theme, autonom),
    // `ConcurrentStates#getStyle` (`:106-108`): the plain `STATEDIAG_STATE`, no stereotype.
    separator: styleColor(getStyleState(undefined, builder), 'LineColor'),
  };
}

/** The `name` and `description` zones' fonts and the title's alignment. */
function zoneTexts(
  entity: Entity,
  theme: Theme,
  autonom: boolean,
): Pick<StateClusterStyle, 'name' | 'description' | 'alignment'> {
  const builder = stateStyleBuilder(entity);
  const stereotype = entity.getStereotype();
  // `InnerStateAutonom.java:76` reads `getStyleStateName`; `ClusterHeader#getStyle` (`ClusterHeader.java:113-119`) the
  // group's title query, which for a state group is the same `STATEDIAG_STATE_NAME`.
  const name = autonom ? getStyleStateName(stereotype, builder) : titleStyle(entity);
  const description = getStyleStateDescription(stereotype, builder);
  return {
    name: zoneText(name, theme, textFill(name, autonom ? undefined : entity.getColors())),
    description: {
      ...zoneText(description, theme, textFill(description, undefined)),
      hyperlink: hyperlinkOf(description, theme, 'description'),
    },
    alignment: alignmentOf(name),
  };
}

/** `ClusterHeader#getStyle` (`ClusterHeader.java:113-119`) of a state group. */
function titleStyle(entity: Entity): Style {
  return getClusterHeaderStyle('stateDiagram', entity, { getCurrentStyleBuilder: () => stateStyleBuilder(entity) });
}

/** `Cluster.getStyle()` (`Cluster.java:387-393`): `getDefaultStyleDefinition(...).withStereotype(group.getStereotype())`. */
function groupStyle(entity: Entity): Style {
  const query = Cluster.getDefaultStyleDefinition(
    'stateDiagram',
    entity.getUSymbol(),
    entity.getGroupType(),
  ).withStereotype(entity.getStereotype());
  const style = stateStyleBuilder(entity).getMergedStyle(query);
  if (style === undefined) throw new Error('NullPointerException: no state group style merged');
  return style;
}

/** The title and description lines of a composite, measured with the zones' own fonts. */
export interface StateClusterText {
  readonly headerLines: readonly StateStyledTextLine[];
  readonly bodyLines: readonly StateStyledTextLine[];
}

/** The zone fonts a composite measures with: its style's, else the theme's one name font. */
export function clusterFonts(
  style: StateClusterStyle | undefined,
  theme: Theme,
): { name: FontSpec; description: FontSpec } {
  const legacy: FontSpec = { family: stateFontFamily(theme), size: stateNameFontSizeOf(theme) };
  return {
    name: style === undefined ? legacy : zoneFont(style.name),
    description: style === undefined ? legacy : zoneFont(style.description),
  };
}

function descriptionOpts(style: StateClusterStyle | undefined, theme: Theme): StateCreoleOpts {
  return {
    ...stateCreoleOpts(theme, false, 'description'),
    ...(style === undefined ? {} : { hyperlink: style.description.hyperlink }),
  };
}

function titleOpts(style: StateClusterStyle | undefined, theme: Theme): StateCreoleOpts {
  return {
    ...stateCreoleOpts(theme, false),
    ...(style === undefined ? {} : { hyperlink: style.name.hyperlink }),
  };
}

/** The creole options each zone's block is measured and drawn with. */
export function clusterCreoleOpts(
  style: StateClusterStyle | undefined,
  theme: Theme,
): { name: StateCreoleOpts; description: StateCreoleOpts } {
  return { name: titleOpts(style, theme), description: descriptionOpts(style, theme) };
}

/** `StateNodeGeo.headerLines`/`bodyLines` of a composite, from its zones' fonts (`Entity.java:614-632`). */
export function clusterTextLines(
  state: State,
  style: StateClusterStyle | undefined,
  theme: Theme,
  measurer: StringMeasurer,
): StateClusterText {
  const fonts = clusterFonts(style, theme);
  const opts = clusterCreoleOpts(style, theme);
  return {
    headerLines: measureTextLines(state.display, fonts.name, measurer, opts.name),
    bodyLines: measureBodyTextLines(state.description, fonts.description, measurer, opts.description),
  };
}

/**
 * A `frame X { }` group's paints (`Cluster.java:353-376`): the group style's border, round corner and stroke, the
 * entity's BACK colour else the style's, and `ClusterHeader`'s `composite.title` font over the entity's `Colors`.
 */
export function frameStyleOf(state: State): StateFrameStyle | undefined {
  const { entity } = state;
  if (entity === undefined) return undefined;
  const colors = entity.getColors();
  const style = groupStyle(entity);
  const title = titleStyle(entity);
  return {
    border: colorsOrStyle(style, 'LineColor', ColorType.LINE, colors),
    roundCorner: roundCornerOf(style),
    stroke: style.getStroke(colors),
    ...shadowingOf(style),
    fill: colorsOrStyle(style, 'BackGroundColor', ColorType.BACK, colors),
    title: bridgeFontConfiguration(title.getFontConfiguration(colorSet(), colors)),
    alignment: alignmentOf(title),
  };
}

/**
 * The geometry fields a composite carries from its style: its zones' measured lines and the style itself. The lines
 * replace `buildStateGeoTextFields`'s, which measured both blocks with the one theme font.
 */
export function clusterGeoFields(
  state: State,
  style: StateClusterStyle | undefined,
  theme: Theme,
  measurer: StringMeasurer,
): {
  headerLines: readonly StateStyledTextLine[];
  bodyLines: readonly StateStyledTextLine[];
  clusterStyle?: StateClusterStyle;
} {
  return {
    ...clusterTextLines(state, style, theme, measurer),
    ...(style === undefined ? {} : { clusterStyle: style }),
  };
}

/**
 * What a hand-built geometry (no entity) draws a composite with: the skin's defaults (`plantuml.skin:277-285`), the
 * node's own inline `Colors` reads and the theme's base colours. No element bucket is read.
 */
export function fallbackClusterStyle(node: StateNodeGeo, theme: Theme): StateClusterStyle {
  const own = node.stateColors?.lineStroke;
  const fill = resolveStateFill(node, STATE_DEFAULT_BACKGROUND);
  const inline = resolveBareOrBackColor(node.color);
  const south = inline === undefined ? undefined : inlineBack(inline);
  const text: StateZoneText = {
    fill: DEFAULT_TEXT,
    fontSize: stateNameFontSizeOf(theme),
    fontFamily: theme.fontFamily,
    hyperlink: { underlineThickness: theme.hyperlinkUnderline === false ? 0 : 1 },
  };
  return {
    fill,
    centerFill: fill,
    ...(south === undefined || isTransparentColor(south) ? {} : { southFill: south }),
    border: node.stateColors?.lineColor ?? theme.colors.border,
    strokeWidth: own?.thickness ?? STATE_BORDER_STROKE_WIDTH,
    ...(own?.dash === undefined ? {} : { strokeDasharray: `${own.dash[0]},${own.dash[1]}` }),
    roundCorner: SKIN_ROUND_CORNER,
    name: text,
    description: text,
    alignment: 'center',
    separator: stateBucketPaint(theme, STATE_BUCKET, 'border') ?? theme.colors.border,
  };
}

/** What a hand-built geometry draws a frame with: the skin's group defaults (`plantuml.skin:102-103,277-288`). */
export function fallbackFrameStyle(node: StateNodeGeo, theme: Theme): StateFrameStyle {
  const own = node.stateColors?.lineStroke;
  return {
    border: node.stateColors?.lineColor ?? theme.colors.border,
    roundCorner: SKIN_ROUND_CORNER,
    stroke:
      own === undefined
        ? UStroke.withThickness(STATE_BORDER_STROKE_WIDTH)
        : new UStroke(own.dash?.[0] ?? 0, own.dash?.[1] ?? 0, own.thickness),
    fill: TRANSPARENT_BACK,
    title: {
      family: stateFontFamily(theme),
      size: theme.fontSize,
      color: node.stateColors?.textColor === undefined ? DEFAULT_TEXT : noGradient(node.stateColors.textColor),
      styles: new Set([FontStyle.BOLD]),
    },
    alignment: 'center',
  };
}

/** `group { BackGroundColor transparent }`: the frame's rectangle takes no fill (`fill="none"`). */
const TRANSPARENT_BACK = 'transparent';
