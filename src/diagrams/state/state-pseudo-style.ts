/**
 * ssq T6 (#238): a pseudo-state's paints, read off its own image's merged style through the entity
 * (`entity.getSkinParam().getCurrentStyleBuilder()`), as each upstream image reads them:
 *
 * - history (`EntityImagePseudoState`, `EntityImageDeepHistory`): `DIAMOND.add(stateDiagram)` with the entity's
 *   stereotype and the implicit `history`/`deepHistory` ones; `colors.getColor(style, …)`, `style.getStroke(colors)`,
 *   the font colour with the entity's TEXT (`EntityImagePseudoState.java:87-132`);
 * - start and junction (`EntityImageCircleStart` → `CircleStart`), end (`EntityImageCircleEnd` → `CircleEnd`):
 *   `CIRCLE_START`/`CIRCLE_END` plus the diagram style name, the entity's colours first, `style.getStroke()`
 *   (`EntityImageCircleStart.java:56-69`, `CircleStart.java:80-94`, `CircleEnd.java:80-112`);
 * - choice (`EntityImageBranch`): `ACTIVITYDIAG_ACTIVITY_DIAMOND`, no stereotype and no entity colour
 *   (`EntityImageBranch.java:64-66,77-99`);
 * - fork, join and the `=name=` bar (`EntityImageSynchroBar`): `ACTIVITYDIAG_ACTIVITYBAR` with the stereotype, its
 *   `BackGroundColor` alone (`EntityImageSynchroBar.java:62-64,77-87`).
 *
 * The caller tier (ssq D4, `style-caller-theme.ts`): with a caller theme, a value the untouched default skin answers
 * yields to what the theme set before this move (the element bucket a caller `Partial<Theme>` may hold, then the
 * theme's base colour).
 */
import type { Colors } from '../../core/abel/Colors.js';
import { ColorType } from '../../core/abel/ColorType.js';
import type { Entity } from '../../core/abel/Entity.js';
import { HColorSet } from '../../core/klimt/color/HColorSet.js';
import { noGradient, type Paint } from '../../core/paint.js';
import { callerThemeValue } from '../../core/style-caller-theme.js';
import type { PName } from '../../core/style/PName.js';
import type { Style } from '../../core/style/Style.js';
import type { UStroke } from '../../core/klimt/UStroke.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import { StyleQueries } from '../../core/style/StyleQueries.js';
import type { StyleQuery } from '../../core/style/StyleQuery.js';
import { EntityImageDeepHistory } from '../../core/svek/image/EntityImageDeepHistory.js';
import { EntityImagePseudoState } from '../../core/svek/image/EntityImagePseudoState.js';
import type { Theme } from '../../core/theme.js';
import type { State } from './ast.js';
import { hcolorToPaint } from './state-colors.js';
import { resolveColorToSvgHex } from '../../core/klimt/color/HColorSet.js';
import {
  resolveActivityBarForkColor,
  resolveActivityBarJoinColor,
  STATE_BORDER_STROKE_WIDTH,
  STATE_DEFAULT_BACKGROUND,
  resolveStateFill,
} from './state-render-colors.js';
import {
  STATE_ACTIVITY_BAR_BUCKET,
  STATE_CHOICE_DIAMOND_BUCKET,
  STATE_CIRCLE_END_BUCKET,
  STATE_CIRCLE_START_BUCKET,
  STATE_HISTORY_BUCKET,
  stateBucketColor,
  stateBucketPaint,
} from './state-bucket-colors.js';

/** `CircleStart`/`CircleEnd`'s default before ssq (renderer-pseudostate.ts). */
const PSEUDO_ANCHOR_COLOR = '#222222';
/** `EntityImageSynchroBar`'s default before ssq. */
const SYNCHRO_BAR_COLOR = '#555555';
/** The history label's default before ssq (`plantuml.skin` root `FontColor black`). */
const DEFAULT_TEXT = '#000000';

