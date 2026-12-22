/**
 * dsd T13: the caller tier of a description line, as state's (`state-svek-caller-theme.ts`). A caller's
 * `RenderOptions.theme` keeps the reach it had when description's renderer drew the lines: the background behind a
 * decor, `arrowLollipopColor`, `arrowThickness` on a line style the document sets, and the note on a link. Under
 * `skinparam mode dark` a caller-themed render stores no arrow style on its link records (`index.ts#layoutSync`), so
 * there the line, the label and the quantifiers take the theme's whole arrow look. Without a caller theme every input
 * is core's, unchanged: jar-identical.
 *
 * The link's own colours and stroke still win (`SvekEdge.java:909-918, 928-929`); the DOT table keeps the size the pass
 * measured.
 */
import { ColorType } from '../../core/abel/ColorType.js';
import type { Link } from '../../core/abel/Link.js';
import {
  fontConfigurationOf,
  resolveArrowLabelFont,
  resolveCardinalityFont,
  type ArrowLabelFont,
} from '../../core/arrow-label-font.js';
import { paintTextColor } from '../../core/decoration/symbol/usymbol-resolve.js';
import type { FontConfiguration } from '../../core/klimt/shape/UText.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import { callerThemeValue, hasCallerTheme } from '../../core/style-caller-theme.js';
import { cleanStereotypeToken } from '../../core/style-map-element.js';
import type { PName } from '../../core/style/PName.js';
import type { SName } from '../../core/style/SName.js';
import type { Style } from '../../core/style/Style.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import { parseStyleText } from '../../core/style/StyleLoader.js';
import { StyleQueries } from '../../core/style/StyleQueries.js';
import type { StyleQuery } from '../../core/style/StyleQuery.js';
import type { SvekEdgeEndText, SvekEdgeInput } from '../../core/svek/SvekEdge.js';
import type { SvekEdgeLine } from '../../core/svek/svek-edge-line.js';
import { getStyleName } from '../../core/svek/diagram-type-style-name.js';
import {
  buildLabelOnly,
  labelFontOf,
  mergedLabelText,
  quantifierBlock,
  styleBuilderOf,
  type EdgeTextContext,
} from '../../core/svek/svek-edge-texts.js';
import { elementGradient } from '../../core/theme-element-resolve.js';
import type { Theme } from '../../core/theme.js';
import { BlocLines } from '../../core/utils/BlocLines.js';
import type { DescriptiveLink } from './ast.js';
import type { DescriptionDiagram } from './DescriptionDiagram.js';
import { callerNoteBuilder } from './description-caller-note.js';

/** `arrow { … cardinality { … } }` as `<style>` selectors. */
const ARROW_SELECTOR = 'arrow';
const CARDINALITY_SELECTOR = 'cardinality';

/** What every line of one layout is read with. */
interface CallerContext {
  readonly theme: Theme;
  readonly edge: EdgeTextContext;
}

/** The theme's `<style> arrow { .tag { … } }` of the link's stereotype. @see SvekEdge.java:843-846 */
function tagLook(record: DescriptiveLink, theme: Theme) {
  const cascade = theme.colors.graph.descriptionArrowTagCascade;
  if (record.stereotype === undefined || cascade === undefined) return undefined;
  return cascade[cleanStereotypeToken(record.stereotype)];
}

/** The theme's label font: its arrow font, in the arrow style's colour, else the stereotype's. */
function themeLabelFont(record: DescriptiveLink, theme: Theme): FontConfiguration {
  const font = fontConfigurationOf(resolveArrowLabelFont(theme));
  const scoped = theme.colors.elements?.arrow?.font;
  const color = record.textColor ?? tagLook(record, theme)?.fontColor;
  if (color !== undefined) return { ...font, color };
  return scoped === undefined ? font : { ...font, color: paintTextColor(scoped) };
}

function themeCardinalityFont(theme: Theme): FontConfiguration {
  return fontConfigurationOf(resolveCardinalityFont(theme));
}

