/**
 * csd T4: `LineOfSegments`, moved from class's copy with its tests. The spread values are the jar's, read off
 * `rilali-81-gifu188`: three DOWN boxes 63.938 wide on one class.
 */
import { describe, expect, it } from 'vitest';
import { LineOfSegments } from '../../../../src/core/svek/LineOfSegments.js';

const WIDTH = 63.938;

describe('LineOfSegments (LineOfSegments.java:42-126)', () => {
  it('leaves a single segment alone (solveOverlapsInternal: size < 2)', () => {
    const los = new LineOfSegments();
    los.addSegment(3, 9);
    expect(los.solveOverlaps()).toEqual([3]);
  });

  it('leaves disjoint segments alone', () => {
    const los = new LineOfSegments();
    los.addSegment(0, 10);
    los.addSegment(20, 30);
    expect(los.solveOverlaps()).toEqual([0, 20]);
  });

  it('spreads three overlapping segments to abutting, preserving the mean (rilali pitch)', () => {
    // Pre-move X1s at the jar's un-spread pitch (the three anchors sit 20.937
    // apart around the middle link's 150.531 box).
    const x1s = [150.531 - 20.937 - 5, 150.531 - 5, 150.531 + 20.938 - 5];
    const los = new LineOfSegments();
    for (const x of x1s) los.addSegment(x, x + WIDTH + 10);
    const res = los.solveOverlaps();
    expect(res[0]! + 5).toBeCloseTo(76.594, 2);
    expect(res[1]! + 5).toBeCloseTo(150.531, 2);
    expect(res[2]! + 5).toBeCloseTo(224.469, 2);
  });

  it('reports the index order it was given, not the sorted order', () => {
    const los = new LineOfSegments();
    los.addSegment(10, 20);
    los.addSegment(0, 10.5);
    // Sorted: 0..10.5 then 10..20, which overlap by 0.5. Each moves half of it, about the mean.
    expect(los.solveOverlaps()).toEqual([10.25, -0.25]);
  });
});