/** `getStyleName()` of every state image: `DiagramType.STATE`'s `stateDiagram` (`DiagramType.java`). */
const STATE_STYLE_NAME = 'stateDiagram';

/** What a pseudo-state draws with. `stroke`/`strokeWidth`/`textFill` are absent where its image draws none. */
export interface StatePseudoStyle {
  readonly fill: Paint;
  readonly stroke?: Paint;
  readonly strokeWidth?: number;
  /** `style.getStroke(colors)`'s dash, `visible,space` (a `##[dotted]` line, `LinkStyle.java:98-108`). */
  readonly strokeDasharray?: string;
  readonly textFill?: Paint;
  /** `style.getShadowing()`, the shape's `setDeltaShadow`; absent when it casts none. */
  readonly shadowing?: number;
}

/** `entity.getSkinParam().getCurrentStyleBuilder()`: the document builder the state skin param holds (ssq D2). */
export function stateStyleBuilder(entity: Entity): StyleBuilder {
  return entity.getSkinParam().getCurrentStyleBuilder() as StyleBuilder;
}

/** One read: the query, its merged style, and the theme value the caller tier yields to. */
export interface Read {
  readonly theme: Theme;
  readonly query: StyleQuery;
  readonly style: Style;
}

function merged(builder: StyleBuilder, query: StyleQuery): Style {
  const style = builder.getMergedStyle(query);
  if (style === undefined) throw new Error('NullPointerException: no pseudo-state style merged');
  return style;
}

/** `colors.getColor(type)` when `colors` is given and holds one, else the caller tier, else the style's colour. */
export function colorOf(read: Read, pname: PName, themeValue: Paint | undefined, colors?: Colors): Paint {
  const own = colors?.getColor(pname === 'LineColor' ? ColorType.LINE : ColorType.BACK);
  if (own !== undefined) return hcolorToPaint(own)!;
  const value = read.style.value(pname);
  return (
    callerThemeValue(read.theme, read.query, pname, value, themeValue) ??
    hcolorToPaint(value.asColor(HColorSet.instance()))!
  );
}

export function strokeWidthOf(read: Read, themeValue: number | undefined, colors?: Colors): number {
  const value = read.style.value('LineThickness');
  return (
    callerThemeValue(read.theme, read.query, 'LineThickness', value, themeValue) ??
    read.style.getStroke(colors).getThickness()
  );
}

/** `style.getShadowing()`: the caller tier, else the style's; a shape that casts none has no field. */
export function shadowingOf(read: Read, themeValue: number): { shadowing?: number } {
  const value = read.style.value('Shadowing');
  const shadowing =
    callerThemeValue(read.theme, read.query, 'Shadowing', value, themeValue) ?? read.style.getShadowing();
  return shadowing > 0 ? { shadowing } : {};
}

/** No pseudo-state cast a shadow before csq T14. */
const NO_SHADOW = 0;

/** A dashed stroke's `stroke-dasharray`, as the SVG driver prints `UStroke`'s dash (`SvgGraphics.java`). */
export function dashOf(stroke: UStroke): { strokeDasharray?: string } {
  const visible = stroke.getDashVisible();
  return visible === 0 ? {} : { strokeDasharray: `${visible},${stroke.getDashSpace()}` };
}

