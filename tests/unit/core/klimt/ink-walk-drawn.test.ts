/**
 * `ink-walk.ts#runInkWalkDrawn`: the `LimitFinder` walk of `draw`, `undefined` when nothing was inked (the accumulator
 * still at infinity, which `LimitFinder#getMinMax` reports as the zero box, `LimitFinder.java:245-247`) and the ink box
 * otherwise (`runInkWalk`, which keeps the zero box, is the contrast).
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/drawing/LimitFinder.java:75-85,245-247
 */
import { describe, expect, it } from 'vitest';
import { UTranslate } from '../../../../src/core/klimt/UTranslate.js';
import { driverBounderFor, runInkWalk, runInkWalkDrawn } from '../../../../src/core/klimt/drawing/ink-walk.js';
import { URectangle } from '../../../../src/core/klimt/shape/URectangle.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';

const MEASURER = new DeterministicMeasurer();
const BOUNDER = driverBounderFor(MEASURER);
const WIDTH = 20;
const HEIGHT = 10;
const X = 5;
const Y = 7;

describe('runInkWalkDrawn', () => {
  it('is undefined for a walk that draws nothing', () => {
    expect(runInkWalkDrawn(() => undefined, BOUNDER, MEASURER)).toBeUndefined();
  });

  it('answers the zero box where runInkWalk of the same empty walk does', () => {
    const box = runInkWalk(() => undefined, BOUNDER, MEASURER);
    expect([box.getMinX(), box.getMinY(), box.getMaxX(), box.getMaxY()]).toEqual([0, 0, 0, 0]);
  });

  // `LimitFinder#drawRectangle` (`LimitFinder.java:182-186`) inks from (x - 1, y - 1) to (x + w - 1, y + h - 1).
  it('answers the box of a drawn walk', () => {
    const box = runInkWalkDrawn(
      (ug) => ug.apply(new UTranslate(X, Y)).draw(URectangle.build(WIDTH, HEIGHT)),
      BOUNDER,
      MEASURER,
    )!;
    expect([box.getMinX(), box.getMinY(), box.getMaxX(), box.getMaxY()]).toEqual([
      X - 1,
      Y - 1,
      X + WIDTH - 1,
      Y + HEIGHT - 1,
    ]);
    expect([box.getWidth(), box.getHeight()]).toEqual([WIDTH, HEIGHT]);
  });
});
