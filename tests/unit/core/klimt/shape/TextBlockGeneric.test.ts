/**
 * `TextBlockGeneric`: a class's generic, in a dashed box of the generic style's colours.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/shape/TextBlockGeneric.java:46-73
 */
import { describe, expect, it } from 'vitest';
import { HColors } from '../../../../../src/core/klimt/color/HColors.js';
import { XDimension2D } from '../../../../../src/core/klimt/geom/XDimension2D.js';
import type { TextBlock } from '../../../../../src/core/klimt/shape/TextBlock.js';
import { TextBlockGeneric } from '../../../../../src/core/klimt/shape/TextBlockGeneric.js';
import { ULine } from '../../../../../src/core/klimt/shape/ULine.js';
import { drawnAt, testStringBounder } from '../../../../helpers/legacy-leaf-images.js';
import { tagsOf } from '../../../../helpers/svg-tags.js';

const INNER: TextBlock = {
  calculateDimension: () => new XDimension2D(12, 14),
  drawU: (ug) => ug.draw(ULine.hline(12)),
};

describe('TextBlockGeneric', () => {
  it('is the size of the block it frames', () => {
    const dim = new TextBlockGeneric(INNER, HColors.WHITE, HColors.BLACK).calculateDimension(testStringBounder());

    expect([dim.getWidth(), dim.getHeight()]).toEqual([12, 14]);
  });

  it('draws a 2,2 dashed box in its colours, then the block in the same colours (TextBlockGeneric.java:64-71)', () => {
    const svg = drawnAt(3, 5, (ug) => new TextBlockGeneric(INNER, HColors.WHITE, HColors.BLACK).drawU(ug));
    const [box] = tagsOf(svg, 'rect');
    const [line] = tagsOf(svg, 'line');

    expect(box).toMatchObject({ x: '3', y: '5', width: '12', height: '14', fill: '#FFF', stroke: '#000' });
    expect([box!['stroke-width'], box!['stroke-dasharray']]).toEqual(['1', '2,2']);
    // The dash is the box's alone: `ug.apply(new UStroke(2, 2, 1))` is not kept for the block.
    expect(line).toMatchObject({ x1: '3', x2: '15', stroke: '#000' });
    expect(line!['stroke-dasharray']).toBeUndefined();
  });
});