/** The label block in `font`, merged with the link's note in the caller's note look. @see SvekEdge.java:279-326 */
function labelIn(
  input: SvekEdgeInput,
  line: SvekEdgeLine,
  font: FontConfiguration,
  ctx: CallerContext,
): Partial<SvekEdgeInput> {
  if (input.label === undefined) return {};
  const link = line.getLink();
  const labelOnly = buildLabelOnly(link, font, ctx.edge, line);
  if (link.getNote() === undefined) return { label: { ...input.label, block: labelOnly } };
  const noteBuilder = callerNoteBuilder(styleBuilderOf(link), ctx.theme);
  return { label: { ...input.label, block: mergedLabelText(link, labelOnly, ctx.edge, noteBuilder).text } };
}

/** What the theme paints behind the decors. @see SvekEdge.java:266-268, 1007-1013 */
function backgroundsIn(input: SvekEdgeInput, theme: Theme): Partial<SvekEdgeInput> {
  const { background, arrowLollipopColor } = theme.colors;
  if (input.middleDecor === undefined) return { backgroundColor: background };
  const backColor = arrowLollipopColor ?? background;
  return {
    backgroundColor: background,
    middleDecor: { ...input.middleDecor, backColor, diagramBackColor: background },
  };
}

/** `linkType.getStroke3(defaultThickness)` with the theme's thickness. @see SvekEdge.java:921-931 */
function strokeIn(link: Link, thickness: number | undefined): Partial<SvekEdgeInput> {
  if (thickness === undefined || link.getColors().getSpecificLineStroke() !== undefined) return {};
  return { stroke: link.getType().getStroke3(UStroke.withThickness(thickness)) };
}

/** The whole arrow look of the theme, for a record with no stored arrow style. */
function unstyledIn(
  input: SvekEdgeInput,
  link: Link,
  record: DescriptiveLink,
  ctx: CallerContext,
): Partial<SvekEdgeInput> {
  const { theme } = ctx;
  const { graph, arrow } = theme.colors;
  const tag = tagLook(record, theme);
  // Code review: a caller-set descriptionCascadeArrowColor outranks the document's own `skinparam ArrowColor` here; no
  // test pins that precedence. Revisit if #312 makes the caller theme config that later declarations override.
  const color = tag?.color ?? elementGradient(theme, 'arrow', 'border') ?? graph.descriptionCascadeArrowColor ?? arrow;
  const own = link.getColors().getColor(ColorType.ARROW, ColorType.LINE) !== undefined;
  const font = themeCardinalityFont(theme);
  // Code review: an end here always has quantifier text, as description links carry no roles.
  // Revisit if they do: `quantifierBlock` answers undefined for a role-only end.
  const end = (from: SvekEdgeEndText | undefined, text: string | undefined): SvekEdgeEndText | undefined =>
    from === undefined ? undefined : { ...from, block: quantifierBlock(text, font, ctx.edge)! };
  const tail = end(input.tailQuantifier, link.getQuantifier1());
  const head = end(input.headQuantifier, link.getQuantifier2());
  return {
    ...(own ? {} : { color, headColor: color }),
    ...strokeIn(link, tag?.thickness ?? graph.arrowThickness),
    ...(tail === undefined ? {} : { tailQuantifier: tail }),
    ...(head === undefined ? {} : { headQuantifier: head }),
  };
}

function callerLook(input: SvekEdgeInput, line: SvekEdgeLine, record: DescriptiveLink, ctx: CallerContext) {
  const link = line.getLink();
  const { theme, edge } = ctx;
  const unstyled = record.arrowStyle === undefined;
  const font = unstyled ? themeLabelFont(record, theme) : labelFontOf(link, edge.diagramType, edge.skinParam);
  const styledStroke = link.getType().getStyle().isNormal() ? {} : strokeIn(link, theme.colors.graph.arrowThickness);
  return {
    ...input,
    ...backgroundsIn(input, theme),
    ...(unstyled ? unstyledIn(input, link, record, ctx) : styledStroke),
    ...(unstyled || link.getNote() !== undefined ? labelIn(input, line, font, ctx) : {}),
  };
}

