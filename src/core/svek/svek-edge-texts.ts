/**
 * The texts a `SvekEdge` builds in its constructor and that the DOT reserves a box for: the label (with the
 * `note on link` merged onto it), the quantifiers and the roles, and `labelShield`. Only their dimensions reach the
 * DOT (`SvekEdge#appendLine`); the drawing half draws the blocks.
 *
 * Port-only: `StringWithArrow` (the "magic arrow" glyph for a `<`/`>` label guide) has no port, so a link with
 * several guide lines or an arrow direction other than `NONE_OR_SEVERAL` throws `unported:`. Neither the legacy
 * activity nor the Chen commands set a link arrow, and a label whose lines start with `<` or `>` is the only way into
 * the guide-line branch.
 *
 * The `note on link` merge is upstream's: `TextBlockUtils.mergeLR`/`mergeTB` of the `EntityImageNoteLink` block and
 * `labelOnly` (`SvekEdge.java:307-326`), so the DOT reserves the size of the block the drawing half draws (ssd D6).
 *
 * Moved from `activity-legacy-edge-text.ts` and its twin `cheneer-edge-text.ts` (sdc T5): the arrow style name is the
 * diagram type's (`DiagramType#getStyleName`), `activityDiagram` for both.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:223-388
 */
import type { Link } from '../abel/Link.js';
import { LinkArrow } from '../abel/LinkArrow.js';
import { NoteLinkStrategy } from '../abel/NoteLinkStrategy.js';
import { Position } from '../abel/Position.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import { LinkMiddleDecor } from '../decoration/LinkMiddleDecor.js';
import { ColorMapper, toSvgPaint } from '../klimt/color/ColorMapper.js';
import { Display } from '../klimt/creole/Display.js';
import { CreoleMode } from '../klimt/creole/CreoleMode.js';
import type { CreoleRenderContext } from '../klimt/creole/DisplayCreole.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { bridgeFontConfiguration } from '../klimt/font/FontConfigurationBridge.js';
import { HorizontalAlignment, horizontalAlignmentFromString } from '../klimt/geom/HorizontalAlignment.js';
import { DiagramType as UpstreamDiagramType } from '../diagram-type-set.js';
import { VerticalAlignment } from '../klimt/geom/VerticalAlignment.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { TextBlockUtils } from '../klimt/shape/TextBlockUtils.js';
import type { FontConfiguration } from '../klimt/shape/UText.js';
import { StyleBuilder } from '../style/StyleBuilder.js';
import { StyleQueries } from '../style/StyleQueries.js';
import type { StyleQuery } from '../style/StyleQuery.js';
import { getStyleName } from './diagram-type-style-name.js';
import { LABEL_SHIELD } from './extremity/MiddleCircleDecor.js';
import { EntityImageNoteLink } from './image/EntityImageNoteLink.js';
import { roseHtmlColor } from './rose-html-color.js';
import type { SvekSkinParam } from './svek-skin-param.js';
import { UnportedError } from './UnportedError.js';
import { ClassCastException, NullPointerException } from '../real/AbstractReal.js';

/** `getMessageTextAlignment`'s default, and `stateMessageAlignment`'s. @see SvekEdge.java:402-407, SkinParam.java:743 */
const MESSAGE_ALIGNMENT_DEFAULT = HorizontalAlignment.CENTER;
/** `AlignmentParam.stateMessageAlignment.name()`, the key `getValue` reads. @see AlignmentParam.java:42 */
const STATE_MESSAGE_ALIGNMENT_KEY = 'stateMessageAlignment';
/** `getHorizontalAlignment`'s `first` value. @see SkinParam.java:704 */
const ALIGNMENT_FIRST = 'first';
/** `marginLabel` of a link between two different entities (`6` for a self link). @see SvekEdge.java:372 */
const MARGIN_LABEL = 1;
const MARGIN_LABEL_SELF = 6;

