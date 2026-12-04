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
 * The `note on link` merge uses the string measurer's `computeMergedLabelBox` (the state/description engines' shared
 * seam) for the label side, not `TextBlockUtils.mergeLR`/`mergeTB` of the two blocks (`SvekEdge.java:305-325`); the
 * note operand is the dimension of the `EntityImageNoteLink` block the drawing half draws, as `SvekEdge.java:311-312`
 * merges the block it draws.
 *
 * Moved from `activity-legacy-edge-text.ts` and its twin `cheneer-edge-text.ts` (sdc T5): the arrow style name is the
 * diagram type's (`DiagramType#getStyleName`), `activityDiagram` for both.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:223-388
 */
import type { Link } from '../abel/Link.js';
import { LinkArrow } from '../abel/LinkArrow.js';
import { NoteLinkStrategy } from '../abel/NoteLinkStrategy.js';
import type { Position } from '../abel/Position.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import { LinkMiddleDecor } from '../decoration/LinkMiddleDecor.js';
import { computeMergedLabelBox } from '../edge-label-box-note-merge.js';
import { Display } from '../klimt/creole/Display.js';
import { CreoleMode } from '../klimt/creole/CreoleMode.js';
import type { CreoleRenderContext } from '../klimt/creole/DisplayCreole.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { bridgeFontConfiguration } from '../klimt/font/FontConfigurationBridge.js';
import { HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { TextBlockUtils } from '../klimt/shape/TextBlockUtils.js';
import type { FontConfiguration } from '../klimt/shape/UText.js';
import type { StringMeasurer } from '../measurer.js';
import { StyleBuilder } from '../style/StyleBuilder.js';
import { StyleQueries } from '../style/StyleQueries.js';
import type { StyleQuery } from '../style/StyleQuery.js';
import { getStyleName } from './diagram-type-style-name.js';
import { EntityImageNoteLink } from './image/EntityImageNoteLink.js';
import type { SvekLinkNotePosition } from './SvekEdge.js';
import type { SvekSkinParam } from './svek-skin-param.js';
import { UnportedError } from './UnportedError.js';
import { ClassCastException, NullPointerException } from '../real/AbstractReal.js';

/** `getMessageTextAlignment`'s default for a non-state diagram. @see SvekEdge.java:376-381 */
const MESSAGE_ALIGNMENT_DEFAULT = HorizontalAlignment.CENTER;
/** `marginLabel` of a link between two different entities (`6` for a self link). @see SvekEdge.java:372 */
const MARGIN_LABEL = 1;
const MARGIN_LABEL_SELF = 6;
/** `labelShield` of a link with a middle decor (0 without). @see SvekEdge.java:353-356 */
const LABEL_SHIELD_MIDDLE_DECOR = 7;

/** What the DOT and the drawing half read from one link's texts. */
export interface EdgeTexts {
  /** The label block when the link has no `note on link`, `undefined` when it has none (the empty block). */
  readonly labelBlock: TextBlock | undefined;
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

/** What `new SvekEdge(...)` reads: the diagram type, the skin param and the two measuring seams. */
export interface EdgeTextContext {
  readonly diagramType: DiagramType;
  readonly skinParam: SvekSkinParam;
  readonly stringBounder: StringBounder;
  /** The string measurer the `note on link` merge uses (see the module comment). */
  readonly measurer: StringMeasurer;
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

/** `addVisibilityModifier` without a visibility modifier: just the margin (6 for a self link). @see SvekEdge.java:362-374 */
function addVisibilityModifier(block: TextBlock, link: Link): TextBlock {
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
  const alignment = skinParam.getDefaultTextAlignment(MESSAGE_ALIGNMENT_DEFAULT);
  return link.getLabel().create0(contextOf(font, skinParam), alignment, wrapWidth, CreoleMode.SIMPLE_LINE);
}

/** The `labelOnly` block. @see SvekEdge.java:279-303 */
function buildLabelOnly(link: Link, font: FontConfiguration, ctx: EdgeTextContext): TextBlock {
  if (link.getLinkArrow() !== LinkArrow.NONE_OR_SEVERAL) throw new UnportedError('StringWithArrow#addMagicArrow');
  const label = link.getLabel();
  if (label.isNull) return TextBlockUtils.EMPTY_TEXT_BLOCK;

  if (label.hasSeveralGuideLines()) throw new UnportedError('StringWithArrow#addSeveralMagicArrows');
  return addVisibilityModifier(createLabelBlock(link, font, ctx.diagramType, ctx.skinParam), link);
}

/** The `labelOnly`'s text, for the string-based note merge: one line per display element. */
export function labelPlainText(link: Link): string {
  const label = link.getLabel();
  return label.isNull ? '' : label.asList().map(String).join('\n');
}

/** A link note's `Position`, as the drawing half's `SvekLinkNotePosition` names it. */
const NOTE_POSITIONS: Readonly<Record<Position, SvekLinkNotePosition>> = {
  LEFT: 'left',
  RIGHT: 'right',
  TOP: 'top',
  BOTTOM: 'bottom',
};

/** `note.getPosition()` in the drawing half's lower-case form. */
export function notePositionOf(position: Position): SvekLinkNotePosition {
  return NOTE_POSITIONS[position];
}

/** The note merged onto the label: `HALF_*` strategies halve the width (`dimNote` is divided at the DOT). */
function mergedNoteDim(
  link: Link,
  font: FontConfiguration,
  ctx: EdgeTextContext,
): { dim: { width: number; height: number }; half: boolean } {
  const note = link.getNote()!;
  const strategy = note.getStrategy();
  const half = strategy === NoteLinkStrategy.HALF_NOT_PRINTED || strategy === NoteLinkStrategy.HALF_PRINTED_FULL;
  // SvekEdge.java:311-312: the drawn block itself, so creole the block applies (a hidden stereotype) is measured too.
  const noteBlock = new EntityImageNoteLink(note.getDisplay(), note.getColors(), ctx.skinParam, styleBuilderOf(link));
  const drawn = noteBlock.calculateDimension(ctx.stringBounder);
  const noteDim = { width: drawn.getWidth(), height: drawn.getHeight() };
  // `half` is applied by `eventuallyDivideByTwo` at the DOT, not here: the merge is full-width.
  const box = computeMergedLabelBox({
    label: labelPlainText(link),
    noteDim,
    position: notePositionOf(note.getPosition()),
    halfWidth: false,
    hasMiddleDecor: false,
    font: { family: font.family, size: font.size },
    measurer: ctx.measurer,
    maxWidth: ctx.skinParam.maxMessageSize().getMaxWidth(),
  });
  // The un-truncated merge: `getHorizontalDzeta` sums the raw `calculateDimension`, `(int)` is the DOT's. @see SvekEdge.java:1170
  return { dim: { width: box.measuredWidth, height: box.measuredHeight }, half };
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
 * The texts of `link`, as `SvekEdge`'s constructor builds them.
 * @see SvekEdge.java:279-358
 */
export function buildEdgeTexts(link: Link, ctx: EdgeTextContext): EdgeTexts {
  const font = labelFontOf(link, ctx.diagramType, ctx.skinParam);
  const cardinalityFont = cardinalityFontOf(link, ctx.diagramType, ctx.skinParam);
  const labelOnly = buildLabelOnly(link, font, ctx);
  const merged = link.getNote() !== undefined ? mergedNoteDim(link, font, ctx) : undefined;

  let labelDim: EdgeTexts['labelDim'];
  if (merged !== undefined) labelDim = merged.dim;
  else if (labelOnly !== TextBlockUtils.EMPTY_TEXT_BLOCK) {
    const dim = labelOnly.calculateDimension(ctx.stringBounder);
    labelDim = { width: dim.getWidth(), height: dim.getHeight() };
  }

  return {
    labelBlock: merged === undefined && labelOnly !== TextBlockUtils.EMPTY_TEXT_BLOCK ? labelOnly : undefined,
    labelDim,
    startTailText: quantifierBlock(link.getQuantifier1(), cardinalityFont, ctx),
    endHeadText: quantifierBlock(link.getQuantifier2(), cardinalityFont, ctx),
    startTailRoleText: quantifierBlock(link.getRole1(), cardinalityFont, ctx),
    endHeadRoleText: quantifierBlock(link.getRole2(), cardinalityFont, ctx),
    divideLabelWidthByTwo: merged?.half ?? false,
    labelShield: link.getType().getMiddleDecor() === LinkMiddleDecor.NONE ? 0 : LABEL_SHIELD_MIDDLE_DECOR,
  };
}