/** Each line's input under the caller tier; the inputs themselves without a caller theme. */
export function withCallerLinkLooks(
  inputs: ReadonlyMap<SvekEdgeLine, SvekEdgeInput>,
  diagram: DescriptionDiagram,
  theme: Theme,
  edge: EdgeTextContext,
): ReadonlyMap<SvekEdgeLine, SvekEdgeInput> {
  if (!hasCallerTheme(theme)) return inputs;
  const out = new Map<SvekEdgeLine, SvekEdgeInput>();
  for (const [line, input] of inputs) {
    const record = diagram.getLinkRecord(line.getLink());
    out.set(line, record === undefined ? input : callerLook(input, line, record, { theme, edge }));
  }
  return out;
}

/** The properties a style reads as the font: its name, size and the two axes of the face. */
function fontValues(font: ArrowLabelFont): [PName, string][] {
  return [
    ['FontName', font.family],
    ['FontSize', String(font.size)],
    ['FontStyle', font.style === 'italic' ? 'italic' : 'plain'],
    ['FontWeight', font.weight === 'bold' ? 'bold' : 'normal'],
  ];
}

/** `<style>` lines for the font properties the document left at the default skin's (`style-caller-theme.ts`). */
function callerFontLines(theme: Theme, builder: StyleBuilder, query: StyleQuery, font: ArrowLabelFont): string[] {
  const style: Style | undefined = builder.getMergedStyle(query);
  return fontValues(font)
    .filter(([pname, value]) => callerThemeValue(theme, query, pname, style?.value(pname), value) !== undefined)
    .map(([pname, value]) => `${pname} ${value}`);
}

/** The theme's arrow and cardinality fonts as styles over `builder`; none where the document set its own. */
function callerFontStyles(builder: StyleBuilder, theme: Theme, styleName: SName): Style[] {
  const arrow = callerFontLines(theme, builder, StyleQueries.ARROW.add(styleName), resolveArrowLabelFont(theme));
  const cardinalityQuery = StyleQueries.ARROW_CARDINALITY.add(styleName);
  const cardinality = callerFontLines(theme, builder, cardinalityQuery, resolveCardinalityFont(theme));
  if (arrow.length === 0 && cardinality.length === 0) return [];
  const nested = cardinality.length === 0 ? [] : [`${CARDINALITY_SELECTOR} {`, ...cardinality, '}'];
  return parseStyleText(BlocLines.fromArray([`${ARROW_SELECTOR} {`, ...arrow, ...nested, '}']), builder);
}

/**
 * A caller-themed render of a link with no stored arrow style (`skinparam mode dark`) draws the theme's arrow and
 * cardinality fonts (`callerLook`). Core sizes the label and quantifiers with the font its link's style builder
 * answers, so that builder takes the theme's font where the document left the default skin's: the table the DOT
 * reserves is then the size of the text drawn. The builder is the one the links were made under, loaded in place
 * (`StyleBuilder#loadInternal`, as a `<style>` block is), since a link keeps no setter for its builder. Without a
 * caller theme this does nothing.
 */
export function applyCallerLinkFonts(diagram: DescriptionDiagram, theme: Theme): void {
  if (!hasCallerTheme(theme)) return;
  const styleName = getStyleName(diagram.getDiagramType());
  const loaded = new Set<StyleBuilder>();
  for (const link of diagram.getLinks()) {
    const builder = styleBuilderOf(link);
    if (loaded.has(builder) || diagram.getLinkRecord(link)?.arrowStyle !== undefined) continue;
    loaded.add(builder);
    for (const style of callerFontStyles(builder, theme, styleName)) builder.loadInternal(style.getQuery(), style);
  }
}
