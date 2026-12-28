import { describe, expect, it } from 'vitest';

import { ShapeType } from '../../../../../src/core/svek/ShapeType.js';
import {
  EntityImageTransitionLabel,
  TRANSITION_LABEL_MARGIN,
  TRANSITION_LABEL_ROUND_CORNER,
  TRANSITION_LABEL_SHAPE_TYPE,
} from '../../../../../src/core/svek/image/EntityImageTransitionLabel.js';
import { LeafType } from '../../../../../src/core/abel/LeafType.js';
import { Display } from '../../../../../src/core/klimt/creole/Display.js';
import { DeterministicMeasurer } from '../../../../../src/core/measurer-deterministic.js';
import { MeasurerStringBounder } from '../../../../../src/core/measurer-bounder.js';
import { createEntityImageBlockInternal } from '../../../../../src/core/svek/GeneralImageBuilder.js';
import { renderDrawableToFragment } from '../../../../../src/core/klimt/document-shell-fragment.js';
import { parseDescriptionLines } from '../../../../helpers/description-parse.js';

/** The label leaf of `A -[node]-> B : <label>` and its image, as the driver asks for it. */
function labelImage(style: string[], label: string, edit?: (leaf: { setDisplay(d: Display): void }) => void) {
  const diagram = parseDescriptionLines(...style, 'component A', 'component B', `A -[node]-> B : ${label}`).diagram!;
  const leaf = [...diagram.leafs()].find((l) => l.getLeafType() === LeafType.STATE_TRANSITION_LABEL)!;
  edit?.(leaf);
  const skinParam = diagram.getSkinParam() as unknown as Parameters<typeof createEntityImageBlockInternal>[1];
  const unused = undefined as never;
  return createEntityImageBlockInternal(leaf, skinParam, unused, {
    isHideEmptyDescriptionForState: false,
    portionShower: unused,
  });
}

const SB = new MeasurerStringBounder(new DeterministicMeasurer());
function sizeOf(image: { calculateDimension(sb: typeof SB): { getWidth(): number; getHeight(): number } }) {
  const dim = image.calculateDimension(SB);
  return [dim.getWidth(), dim.getHeight()];
}

// EntityImageTransitionLabel.java:59 (MARGIN 4), :89-98 (dimension), :117-133 (drawU), :135-138 (RECTANGLE).
describe('EntityImageTransitionLabel', () => {
  it('is a plain DOT rectangle, rounded 5 when drawn', () => {
    expect(TRANSITION_LABEL_MARGIN).toBe(4);
    expect(TRANSITION_LABEL_SHAPE_TYPE).toBe(ShapeType.RECTANGLE);
    expect(TRANSITION_LABEL_ROUND_CORNER).toBe(5);
  });
});

describe('EntityImageTransitionLabel, the image of a description label entity', () => {
  it('is what GeneralImageBuilder.java:218-219 builds, sized as the arrow label plus the margin', () => {
    const image = labelImage([], 'go');
    expect(image).toBeInstanceOf(EntityImageTransitionLabel);
    expect(image.getShapeType()).toBe(ShapeType.RECTANGLE);
    const [width, height] = sizeOf(image);
    expect(width).toBeCloseTo(22.4625, 4);
    expect(height).toBe(21);
  });

  // `EntityImageTransitionLabel.java:117-133`: an unfilled, unstroked frame rounded 5, then the text 4 in, no group.
  it('draws its frame, then the text at the margin', () => {
    const drawable = labelImage([], 'go');
    const measurer = new DeterministicMeasurer();
    const { body } = renderDrawableToFragment(drawable, { uid: 'label', width: 0, height: 0, measurer });
    expect(body).toBe(
      '<rect x="0" y="0" width="22.462" height="21" fill="none" style="stroke:none;" rx="2.5" ry="2.5"/>' +
        '<text x="4" y="14.111" fill="#000" font-size="13" textLength="14.462">go</text>',
    );
  });

  it("reads the state diagram's arrow style, whatever the diagram (:70)", () => {
    const bigger = (diagram: string) => ['<style>', diagram, '{', 'arrow {', 'FontSize 26', '}', '}', '</style>'];
    expect(sizeOf(labelImage(bigger('stateDiagram'), 'go'))[1]).toBe(34);
    expect(sizeOf(labelImage(bigger('componentDiagram'), 'go'))[1]).toBe(21);
  });

  it('falls back to the entity name with no display (:78-82)', () => {
    const named = labelImage([], 'edge_label_3');
    expect(sizeOf(labelImage([], 'go', (leaf) => leaf.setDisplay(Display.NULL)))).toEqual(sizeOf(named));
  });
});