/** What the DOT and the drawing half read from one link's texts. */
export interface EdgeTexts {
  /** `labelText`: `labelOnly`, merged with the `note on link`; `undefined` for `EMPTY_TEXT_BLOCK`. @see SvekEdge.java:307-326 */
  readonly labelText: TextBlock | undefined;
  /** `labelText.calculateDimension` after the note merge, `undefined` for `EMPTY_TEXT_BLOCK`. */
  readonly labelDim: { readonly width: number; readonly height: number } | undefined;
  readonly startTailText: TextBlock | undefined;
  readonly endHeadText: TextBlock | undefined;
  readonly startTailRoleText: TextBlock | undefined;
  readonly endHeadRoleText: TextBlock | undefined;
  /** `NoteLinkStrategy.HALF_NOT_PRINTED` or `HALF_PRINTED_FULL`. @see SvekEdge.java:314-317 */
  readonly divideLabelWidthByTwo: boolean;
  /** `labelShield`: 7 with a middle decor, else 0. @see SvekEdge.java:353-356 */
  readonly labelShield: number;
}

/** What `new SvekEdge(...)` reads: the diagram type, the skin param and the string bounder. */
export interface EdgeTextContext {
  readonly diagramType: DiagramType;
  readonly skinParam: SvekSkinParam;
  readonly stringBounder: StringBounder;
}

/** `getDefaultStyleDefinitionArrow`. @see GraphvizImageBuilder.java:112-118 */
export function arrowSignature(link: Link, diagramType: DiagramType): StyleQuery {
  return StyleQueries.ARROW.add(getStyleName(diagramType)).withStereotype(link.getStereotype());
}

/** `getStyleArrowCardinality`. @see GraphvizImageBuilder.java:120-126 */
function cardinalitySignature(link: Link, diagramType: DiagramType): StyleQuery {
  return StyleQueries.ARROW_CARDINALITY.add(getStyleName(diagramType)).withStereotype(link.getStereotype());
}

/** `link.getStyleBuilder()`: the builder current when the link was made (typed `object` on the `abel` stub). */
export function styleBuilderOf(link: Link): StyleBuilder {
  const builder = link.getStyleBuilder();
  if (!(builder instanceof StyleBuilder))
    throw new ClassCastException('ClassCastException: the link has no StyleBuilder');
  return builder;
}

function fontOf(signature: StyleQuery, link: Link, skinParam: SvekSkinParam): FontConfiguration {
  const style = styleBuilderOf(link).getMergedStyle(signature);
  if (style === undefined) throw new NullPointerException('NullPointerException: no arrow style merged for the link');
  return bridgeFontConfiguration(style.getFontConfiguration(skinParam.getIHtmlColorSet()));
}

/** `labelFont` of `GraphvizImageBuilder#buildImage`. @see GraphvizImageBuilder.java:228-231 */
export function labelFontOf(link: Link, diagramType: DiagramType, skinParam: SvekSkinParam): FontConfiguration {
  return fontOf(arrowSignature(link, diagramType), link, skinParam);
}

/** `cardinalityFont` of `GraphvizImageBuilder#buildImage`. @see GraphvizImageBuilder.java:232-234 */
export function cardinalityFontOf(link: Link, diagramType: DiagramType, skinParam: SvekSkinParam): FontConfiguration {
  return fontOf(cardinalitySignature(link, diagramType), link, skinParam);
}

function contextOf(font: FontConfiguration, skinParam: SvekSkinParam): CreoleRenderContext {
  return { fontConfiguration: font, spriteContainer: skinParam, atomOps: skinParam.atomOps };
}

/**
 * The link's visibility icon (the `+`/`-`/`#`/`~` `LinkArg.build` took off the label) left of the label, then the
 * margin (6 for a self link). `new Rose().getHtmlColor(skinParam, fore)` is `roseHtmlColor` with no stereotype.
 * @see SvekEdge.java:389-400
 */
