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
 */
import type { Colors } from '../../core/abel/Colors.js';
import { ColorType } from '../../core/abel/ColorType.js';
import type { Entity } from '../../core/abel/Entity.js';
import { HColorSet } from '../../core/klimt/color/HColorSet.js';
import { noGradient, type Paint } from '../../core/paint.js';
import type { Style } from '../../core/style/Style.js';
import type { UStroke } from '../../core/klimt/UStroke.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import { StyleQueries } from '../../core/style/StyleQueries.js';
import type { StyleQuery } from '../../core/style/StyleQuery.js';
import { EntityImageDeepHistory } from '../../core/svek/image/EntityImageDeepHistory.js';
import { EntityImagePseudoState } from '../../core/svek/image/EntityImagePseudoState.js';
import type { State } from './ast.js';
import { hcolorToPaint } from './state-colors.js';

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

function merged(builder: StyleBuilder, query: StyleQuery): Style {
  const style = builder.getMergedStyle(query);
  if (style === undefined) throw new Error('NullPointerException: no pseudo-state style merged');
  return style;
}

// Code review: hcolorToPaint returns undefined for scheme and automatic colours, and `!` passes it through unpainted.
// Revisit if these must draw as the jar does.
/** `colors.getColor(type)` when `colors` is given and holds one, else the style's colour. */
function colorOf(style: Style, pname: 'LineColor' | 'BackGroundColor', colors?: Colors): Paint {
  const own = colors?.getColor(pname === 'LineColor' ? ColorType.LINE : ColorType.BACK);
  return hcolorToPaint(own ?? style.value(pname).asColor(HColorSet.instance()))!;
}

/** `style.getShadowing()`; a shape that casts none has no field. */
export function shadowingOf(style: Style): { shadowing?: number } {
  const shadowing = style.getShadowing();
  return shadowing > 0 ? { shadowing } : {};
}

/** A dashed stroke's `stroke-dasharray`, as the SVG driver prints `UStroke`'s dash (`SvgGraphics.java`). */
export function dashOf(stroke: UStroke): { strokeDasharray?: string } {
  const visible = stroke.getDashVisible();
  return visible === 0 ? {} : { strokeDasharray: `${visible},${stroke.getDashSpace()}` };
}

function historyStyle(entity: Entity, deep: boolean): StatePseudoStyle {
  const skin = {
    getCurrentStyleBuilder: () => stateStyleBuilder(entity),
    getIHtmlColorSet: () => HColorSet.instance(),
  };
  const image = deep ? new EntityImageDeepHistory(entity, skin) : new EntityImagePseudoState(entity, skin);
  const style = image.getStyle();
  const colors = image.getColors();
  const stroke = style.getStroke(colors);
  const text = colors.getColor(ColorType.TEXT) ?? style.getFontConfiguration(HColorSet.instance()).getColor();
  return {
    fill: colorOf(style, 'BackGroundColor', colors),
    stroke: colorOf(style, 'LineColor', colors),
    strokeWidth: stroke.getThickness(),
    ...dashOf(stroke),
    ...shadowingOf(style),
    // A gradient text colour prints its first colour (`DriverTextSvg.java:178`, `HColorGradient.java:103-105`).
    // Code review: as in `colorOf`, hcolorToPaint returns undefined for scheme and automatic colours. Revisit with it.
    textFill: noGradient(hcolorToPaint(text)!),
  };
}

/** `CircleStart`/`CircleEnd` over `CIRCLE_START`/`CIRCLE_END` plus the diagram style name, `colors` first. */
function circleStyleOf(builder: StyleBuilder, end: boolean, colors?: Colors): StatePseudoStyle {
  const style = merged(builder, (end ? StyleQueries.CIRCLE_END : StyleQueries.CIRCLE_START).add(STATE_STYLE_NAME));
  return {
    fill: colorOf(style, 'BackGroundColor', colors),
    stroke: colorOf(style, 'LineColor', colors),
    strokeWidth: style.getStroke().getThickness(),
    ...shadowingOf(style),
  };
}

function circleStyle(entity: Entity, end: boolean): StatePseudoStyle {
  return circleStyleOf(stateStyleBuilder(entity), end, entity.getColors());
}

function choiceStyle(entity: Entity): StatePseudoStyle {
  const style = merged(stateStyleBuilder(entity), StyleQueries.ACTIVITYDIAG_ACTIVITY_DIAMOND);
  return {
    fill: colorOf(style, 'BackGroundColor'),
    stroke: colorOf(style, 'LineColor'),
    strokeWidth: style.getStroke().getThickness(),
    ...shadowingOf(style),
  };
}

function barStyle(entity: Entity): StatePseudoStyle {
  const query = StyleQueries.ACTIVITYDIAG_ACTIVITYBAR.withStereotype(entity.getStereotype());
  const style = merged(stateStyleBuilder(entity), query);
  return { fill: colorOf(style, 'BackGroundColor'), ...shadowingOf(style) };
}

type PseudoKind = 'history' | 'deepHistory' | 'initial' | 'junction' | 'final' | 'choice' | 'fork' | 'join' | 'syncBar';

/** Each pseudo-state kind's image read. */
const STYLE_OF_KIND: Readonly<Record<PseudoKind, (entity: Entity) => StatePseudoStyle>> = {
  history: (entity) => historyStyle(entity, false),
  deepHistory: (entity) => historyStyle(entity, true),
  initial: (entity) => circleStyle(entity, false),
  junction: (entity) => circleStyle(entity, false),
  final: (entity) => circleStyle(entity, true),
  choice: choiceStyle,
  fork: barStyle,
  join: barStyle,
  syncBar: barStyle,
};

/** The pseudo-state's paints, or `undefined` for a normal state or a record with no entity (a hand-built AST). */
function pseudoStyleOf(state: State): StatePseudoStyle | undefined {
  const read = Object.hasOwn(STYLE_OF_KIND, state.kind) ? STYLE_OF_KIND[state.kind as PseudoKind] : undefined;
  return state.entity === undefined || read === undefined ? undefined : read(state.entity);
}

/** `{ pseudoStyle }` for a pseudo-state with an entity, else `{}` (spread into the geometry's text fields). */
export function pseudoStyleFields(state: State): { pseudoStyle?: StatePseudoStyle } {
  const pseudoStyle = pseudoStyleOf(state);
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
export function anchorPseudoStyles(builder: StyleBuilder | undefined): AnchorPseudoStyles | undefined {
  if (builder === undefined) return undefined;
  return { initial: circleStyleOf(builder, false), final: circleStyleOf(builder, true) };
}
