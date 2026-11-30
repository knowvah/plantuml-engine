/**
 * ssq T9 (#292): a transition's arrow style and its label font, read off the link's own merged style as upstream
 * reads them:
 *
 * - the query is `StyleQueries.ARROW.add(stateDiagram).withStereotype(link.getStereotype())`
 *   (`SvekEdge#getDefaultStyleDefinition`, `SvekEdge.java:816-821`), merged over `link.getStyleBuilder()`
 *   (`SvekEdge.java:899-900`, `GraphvizImageBuilder.java:234-235`);
 * - `drawU` takes the line colour and the head colour from `Rainbow.build(styleLine, set)` (`LineColor`; `HeadColor`,
 *   which falls back to the line colour while it is `ValueNull`, `Rainbow.java:84-95`) and the stroke from
 *   `styleLine.getStroke()` (`SvekEdge.java:901-902`); a link's own colour then replaces both (`:906-915`,
 *   applied by `state-link-style.ts#resolveTransitionPaint`);
 * - the label's font is that style's `getFontConfiguration` (`GraphvizImageBuilder.java:234-235`), the same one the
 *   `<<transition>>` leaf of `stateDiagramEdgeLabelStyle node` takes (`EntityImageTransitionLabel.java:65-70`).
 *
 * The caller tier (ssq D4, `style-caller-theme.ts`) answers, for each read, the value this engine drew before ssq
 * (`legacy`) when the render has a caller theme and the style's value is the untouched default's.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { Link } from '../../core/abel/Link.js';
import { resolveArrowLabelFont, type ArrowLabelFont } from '../../core/arrow-label-font.js';
import { HColorSet } from '../../core/klimt/color/HColorSet.js';
import { HColorSimple } from '../../core/klimt/color/HColorSimple.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import { noGradient, type Paint } from '../../core/paint.js';
import { callerThemeValue } from '../../core/style-caller-theme.js';
import type { PName } from '../../core/style/PName.js';
import type { Style } from '../../core/style/Style.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import type { StyleQuery } from '../../core/style/StyleQuery.js';
import { ValueNull } from '../../core/style/ValueNull.js';
import { transitionLabelStyleQuery } from '../../core/svek/image/EntityImageTransitionLabel.js';
import { getDefaultStyleDefinition } from '../../core/svek/SvekEdge.js';
import { stateStyleBuilder } from './state-pseudo-style.js';
import type { Theme } from '../../core/theme.js';
import type { State, Transition } from './ast.js';
import { cleanStereotypeToken } from '../../core/style-map-tag-cascade.js';
import { hcolorToPaint } from './state-colors.js';
import { STATE_ARROW_BUCKET, stateBucketColor } from './state-bucket-colors.js';
import { legacyArrowPaint, type LegacyArrowPaint } from './state-link-style.js';

/** `DiagramType.STATE.getStyleName()` (`DiagramType.java`). */
const STATE_STYLE_NAME = 'stateDiagram';

/** `plantuml.skin:6`'s `root { FontName SansSerif }`: an arrow naming it draws with the theme's family. */
const SKIN_FONT_NAME = 'SansSerif';

/** What `drawU` draws a transition's line, head and label with, before the link's own colour applies. */
export interface StateArrowLook {
  readonly font: ArrowLabelFont;
  readonly lineColor: Paint;
  /** `undefined`: a transparent `HeadColor` (only the line draws). */
  readonly headColor: Paint | undefined;
  /** `styleLine.getStroke()` (`SvekEdge.java:901`). */
  readonly stroke: UStroke;
}

/** The theme value an arrow label's font colour had before ssq: the `stateDiagram, arrow` bucket, else the font's. */
export function legacyLabelColor(theme: Theme): string {
  return stateBucketColor(theme, STATE_ARROW_BUCKET, 'font') ?? resolveArrowLabelFont(theme).color;
}

