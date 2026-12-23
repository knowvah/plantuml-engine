import { describe, expect, it } from 'vitest';
import { LimitFinder } from '../../../../../src/core/klimt/drawing/LimitFinder.js';
import { renderDrawableToFragment } from '../../../../../src/core/klimt/document-shell-fragment.js';
import type { HColorOrPaint } from '../../../../../src/core/klimt/color/ColorMapper.js';
import { HColors } from '../../../../../src/core/klimt/color/HColors.js';
import { ClockwiseTopRightBottomLeft } from '../../../../../src/core/klimt/geom/ClockwiseTopRightBottomLeft.js';
import { XDimension2D } from '../../../../../src/core/klimt/geom/XDimension2D.js';
import type { TextBlock } from '../../../../../src/core/klimt/shape/TextBlock.js';
import { TextBlockBordered } from '../../../../../src/core/klimt/shape/TextBlockBordered.js';
import { URectangle } from '../../../../../src/core/klimt/shape/URectangle.js';
import { UStroke } from '../../../../../src/core/klimt/UStroke.js';
import { MeasurerStringBounder } from '../../../../../src/core/measurer-bounder.js';
import { DeterministicMeasurer } from '../../../../../src/core/measurer-deterministic.js';

const MEASURER = new DeterministicMeasurer();
const BOUNDER = new MeasurerStringBounder(MEASURER);
const INNER: TextBlock = {
  calculateDimension: () => new XDimension2D(20, 10),
  drawU: (ug) => ug.draw(URectangle.build(20, 10)),
};
/** top 1, right 2, bottom 3, left 4. */
const PADDING = ClockwiseTopRightBottomLeft.read('1 2 3 4');

interface Look {
  readonly stroke?: UStroke;
  readonly back?: HColorOrPaint;
  readonly line?: HColorOrPaint;
}

function bordered({ stroke, back, line }: Look): TextBlockBordered {
  return new TextBlockBordered(INNER, { stroke, backgroundColor: back, borderColor: line, cornersize: 8 }, PADDING);
}

function rects(look: Look): string[] {
  const { body } = renderDrawableToFragment(bordered(look), { uid: 't', width: 99, height: 99, measurer: MEASURER });
  return body.match(/<rect[^>]*>/g) ?? [];
}

describe('TextBlockBordered', () => {
  it('measures one more than the padded rectangle each way (TextBlockBordered.java:92-98)', () => {
    const dim = bordered({}).calculateDimension(BOUNDER);
    expect([dim.getWidth(), dim.getHeight()]).toEqual([27, 15]);
  });

  it('draws the padded, rounded rectangle, then the block inside its padding in the border colour', () => {
    const [box, inner, ...rest] = rects({ stroke: UStroke.withThickness(2), back: HColors.RED, line: HColors.BLUE });
    expect(rest).toEqual([]);
    expect(box).toBe(
      '<rect x="0" y="0" width="26" height="14" fill="#F00" style="stroke:#00F;stroke-width:2;" rx="4" ry="4"/>',
    );
    expect(inner).toMatch(/^<rect x="4" y="1" width="20" height="10" .*stroke:#00F;/);
  });

  it('draws no rectangle when neither the fill nor the border shows', () => {
    expect(rects({})).toHaveLength(1);
    expect(rects({ stroke: UStroke.withThickness(1), back: HColors.none() })).toHaveLength(1);
  });

  it('gives a border of thickness 0 the fill as its colour (TextBlockBordered.java:127)', () => {
    const [box] = rects({ stroke: UStroke.withThickness(0), back: HColors.RED, line: HColors.BLUE });
    expect(box).toBe('<rect x="0" y="0" width="26" height="14" fill="#F00" rx="4" ry="4"/>');
    expect(rects({ stroke: UStroke.withThickness(0), line: HColors.BLUE })).toHaveLength(1);
  });

  it('counts the rectangle in the ink, whose canvas is black (UGraphicNo.java:91-93)', () => {
    const finder = LimitFinder.create(BOUNDER, true);
    bordered({ back: HColors.BLACK }).drawU(finder);
    // Only the inner block: a black fill is the canvas's own.
    expect(finder.getMinMax().getMaxX()).toBe(23);
    const red = LimitFinder.create(BOUNDER, true);
    bordered({ back: HColors.RED }).drawU(red);
    expect(red.getMinMax().getMaxX()).toBe(25);
  });
});
