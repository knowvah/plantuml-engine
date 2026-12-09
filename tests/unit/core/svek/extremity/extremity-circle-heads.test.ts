/**
 * The circle heads drawn through a recorder, against the Java they port. `ExtremityArrowAndCircle`
 * (`ExtremityArrowAndCircle.java:60-83`): the arrow polygon rotated by `angle + PI/2` and moved `radius` (5) along the
 * angle, filled with the line colour, then a 10x10 circle at stroke 1.5 filled with the background. `ExtremityCircleCross`
 * (`ExtremityCircleCross.java:60-78`): a 14x14 circle at stroke 1.5, then the two diagonals at PI/4 and -PI/4, all
 * under the background.
 */
import { describe, expect, it } from 'vitest';

import { HColors } from '../../../../../src/core/klimt/color/HColors.js';
import type { UChange } from '../../../../../src/core/klimt/UChange.js';
import type { UGraphic } from '../../../../../src/core/klimt/UGraphic.js';
import type { UParam } from '../../../../../src/core/klimt/UParam.js';
import type { UShape } from '../../../../../src/core/klimt/UShape.js';
import { UPolygon } from '../../../../../src/core/klimt/shape/UPolygon.js';
import { DeterministicMeasurer } from '../../../../../src/core/measurer-deterministic.js';
import { ExtremityFactoryArrowAndCircle } from '../../../../../src/core/svek/extremity/ExtremityArrowAndCircle.js';
import { ExtremityFactoryCircleCross } from '../../../../../src/core/svek/extremity/ExtremityCircleCross.js';
import {
  changeLabel,
  RecordingUGraphic,
  shapeLabel,
  type RecordedEvent,
} from '../../../../helpers/recording-ugraphic.js';

const MEASURER = new DeterministicMeasurer();
const LINE = HColors.RED;
const BACKGROUND = '#FFFFFF';
const P = { x: 100, y: 50 };

/** A recorder whose param answers the line colour (`HColors.changeBack(ug)` reads it) and which keeps the shapes. */
class ParamRecorder extends RecordingUGraphic {
  constructor(
    readonly shapes: UShape[] = [],
    log: ConstructorParameters<typeof RecordingUGraphic>[1] = [],
    chain: readonly string[] = [],
  ) {
    super(MEASURER, log, chain);
  }

  override apply(change: UChange): UGraphic {
    return new ParamRecorder(this.shapes, this.log, [...this.chain, changeLabel(change)]);
  }

  override draw(shape: UShape): void {
    this.shapes.push(shape);
    super.draw(shape);
  }

  override getParam(): UParam {
    return { getColor: () => LINE } as unknown as UParam;
  }
}

type DrawEvent = Extract<RecordedEvent, { readonly draw: string }>;

/** The draws of a log: these heads open no link or group. */
function drawsOf(log: readonly RecordedEvent[]): DrawEvent[] {
  return log.filter((e): e is DrawEvent => 'draw' in e);
}

function pointsOf(shape: UShape | undefined): number[] {
  if (!(shape instanceof UPolygon)) throw new Error(`not a polygon: ${String(shape && shapeLabel(shape))}`);
  return shape.getPoints().flatMap((p) => [p.x, p.y]);
}

describe('ExtremityArrowAndCircle', () => {
  it('draws the line-filled arrow, then the background circle on the end point', () => {
    const ug = new ParamRecorder();
    // Factory angle PI/2 is head angle 0 (`ExtremityFactoryArrowAndCircle.java:58-60`): polygon turned PI/2, its tip
    // moved to (100, 50 - 5).
    new ExtremityFactoryArrowAndCircle(BACKGROUND).createUDrawable(P, Math.PI / 2, null).drawU(ug);
    expect(ug.log).toEqual([
      { draw: 'UPolygon', chain: ['back(#FF0000)'] },
      { draw: 'UEllipse(10,10)', chain: ['stroke(0,0,1.5)', `back(${BACKGROUND})`, 'translate(95,45)'] },
    ]);
    const expected = [100, 45, 104, 36, 100, 40, 96, 36, 100, 45];
    pointsOf(ug.shapes[0]).forEach((v, i) => expect(v).toBeCloseTo(expected[i]!, 9));
  });

  it('snaps a head angle within 0.05 degrees of a cardinal direction (`Extremity#manageround`)', () => {
    const exact = new ParamRecorder();
    const near = new ParamRecorder();
    new ExtremityFactoryArrowAndCircle(BACKGROUND).createUDrawable(P, Math.PI, null).drawU(exact);
    new ExtremityFactoryArrowAndCircle(BACKGROUND).createUDrawable(P, Math.PI + 0.0005, null).drawU(near);
    expect(pointsOf(near.shapes[0])).toEqual(pointsOf(exact.shapes[0]));
  });
});

describe('ExtremityCircleCross', () => {
  it('draws the circle on the end point and its two diagonals, all under the background', () => {
    const ug = new ParamRecorder();
    new ExtremityFactoryCircleCross(BACKGROUND).createUDrawable(P, 1.234, null).drawU(ug);
    const log = drawsOf(ug.log);
    expect(log).toHaveLength(ug.log.length);
    const r = 7;
    const d = r * Math.SQRT1_2;
    expect(log.map((e) => e.draw)).toEqual([
      'UEllipse(14,14)',
      expect.stringMatching(/^ULine/),
      expect.stringMatching(/^ULine/),
    ]);
    expect(log[0]!.chain).toEqual([`back(${BACKGROUND})`, 'stroke(0,0,1.5)', 'translate(93,43)']);
    const lines = log.slice(1).map((e) => {
      const [, x, y] = /^translate\(([-\d.e]+),([-\d.e]+)\)$/.exec(e.chain.at(-1)!)!;
      const [, dx, dy] = /^ULine\(([-\d.e]+),([-\d.e]+)\)$/.exec(e.draw)!;
      return [Number(x), Number(y), Number(dx), Number(dy)];
    });
    const expected = [
      [P.x + d, P.y + d, -2 * d, -2 * d],
      [P.x + d, P.y - d, -2 * d, 2 * d],
    ];
    lines.flat().forEach((v, i) => expect(v).toBeCloseTo(expected.flat()[i]!, 9));
    expect(log.slice(1).every((e) => e.chain[0] === `back(${BACKGROUND})` && e.chain.length === 2)).toBe(true);
  });
});