/**
 * The label's FontColor the caller tier yields to (pre-ssq): the leaf's stereotype tier first (the arrow tag cascade a
 * caller's `Partial<Theme>` or `skinparam arrow<<tag>>` set), then {@link legacyLabelColor}.
 */
export function legacyTagLabelColor(state: Pick<State, 'stereotype'>, theme: Theme): string {
  const tag = state.stereotype === undefined ? undefined : cleanStereotypeToken(state.stereotype);
  const tagColor = tag === undefined ? undefined : theme.colors.graph.stateArrowTagCascade?.[tag]?.fontColor;
  return tagColor ?? legacyLabelColor(theme);
}

function merged(builder: StyleBuilder, query: StyleQuery): Style {
  const style = builder.getMergedStyle(query);
  if (style === undefined) throw new Error('NullPointerException: no arrow style merged');
  return style;
}

/** The arrow style of the same link with no stereotype: what a `.tag { }` declaration is measured against. */
function untaggedOf(link: Link, style: Style): Style {
  if (link.getStereotype() === undefined) return style;
  return merged(link.getStyleBuilder() as StyleBuilder, getDefaultStyleDefinition(STATE_STYLE_NAME, undefined));
}

/** `style`'s `pname` colour when a `.tag` declaration set it (it differs from `untagged`'s, priority included). */
function tagTierPaint(style: Style, untagged: Style, pname: PName): Paint | undefined {
  const value = style.value(pname);
  if (value.toString() === untagged.value(pname).toString()) return undefined;
  const color = value.asColor(HColorSet.instance());
  return color === undefined || color === null ? undefined : hcolorToPaint(color);
}

/** The link's merged arrow style (`SvekEdge.java:899-900`). */
function arrowStyleOf(link: Link): Style {
  return merged(
    link.getStyleBuilder() as StyleBuilder,
    getDefaultStyleDefinition(STATE_STYLE_NAME, link.getStereotype()),
  );
}

function readFont(theme: Theme, style: Style, legacy: ArrowLabelFont): ArrowLabelFont {
  const query = style.getQuery();
  const caller = <T>(pname: PName, themeValue: T): T | undefined =>
    callerThemeValue(theme, query, pname, style.value(pname), themeValue);
  const face = style.getUFont().getFontFace();
  const name = style.value('FontName').asString();
  const bold = caller('FontStyle', legacy.weight === 'bold') ?? face.cssWeight >= 700;
  const italic = caller('FontStyle', legacy.style === 'italic') ?? face.italic;
  const colorValue = style.value('FontColor');
  return {
    family: caller('FontName', legacy.family) ?? (name === null || name === SKIN_FONT_NAME ? theme.fontFamily : name),
    size: caller('FontSize', legacy.size) ?? style.getUFont().getSize(),
    ...(bold ? { weight: 'bold' as const } : {}),
    ...(italic ? { style: 'italic' as const } : {}),
    color: caller('FontColor', legacy.color) ?? noGradient(hcolorToPaint(colorValue.asColor(HColorSet.instance()))!),
  };
}

/**
 * The label font of a link (`GraphvizImageBuilder.java:234-235`); a transition with no link (a hand-built tree)
 * keeps the theme's answer. `legacyColor` is the font colour the caller tier yields to.
 */
export function stateArrowFont(
  link: Link | undefined,
  theme: Theme,
  legacyColor: string = legacyLabelColor(theme),
): ArrowLabelFont {
  const legacy: ArrowLabelFont = { ...resolveArrowLabelFont(theme), color: legacyColor };
  return link === undefined ? legacy : readFont(theme, arrowStyleOf(link), legacy);
}

/**
 * The font of a `stateDiagramEdgeLabelStyle node` label leaf: the arrow style merged over the leaf's own skin param,
 * with the leaf's stereotype (`EntityImageTransitionLabel.java:65-70`). A leaf with no entity (a hand-built tree)
 * keeps the theme's answer. `legacyColor` is the font colour the caller tier yields to.
 */
