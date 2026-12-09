/**
 * `svek-edge-note-merge.ts#mergeNote` (`SvekEdge.java:318-325`): a `note on link` LEFT of the label sits beside it
 * (`mergeLR(note, label)`), RIGHT after it, TOP above it (`mergeTB(note, label)`), BOTTOM below it; side by side the
 * blocks are centred vertically, stacked horizontally. Blocks here are rectangles of known size.
 */
import { describe, expect, it } from 'vitest';
import { XDimension2D } from '../../../../src/core/klimt/geom/XDimension2D.js';
import { URectangle } from '../../../../src/core/klimt/shape/URectangle.js';
import type { TextBlock } from '../../../../src/core/klimt/shape/TextBlock.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { mergeNote } from '../../../../src/core/svek/svek-edge-note-merge.js';
import type { SvekLinkNotePosition } from '../../../../src/core/svek/SvekEdge.js';
import { record } from '../../../helpers/recording-ugraphic.js';

const MEASURER = new DeterministicMeasurer();
const SB = new MeasurerStringBounder(MEASURER);
const LABEL = { width: 30, height: 10 };
const NOTE = { width: 50, height: 20 };

/** A block drawing one `width` x `height` rectangle. */
function block({ width, height }: { width: number; height: number }): TextBlock {
  return {
    calculateDimension: () => new XDimension2D(width, height),
    drawU: (ug) => ug.draw(URectangle.build(width, height)),
  };
}

/** The merged block's size, and where each rectangle was drawn (its last `translate`, or none at the origin). */
function merged(position: SvekLinkNotePosition) {
  const tb = mergeNote(block(LABEL), block(NOTE), position);
  const dim = tb.calculateDimension(SB);
  const log = record(MEASURER, (ug) => tb.drawU(ug));
  const drawn = log.flatMap((e) =>
    'draw' in e
      ? [{ shape: e.draw, at: e.chain.filter((c) => c.startsWith('translate')).at(-1) ?? 'translate(0,0)' }]
      : [],
  );
  return { size: [dim.getWidth(), dim.getHeight()], drawn };
}

describe('mergeNote', () => {
  it('left: the note, then the label, side by side and vertically centred', () => {
    expect(merged('left')).toEqual({
      size: [80, 20],
      drawn: [
        { shape: 'URectangle(50,20)', at: 'translate(0,0)' },
        { shape: 'URectangle(30,10)', at: 'translate(50,5)' },
      ],
    });
  });

  it('right: the label, then the note, side by side and vertically centred', () => {
    expect(merged('right')).toEqual({
      size: [80, 20],
      drawn: [
        { shape: 'URectangle(30,10)', at: 'translate(0,5)' },
        { shape: 'URectangle(50,20)', at: 'translate(30,0)' },
      ],
    });
  });

  it('top: the note above the label, stacked and horizontally centred', () => {
    expect(merged('top')).toEqual({
      size: [50, 30],
      drawn: [
        { shape: 'URectangle(50,20)', at: 'translate(0,0)' },
        { shape: 'URectangle(30,10)', at: 'translate(10,20)' },
      ],
    });
  });

  it('bottom: the label above the note, stacked and horizontally centred', () => {
    expect(merged('bottom')).toEqual({
      size: [50, 30],
      drawn: [
        { shape: 'URectangle(30,10)', at: 'translate(10,0)' },
        { shape: 'URectangle(50,20)', at: 'translate(0,10)' },
      ],
    });
  });
});