function historyStyle(state: State, entity: Entity, theme: Theme): StatePseudoStyle {
  const skin = {
    getCurrentStyleBuilder: () => stateStyleBuilder(entity),
    getIHtmlColorSet: () => HColorSet.instance(),
  };
  const image =
    state.kind === 'deepHistory' ? new EntityImageDeepHistory(entity, skin) : new EntityImagePseudoState(entity, skin);
  const read: Read = { theme, query: image.getStyleQuery(), style: image.getStyle() };
  const colors = image.getColors();
  const text = colors.getColor(ColorType.TEXT);
  const fontValue = read.style.value('FontColor');
  return {
    fill: colorOf(
      read,
      'BackGroundColor',
      stateBucketPaint(theme, STATE_HISTORY_BUCKET, 'background') ?? STATE_DEFAULT_BACKGROUND,
      colors,
    ),
    stroke: colorOf(
      read,
      'LineColor',
      stateBucketPaint(theme, STATE_HISTORY_BUCKET, 'border') ?? theme.colors.border,
      colors,
    ),
    strokeWidth: strokeWidthOf(read, STATE_BORDER_STROKE_WIDTH, colors),
    ...dashOf(read.style.getStroke(colors)),
    ...shadowingOf(read, NO_SHADOW),
    textFill:
      (text === undefined ? undefined : noGradient(hcolorToPaint(text))) ??
      callerThemeValue(
        theme,
        read.query,
        'FontColor',
        fontValue,
        stateBucketColor(theme, STATE_HISTORY_BUCKET, 'font') ?? DEFAULT_TEXT,
      ) ??
      // A gradient text colour prints its first colour (`DriverTextSvg.java:178`, `HColorGradient.java:103-105`).
      noGradient(hcolorToPaint(read.style.getFontConfiguration(HColorSet.instance()).getColor())!),
  };
}

/** `CircleStart`/`CircleEnd` over `CIRCLE_START`/`CIRCLE_END` plus the diagram style name, `colors` first. */
function circleStyleOf(builder: StyleBuilder, theme: Theme, end: boolean, colors?: Colors): StatePseudoStyle {
  const query = (end ? StyleQueries.CIRCLE_END : StyleQueries.CIRCLE_START).add(STATE_STYLE_NAME);
  const read: Read = { theme, query, style: merged(builder, query) };
  const bucket = end ? STATE_CIRCLE_END_BUCKET : STATE_CIRCLE_START_BUCKET;
  const graph = theme.colors.graph;
  const lineThickness = end ? graph.stateCircleEndLineThickness : graph.stateCircleStartLineThickness;
  return {
    fill: colorOf(
      read,
      'BackGroundColor',
      stateBucketPaint(theme, bucket, 'background') ?? PSEUDO_ANCHOR_COLOR,
      colors,
    ),
    stroke: colorOf(read, 'LineColor', stateBucketPaint(theme, bucket, 'border') ?? PSEUDO_ANCHOR_COLOR, colors),
    strokeWidth: strokeWidthOf(read, lineThickness),
    ...shadowingOf(read, NO_SHADOW),
  };
}

function circleStyle(entity: Entity, theme: Theme, end: boolean): StatePseudoStyle {
  return circleStyleOf(stateStyleBuilder(entity), theme, end, entity.getColors());
}

/** The choice fill before ssq: the diamond bucket, the `activity` bucket, `skinparam activityBackgroundColor`. */
function legacyChoiceFill(theme: Theme): Paint {
  const raw = theme.colors.graph.activity?.background;
  return (
    stateBucketPaint(theme, STATE_CHOICE_DIAMOND_BUCKET, 'background') ??
    stateBucketPaint(theme, 'activity', 'background') ??
    (typeof raw === 'string' ? resolveColorToSvgHex(raw) : raw) ??
    STATE_DEFAULT_BACKGROUND
  );
}

/** The bar fill before ssq: the inline colour, `.fork`/`.join`, `ActivityBarColor<<x>>`, the `activityBar` bucket. */
function legacyBarFill(state: State, theme: Theme): Paint {
  const kindColor =
    state.kind === 'fork'
      ? resolveActivityBarForkColor(theme)
      : state.kind === 'join'
        ? resolveActivityBarJoinColor(theme)
        : undefined;
  const byStereo =
    state.stereotype === undefined
      ? undefined
      : theme.colors.graph.activityBarColorByStereo?.[state.stereotype.toLowerCase()];
  return resolveStateFill(
    state,
    kindColor ??
      (byStereo === undefined ? undefined : resolveColorToSvgHex(byStereo)) ??
      stateBucketPaint(theme, STATE_ACTIVITY_BAR_BUCKET, 'background') ??
      SYNCHRO_BAR_COLOR,
  );
}

