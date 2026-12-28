import { describe, expect, it } from 'vitest';
import { glyphOutlines } from '../../../../../../src/core/klimt/drawing/xdot/driver-centered-character-xdot.js';
import { cornersOf, OutlineBuilder } from '../../../../../../src/core/klimt/drawing/xdot/xdot-outline.js';

describe('OutlineBuilder', () => {
  it('starts an outline at each move, and knows while it is made of lines only', () => {
    const builder = new OutlineBuilder();
    builder.moveTo(0, 0);
    builder.lineTo(3, 0);
    builder.lineTo(3, 6);
    builder.moveTo(10, 10);
    builder.lineTo(13, 10);
    builder.quadTo(13, 13, 10, 13);
    expect(builder.outlines.map((outline) => outline.straight)).toEqual([true, false]);
    expect(cornersOf(builder.outlines[0]!)).toEqual([0, 0, 3, 0, 3, 6]);
    expect(builder.outlines[1]!.chain).toEqual([10, 10, 11, 10, 12, 10, 13, 10, 13, 12, 12, 13, 10, 13]);
  });

  it('adds a cubic curve as it is given, and an arc as curves', () => {
    const builder = new OutlineBuilder();
    builder.moveTo(0, 0);
    builder.cubicTo([1, 2, 3, 4, 5, 6]);
    builder.arcTo({ rx: 5, ry: 5, rotation: 0, largeArc: false, sweep: true, x: 15, y: 6 });
    const { chain, straight } = builder.outlines[0]!;
    expect(straight).toBe(false);
    expect(chain.slice(0, 8)).toEqual([0, 0, 1, 2, 3, 4, 5, 6]);
    // Half a circle from (5,6) to (15,6): two curves.
    expect(chain).toHaveLength(8 + 2 * 6);
    expect(chain.slice(-2)).toEqual([15, 6]);
  });

  it('draws nothing for a command that comes before the first move, as an SVG path', () => {
    const builder = new OutlineBuilder();
    builder.lineTo(1, 1);
    builder.quadTo(1, 1, 2, 2);
    builder.cubicTo([1, 1, 2, 2, 3, 3]);
    builder.arcTo({ rx: 1, ry: 1, rotation: 0, largeArc: false, sweep: true, x: 2, y: 0 });
    builder.close();
    expect(builder.outlines).toEqual([]);
  });

  it('closes an outline with a line back to its start, once', () => {
    const builder = new OutlineBuilder();
    builder.moveTo(0, 0);
    builder.lineTo(6, 0);
    builder.lineTo(6, 6);
    builder.close();
    expect(cornersOf(builder.outlines[0]!)).toEqual([0, 0, 6, 0, 6, 6, 0, 0]);
    builder.close();
    expect(cornersOf(builder.outlines[0]!)).toEqual([0, 0, 6, 0, 6, 6, 0, 0]);
    expect(builder.outlines[0]!.straight).toBe(true);
  });
});

describe('glyphOutlines', () => {
  it('reads the M, L, Q and Z of a glyph string: one outline for each M', () => {
    const outlines = glyphOutlines('M0,0 L6,0 Q9,3 6,6 Z M2,2 L4,2 L4,4 Z ');
    expect(outlines).toHaveLength(2);
    expect(outlines[0]!.straight).toBe(false);
    // The quadratic curve raised to a cubic one, then the line back to the start.
    expect(outlines[0]!.chain).toEqual([0, 0, 2, 0, 4, 0, 6, 0, 8, 2, 8, 4, 6, 6, 4, 4, 2, 2, 0, 0]);
    expect(cornersOf(outlines[1]!)).toEqual([2, 2, 4, 2, 4, 4, 2, 2]);
    expect(outlines[1]!.straight).toBe(true);
  });
});