function addVisibilityModifier(block0: TextBlock, link: Link, skinParam: SvekSkinParam): TextBlock {
  let block = block0;
  const visibilityModifier = link.getVisibilityModifier();
  if (visibilityModifier !== undefined) {
    const fore = toSvgPaint(
      roseHtmlColor(skinParam, undefined, visibilityModifier.getForeground()),
      ColorMapper.IDENTITY,
    );
    let visibility = visibilityModifier.getUBlock(skinParam.classAttributeIconSize(), fore, null, false);
    visibility = TextBlockUtils.withMargin(visibility, 0, 1, 2, 0);
    block = TextBlockUtils.mergeLR(visibility, block, VerticalAlignment.CENTER);
  }
  const marginLabel = link.getEntity1() === link.getEntity2() ? MARGIN_LABEL_SELF : MARGIN_LABEL;
  return TextBlockUtils.withMargin(block, marginLabel, marginLabel);
}

/**
 * The link label's creole block: the arrow style's wrap width when positive, else `skinparam maxMessageSize`,
 * `SIMPLE_LINE` mode. The part of `labelOnly` both `SvekEdge` (SvekEdge.java:294-300) and
 * `CucaDiagramFileMakerElk#getLabel` (CucaDiagramFileMakerElk.java:213-224) build alike, before each adds its margin.
 */
export function createLabelBlock(
  link: Link,
  font: FontConfiguration,
  diagramType: DiagramType,
  skinParam: SvekSkinParam,
): TextBlock {
  const arrowStyle = styleBuilderOf(link).getMergedStyle(arrowSignature(link, diagramType));
  const styleWidth = arrowStyle?.wrapWidth();
  const wrapWidth = styleWidth !== undefined && styleWidth.getMaxWidth() > 0 ? styleWidth : skinParam.maxMessageSize();
  const alignment = getMessageTextAlignment(diagramType, skinParam);
  return link.getLabel().create0(contextOf(font, skinParam), alignment, wrapWidth, CreoleMode.SIMPLE_LINE);
}

/**
 * `skinParam.getHorizontalAlignment(stateMessageAlignment, null, false, null)`. With no arrow direction, `first` is
 * LEFT, and `direction`/`reversedirection` match no arm and fall through to `fromString`, which does not know them;
 * a value `fromString` does not know is `getDefaultTextAlignment(CENTER)`.
 * @see SkinParam.java:691-747
 */
function stateMessageAlignment(skinParam: SvekSkinParam): HorizontalAlignment {
  const value = skinParam.getValue(STATE_MESSAGE_ALIGNMENT_KEY);
  if (value !== null && value.toLowerCase() === ALIGNMENT_FIRST) return HorizontalAlignment.LEFT;
  return horizontalAlignmentFromString(value) ?? skinParam.getDefaultTextAlignment(MESSAGE_ALIGNMENT_DEFAULT);
}

/** A state link's label reads `stateMessageAlignment`; every other the default text alignment. @see SvekEdge.java:402-407 */
export function getMessageTextAlignment(diagramType: DiagramType, skinParam: SvekSkinParam): HorizontalAlignment {
  if (diagramType === UpstreamDiagramType.STATE) return stateMessageAlignment(skinParam);
  return skinParam.getDefaultTextAlignment(MESSAGE_ALIGNMENT_DEFAULT);
}

/** The `labelOnly` block. @see SvekEdge.java:279-303 */
export function buildLabelOnly(link: Link, font: FontConfiguration, ctx: EdgeTextContext): TextBlock {
  if (link.getLinkArrow() !== LinkArrow.NONE_OR_SEVERAL) throw new UnportedError('StringWithArrow#addMagicArrow');
  const label = link.getLabel();
  if (label.isNull) return TextBlockUtils.EMPTY_TEXT_BLOCK;

  if (label.hasSeveralGuideLines()) throw new UnportedError('StringWithArrow#addSeveralMagicArrows');
  return addVisibilityModifier(createLabelBlock(link, font, ctx.diagramType, ctx.skinParam), link, ctx.skinParam);
}

/** The `labelOnly`'s text, for the string-based note merge: one line per display element. */
export function labelPlainText(link: Link): string {
  const label = link.getLabel();
  return label.isNull ? '' : label.asList().map(String).join('\n');
}