function choiceStyle(theme: Theme, builder: StyleBuilder): StatePseudoStyle {
  const query = StyleQueries.ACTIVITYDIAG_ACTIVITY_DIAMOND;
  const read: Read = { theme, query, style: merged(builder, query) };
  return {
    fill: colorOf(read, 'BackGroundColor', legacyChoiceFill(theme)),
    stroke: colorOf(
      read,
      'LineColor',
      stateBucketPaint(theme, STATE_CHOICE_DIAMOND_BUCKET, 'border') ?? theme.colors.border,
    ),
    strokeWidth: strokeWidthOf(read, STATE_BORDER_STROKE_WIDTH),
    ...shadowingOf(read, NO_SHADOW),
  };
}

function barStyle(state: State, entity: Entity, theme: Theme): StatePseudoStyle {
  const query = StyleQueries.ACTIVITYDIAG_ACTIVITYBAR.withStereotype(entity.getStereotype());
  const read: Read = { theme, query, style: merged(stateStyleBuilder(entity), query) };
  return { fill: colorOf(read, 'BackGroundColor', legacyBarFill(state, theme)), ...shadowingOf(read, NO_SHADOW) };
}

type PseudoKind = 'history' | 'deepHistory' | 'initial' | 'junction' | 'final' | 'choice' | 'fork' | 'join' | 'syncBar';

/** Each pseudo-state kind's image read. */
const STYLE_OF_KIND: Readonly<Record<PseudoKind, (state: State, entity: Entity, theme: Theme) => StatePseudoStyle>> = {
  history: historyStyle,
  deepHistory: historyStyle,
  initial: (_s, entity, theme) => circleStyle(entity, theme, false),
  junction: (_s, entity, theme) => circleStyle(entity, theme, false),
  final: (_s, entity, theme) => circleStyle(entity, theme, true),
  choice: (_s, entity, theme) => choiceStyle(theme, stateStyleBuilder(entity)),
  fork: barStyle,
  join: barStyle,
  syncBar: barStyle,
};

/** The pseudo-state's paints, or `undefined` for a normal state or a record with no entity (a hand-built AST). */
export function pseudoStyleOf(state: State, theme: Theme): StatePseudoStyle | undefined {
  const read = Object.hasOwn(STYLE_OF_KIND, state.kind) ? STYLE_OF_KIND[state.kind as PseudoKind] : undefined;
  return state.entity === undefined || read === undefined ? undefined : read(state, state.entity, theme);
}

/** `{ pseudoStyle }` for a pseudo-state with an entity, else `{}` (spread into the geometry's text fields). */
export function pseudoStyleFields(state: State, theme: Theme): { pseudoStyle?: StatePseudoStyle } {
  const pseudoStyle = pseudoStyleOf(state, theme);
  return pseudoStyle === undefined ? {} : { pseudoStyle };
}

/** What the `[*]` circles of a diagram draw with. */
export interface AnchorPseudoStyles {
  readonly initial: StatePseudoStyle;
  readonly final: StatePseudoStyle;
}

/**
 * The style of a diagram's `[*]` circles: the shared start and end anchors are geometry the layout synthesises, not
 * projected states, so they read the `*start*`/`*end*` entities' query (`StateDiagram.java:141-149`, no colour, no
 * stereotype) off the document builder. `undefined` without a builder (a hand-built AST).
 */
export function anchorPseudoStyles(builder: StyleBuilder | undefined, theme: Theme): AnchorPseudoStyles | undefined {
  if (builder === undefined) return undefined;
  return { initial: circleStyleOf(builder, theme, false), final: circleStyleOf(builder, theme, true) };
}
