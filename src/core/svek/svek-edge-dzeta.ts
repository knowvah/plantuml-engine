/**
 * `SvekEdge#getHorizontalDzeta`/`getVerticalDzeta`: the room one link asks of the graph spacing — the sum of its
 * label, tail and head text sizes along one axis (a horizontal link's widths, any other's heights) plus its two decor
 * margins; a self link asks for its decor margins only. `DotStringFactory` takes the largest over every line.
 *
 * Moved from `activity-legacy-spacing.ts` and its twin `cheneer-spacing.ts` (sdc T5); `startUid.equalsId(endUid)` is
 * the same entity at both ends (a group's special point is unique to it).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekEdge.java:1183-1235
 */
import type { Link } from '../abel/Link.js';
import { getMargin } from '../decoration/LinkDecor.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import type { EdgeTexts } from './svek-edge-texts.js';

/** One link and the texts its `SvekEdge` built. */
export interface DzetaEdge {
  readonly link: Link;
  readonly texts: Pick<EdgeTexts, 'labelDim' | 'startTailText' | 'endHeadText'>;
}

/** `ArithmeticStrategySum`: the sum of what it is fed. */
class ArithmeticStrategySum {
  private result = 0;

  eat(value: number): void {
    this.result += value;
  }

  getResult(): number {
    return this.result;
  }
}

/** @see SvekEdge.java:1183-1188 */
function getDecorDzeta(link: Link): number {
  const linkType = link.getType();
  return getMargin(linkType.getDecor1()) + getMargin(linkType.getDecor2());
}

/** `hasNoteLabelText() ? labelText.calculateDimension : nothing`, plus the tail and head texts. */
function eatTexts(
  strategy: ArithmeticStrategySum,
  texts: DzetaEdge['texts'],
  measure: (block: TextBlock) => number,
  labelSide: (dim: { readonly width: number; readonly height: number }) => number,
): void {
  if (texts.labelDim !== undefined) strategy.eat(labelSide(texts.labelDim));
  if (texts.startTailText !== undefined) strategy.eat(measure(texts.startTailText));
  if (texts.endHeadText !== undefined) strategy.eat(measure(texts.endHeadText));
}

/** @see SvekEdge.java:1190-1210 */
export function getHorizontalDzeta(edge: DzetaEdge, stringBounder: StringBounder): number {
  const { link, texts } = edge;
  if (link.getEntity1() === link.getEntity2()) return getDecorDzeta(link);

  // `isHorizontal()`: `link.getLength() == 1`.
  if (link.getLength() !== 1) return 0;

  const strategy = new ArithmeticStrategySum();
  eatTexts(
    strategy,
    texts,
    (block) => block.calculateDimension(stringBounder).getWidth(),
    (dim) => dim.width,
  );
  return strategy.getResult() + getDecorDzeta(link);
}

/** @see SvekEdge.java:1216-1234 */
export function getVerticalDzeta(edge: DzetaEdge, stringBounder: StringBounder): number {
  const { link, texts } = edge;
  if (link.getEntity1() === link.getEntity2()) return getDecorDzeta(link);

  if (link.getLength() === 1) return 0;

  const strategy = new ArithmeticStrategySum();
  eatTexts(
    strategy,
    texts,
    (block) => block.calculateDimension(stringBounder).getHeight(),
    (dim) => dim.height,
  );
  return strategy.getResult() + getDecorDzeta(link);
}