/**
 * `labelText` with a `note on link`: the `EntityImageNoteLink` block merged with `labelOnly`, LEFT/RIGHT side by side
 * (`mergeLR`, vertically centred), TOP/BOTTOM stacked (`mergeTB`, horizontally centred). `HALF_*` strategies set
 * `divideLabelWidthByTwo`, applied at the DOT (`eventuallyDivideByTwo`), not here.
 * @see SvekEdge.java:307-326
 */
export function mergedLabelText(
  link: Link,
  labelOnly: TextBlock,
  ctx: EdgeTextContext,
): { text: TextBlock; half: boolean } {
  const note = link.getNote()!;
  const noteOnly = new EntityImageNoteLink(note.getDisplay(), note.getColors(), ctx.skinParam, styleBuilderOf(link));
  const strategy = note.getStrategy();
  const half = strategy === NoteLinkStrategy.HALF_NOT_PRINTED || strategy === NoteLinkStrategy.HALF_PRINTED_FULL;

  let text: TextBlock;
  const position = note.getPosition();
  if (position === Position.LEFT) text = TextBlockUtils.mergeLR(noteOnly, labelOnly, VerticalAlignment.CENTER);
  else if (position === Position.RIGHT) text = TextBlockUtils.mergeLR(labelOnly, noteOnly, VerticalAlignment.CENTER);
  else if (position === Position.TOP) text = TextBlockUtils.mergeTB(noteOnly, labelOnly, HorizontalAlignment.CENTER);
  else text = TextBlockUtils.mergeTB(labelOnly, noteOnly, HorizontalAlignment.CENTER);

  return { text, half };
}

function quantifierBlock(
  text: string | undefined,
  font: FontConfiguration,
  ctx: EdgeTextContext,
): TextBlock | undefined {
  if (text === undefined) return undefined;
  return Display.getWithNewlines(ctx.skinParam.getPragma(), text).create(
    contextOf(font, ctx.skinParam),
    HorizontalAlignment.CENTER,
  );
}

/**
 * The un-truncated size of a non-empty `labelText`: `getHorizontalDzeta` sums the raw `calculateDimension`, `(int)`
 * is the DOT's. @see SvekEdge.java:1170
 */
function labelDimOf(labelText: TextBlock, ctx: EdgeTextContext): NonNullable<EdgeTexts['labelDim']> {
  const dim = labelText.calculateDimension(ctx.stringBounder);
  return { width: dim.getWidth(), height: dim.getHeight() };
}

/**
 * The texts of `link`, as `SvekEdge`'s constructor builds them.
 * @see SvekEdge.java:279-358
 */
export function buildEdgeTexts(link: Link, ctx: EdgeTextContext): EdgeTexts {
  const font = labelFontOf(link, ctx.diagramType, ctx.skinParam);
  const cardinalityFont = cardinalityFontOf(link, ctx.diagramType, ctx.skinParam);
  const labelOnly = buildLabelOnly(link, font, ctx);
  const merged = link.getNote() !== undefined ? mergedLabelText(link, labelOnly, ctx) : undefined;
  const labelText = merged?.text ?? labelOnly;
  const empty = labelText === TextBlockUtils.EMPTY_TEXT_BLOCK;

  return {
    labelText: empty ? undefined : labelText,
    labelDim: empty ? undefined : labelDimOf(labelText, ctx),
    startTailText: quantifierBlock(link.getQuantifier1(), cardinalityFont, ctx),
    endHeadText: quantifierBlock(link.getQuantifier2(), cardinalityFont, ctx),
    startTailRoleText: quantifierBlock(link.getRole1(), cardinalityFont, ctx),
    endHeadRoleText: quantifierBlock(link.getRole2(), cardinalityFont, ctx),
    divideLabelWidthByTwo: merged?.half ?? false,
    labelShield: link.getType().getMiddleDecor() === LinkMiddleDecor.NONE ? 0 : LABEL_SHIELD,
  };
}
