/**
 * `HorizontalAlignment#draw` (`drawHorizontalAlignment`): LEFT puts the block at `xpadding`, RIGHT `xpadding` in from
 * the right edge of `width`, CENTER centred in `width`; all at `ypadding`.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/klimt/geom/HorizontalAlignment.java:79-91
 */
import { describe, expect, it } from 'vitest';
import { XDimension2D } from '../../../../../src/core/klimt/geom/XDimension2D.js';
import {
  drawHorizontalAlignment,
  HorizontalAlignment,
} from '../../../../../src/core/klimt/geom/HorizontalAlignment.js';
import type { TextBlock } from '../../../../../src/core/klimt/shape/TextBlock.js';
import { URectangle } from '../../../../../src/core/klimt/shape/URectangle.js';
import { DeterministicMeasurer } from '../../../../../src/core/measurer-deterministic.js';
import { record } from '../../../../helpers/recording-ugraphic.js';

const MEASURER = new DeterministicMeasurer();
const BLOCK_WIDTH = 30;
const BLOCK_HEIGHT = 10;
const WIDTH = 100;
const PADDING = { x: 4, y: 6 };

const BLOCK: TextBlock = {
  calculateDimension: () => new XDimension2D(BLOCK_WIDTH, BLOCK_HEIGHT),
  drawU: (ug) => ug.draw(URectangle.build(BLOCK_WIDTH, BLOCK_HEIGHT)),
};

/** Every `translate` applied to the instance that drew the block, as one `translate(x,y)` per draw. */
function drawnAt(alignment: HorizontalAlignment): string[][] {
  const log = record(MEASURER, (ug) => drawHorizontalAlignment(alignment, ug, BLOCK, PADDING, WIDTH));
  return log.flatMap((e) => ('draw' in e ? [e.chain.filter((c) => c.startsWith('translate'))] : []));
}

describe('drawHorizontalAlignment', () => {
  it('LEFT draws at the padding', () => {
    expect(drawnAt(HorizontalAlignment.LEFT)).toEqual([['translate(4,6)']]);
  });

  it('RIGHT draws the block padding.x in from the right edge: width - block - padding.x', () => {
    expect(drawnAt(HorizontalAlignment.RIGHT)).toEqual([['translate(66,6)']]);
  });

  it('CENTER draws the block centred: (width - block) / 2', () => {
    expect(drawnAt(HorizontalAlignment.CENTER)).toEqual([['translate(35,6)']]);
  });
});
