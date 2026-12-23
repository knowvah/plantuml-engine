/**
 * StringWithArrow: a link label that opens or closes with `<` or `>`, which upstream takes off the text and draws as a
 * triangle pointing along the link (the "magic arrow"), one per line when a label has several such lines.
 *
 * The glyph holds the line (`GuideLine`), not an angle: the label is sized before the line is solved.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/StringWithArrow.java:51-129
 */
import { LinkArrow, mute } from '../abel/LinkArrow.js';
import { Display } from '../klimt/creole/Display.js';
import type { CreoleRenderContext } from '../klimt/creole/DisplayCreole.js';
import { hasSeveralGuideLinesOfString } from '../klimt/creole/DisplayNewlines.js';
import type { HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import { VerticalAlignment } from '../klimt/geom/VerticalAlignment.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import { TextBlockArrow2 } from '../klimt/shape/TextBlockArrow2.js';
import { TextBlockUtils } from '../klimt/shape/TextBlockUtils.js';
import type { Pragma } from '../skin/Pragma.js';
import { trin } from '../string-utils-trim.js';
import { eventuallyRemoveStartingAndEndingDoubleQuote } from '../url/Url.js';
import type { GuideLine } from './GuideLine.js';
import type { SvekSkinParam } from './svek-skin-param.js';

/** The one-argument format of `eventuallyRemoveStartingAndEndingDoubleQuote` here: double quotes only. */
const DOUBLE_QUOTE = '"';

/** What {@link parseMagicArrowLabel} takes off a label; a bare `<` or `>` leaves no text. */
interface MagicArrowLabel {
  readonly text: string | undefined;
  readonly direction: 'forward' | 'backward';
}

/**
 * The arrow token of a one-line label, in upstream's own check order; `undefined` for a label that has none
 * (`linkArrow = NONE_OR_SEVERAL`). @see StringWithArrow.java:68-89
 */
function parseMagicArrowLabel(label: string): MagicArrowLabel | undefined {
  if (label === '<') return { text: undefined, direction: 'backward' };
  if (label === '>') return { text: undefined, direction: 'forward' };
  if (label.startsWith('< ')) return { text: trin(label.slice(2)), direction: 'backward' };
  if (label.startsWith('> ')) return { text: trin(label.slice(2)), direction: 'forward' };
  if (label.endsWith(' >')) return { text: trin(label.slice(0, -2)), direction: 'forward' };
  if (label.endsWith(' <')) return { text: trin(label.slice(0, -2)), direction: 'backward' };
  return undefined;
}

/** @see StringWithArrow.java:51-129 */
export class StringWithArrow {
  private readonly label: string | undefined;
  private readonly linkArrow: LinkArrow;

  /** @see StringWithArrow.java:56-91 */
  constructor(completeLabel: string | undefined) {
    this.linkArrow = LinkArrow.NONE_OR_SEVERAL;
    this.label = undefined;
    if (completeLabel === undefined) return;

    const text = eventuallyRemoveStartingAndEndingDoubleQuote(completeLabel, DOUBLE_QUOTE);
    const magic = hasSeveralGuideLinesOfString(text) ? undefined : parseMagicArrowLabel(text);
    if (magic === undefined) {
      this.label = text;
      return;
    }
    this.linkArrow = magic.direction === 'backward' ? LinkArrow.BACKWARD : LinkArrow.DIRECT_NORMAL;
    this.label = magic.text;
  }

  /** @see StringWithArrow.java:93-95 */
  getLabel(): string | undefined {
    return this.label;
  }

  /** @see StringWithArrow.java:97-99 */
  getLinkArrow(): LinkArrow {
    return this.linkArrow;
  }

  /** `Display.getWithNewlines(pragma, label)`; no label is `Display.NULL`. @see StringWithArrow.java:101-103 */
  getDisplay(pragma: Pragma): Display {
    return Display.getWithNewlines(pragma, this.label ?? null);
  }
}

/** The glyph left of `label`, centred on it. @see StringWithArrow.java:105-108 */
export function addMagicArrow(
  label: TextBlock,
  guide: GuideLine,
  font: CreoleRenderContext['fontConfiguration'],
): TextBlock {
  return TextBlockUtils.mergeLR(new TextBlockArrow2(guide, font), label, VerticalAlignment.CENTER);
}

/**
 * One block per line of `label`, each with its own glyph when it carries one, stacked by `alignment`. A line wraps at
 * `skinParam.maxMessageSize()`; the arrow style's width is not read here.
 * @see StringWithArrow.java:115-127
 */
export function addSeveralMagicArrows(
  label: Display,
  guide: GuideLine,
  ctx: CreoleRenderContext,
  alignment: HorizontalAlignment,
  skinParam: SvekSkinParam,
): TextBlock {
  let result: TextBlock = TextBlockUtils.EMPTY_TEXT_BLOCK;
  for (const cs of label) {
    const tmp = new StringWithArrow(String(cs));
    let block = tmp.getDisplay(skinParam.getPragma()).create9(ctx, alignment, skinParam.maxMessageSize());
    if (tmp.getLinkArrow() !== LinkArrow.NONE_OR_SEVERAL)
      block = addMagicArrow(block, mute(tmp.getLinkArrow(), guide), ctx.fontConfiguration);

    result = TextBlockUtils.mergeTB(result, block, alignment);
  }
  return result;
}