export function transitionLabelFont(entity: Entity | undefined, theme: Theme, legacyColor: string): ArrowLabelFont {
  const legacy: ArrowLabelFont = { ...resolveArrowLabelFont(theme), color: legacyColor };
  if (entity === undefined) return legacy;
  const builder = stateStyleBuilder(entity);
  const style = merged(builder, transitionLabelStyleQuery(STATE_STYLE_NAME, entity.getStereotype()));
  const untagged = merged(builder, transitionLabelStyleQuery(STATE_STYLE_NAME, undefined));
  // A `.tag { FontColor }` tier, as the line's (see `stateArrowLookOf`).
  const tagColor = tagTierPaint(style, untagged, 'FontColor');
  return readFont(theme, style, tagColor === undefined ? legacy : { ...legacy, color: noGradient(tagColor) });
}

/** `Rainbow.build`'s `HeadColor` (`Rainbow.java:88-95`): `ValueNull` is the line colour; no colour is transparent. */
function headOf(style: Style, line: Paint): Paint | undefined {
  const head = style.value('HeadColor');
  if (head instanceof ValueNull) return line;
  const color = head.asColor(HColorSet.instance());
  if (color === undefined || (color instanceof HColorSimple && color.isTransparent())) return undefined;
  return hcolorToPaint(color);
}

function strokeOf(theme: Theme, style: Style, legacy: LegacyArrowPaint): UStroke {
  const query = style.getQuery();
  const own = style.getStroke();
  const thickness =
    callerThemeValue(theme, query, 'LineThickness', style.value('LineThickness'), legacy.caller.thickness) ??
    own.getThickness();
  const dash = callerThemeValue(theme, query, 'LineStyle', style.value('LineStyle'), legacy.dash) ?? {
    visible: own.getDashVisible(),
    space: own.getDashSpace(),
  };
  return dash.visible > 0 ? new UStroke(dash.visible, dash.space, thickness) : UStroke.withThickness(thickness);
}

/** One link's look (`SvekEdge.java:899-902`, `GraphvizImageBuilder.java:234-235`). */
export function stateArrowLookOf(link: Link, theme: Theme, legacy: LegacyArrowPaint): StateArrowLook {
  const style = arrowStyleOf(link);
  const query = style.getQuery();
  const styled = hcolorToPaint(style.value('LineColor').asColor(HColorSet.instance()))!;
  // What `.tag { LineColor }` adds over the untagged arrow style: before ssq a cascade field that survived a caller's
  // replacement of `colors.elements` (D4 addendum, #312), so the caller tier still answers with it.
  const tagLine = tagTierPaint(style, untaggedOf(link, style), 'LineColor');
  const lineColor =
    callerThemeValue(theme, query, 'LineColor', style.value('LineColor'), tagLine ?? legacy.color) ?? styled;
  // An unset `HeadColor` is the line colour (`Rainbow.java:88-89`): the caller tier's line, tag tier included.
  const head = callerThemeValue(
    theme,
    query,
    'HeadColor',
    style.value('HeadColor'),
    legacy.caller.head ?? { paint: tagLine ?? legacy.color },
  );
  return {
    font: readFont(theme, style, { ...resolveArrowLabelFont(theme), color: legacyLabelColor(theme) }),
    lineColor,
    headColor: head === undefined ? headOf(style, lineColor) : head.paint,
    stroke: strokeOf(theme, style, legacy),
  };
}

/** The `arrowLook` field of a transition's geometry; absent for a transition with no link. */
export function arrowLookField(
  t: Pick<Transition, 'link' | 'stereotype'>,
  theme: Theme,
): { arrowLook?: StateArrowLook } {
  if (t.link === undefined) return {};
  const legacy = legacyArrowPaint(t.stereotype === undefined ? {} : { stereotype: t.stereotype }, theme);
  return { arrowLook: stateArrowLookOf(t.link, theme, legacy) };
}
