import { describe, it, expect } from 'vitest';
import { writeSteps } from '../../../../src/core/xdot/xdot-steps.js';
import { XdotValueError } from '../../../../src/core/xdot/xdot-text.js';
import { XDOT_FONT_FLAG } from '../../../../src/core/xdot/xdot-types.js';
import type { XdotPen, XdotStep } from '../../../../src/core/xdot/xdot-types.js';
import {
  BLACK,
  BLUE,
  PAGE_HEIGHT,
  PLAIN_FONT,
  PLAIN_FONT_STATE,
  RED,
  THIN_PEN,
  THIN_PEN_STATE,
  xdotText,
} from '../../../helpers/xdot-graph.js';

const write = (...steps: XdotStep[]) => writeSteps(steps, PAGE_HEIGHT);
/** A triangle, and how it reads with y flipped on {@link PAGE_HEIGHT}. */
const TRIANGLE = [0, 0, 10, 0, 5, 8];
const TRIANGLE_TEXT = '3 0 100 10 100 5 92';

describe('writeSteps: shapes', () => {
  it('writes nothing for no steps', () => {
    expect(write()).toBe('');
  });

  it('writes an ellipse outline with its centre flipped and its two radii', () => {
    expect(write({ op: 'ellipse', cx: 10, cy: 20, rx: 5, ry: 6.5, pen: THIN_PEN })).toBe(
      `${THIN_PEN_STATE} e 10 80 5 6.5 `,
    );
  });

  it('writes a filled ellipse with a capital letter, after its fill', () => {
    expect(write({ op: 'ellipse', cx: 10, cy: 20, rx: 5, ry: 6.5, pen: THIN_PEN, fill: RED })).toBe(
      `${THIN_PEN_STATE} C 7 -#ff0000 E 10 80 5 6.5 `,
    );
  });

  it('writes a polygon with its point count', () => {
    expect(write({ op: 'polygon', points: TRIANGLE, pen: THIN_PEN })).toBe(`${THIN_PEN_STATE} p ${TRIANGLE_TEXT} `);
    expect(write({ op: 'polygon', points: TRIANGLE, pen: THIN_PEN, fill: RED })).toBe(
      `${THIN_PEN_STATE} C 7 -#ff0000 P ${TRIANGLE_TEXT} `,
    );
  });

  it('writes a polyline', () => {
    expect(write({ op: 'polyline', points: [0, 0, 10, 10], pen: THIN_PEN })).toBe(`${THIN_PEN_STATE} L 2 0 100 10 90 `);
  });

  it('writes an open curve as B and a filled one as b, the reverse of the other shapes', () => {
    const points = [0, 0, 1, 2, 3, 4, 5, 6];
    const text = '4 0 100 1 98 3 96 5 94';
    expect(write({ op: 'bezier', points, pen: THIN_PEN })).toBe(`${THIN_PEN_STATE} B ${text} `);
    expect(write({ op: 'bezier', points, pen: THIN_PEN, fill: RED })).toBe(`${THIN_PEN_STATE} C 7 -#ff0000 b ${text} `);
  });

  it('writes an image by the lower left corner of its box', () => {
    expect(write({ op: 'image', x: 10, y: 20, width: 30, height: 40, name: '_image_0_' })).toBe(
      'I 10 40 30 40 9 -_image_0_ ',
    );
  });
});

describe('writeSteps: pen and fill', () => {
  it('states a pen once while it stays the same', () => {
    const polygon: XdotStep = { op: 'polygon', points: TRIANGLE, pen: THIN_PEN, fill: RED };
    expect(write(polygon, polygon)).toBe(`${THIN_PEN_STATE} C 7 -#ff0000 P ${TRIANGLE_TEXT} P ${TRIANGLE_TEXT} `);
  });

  it('states only what changed', () => {
    const wide: XdotPen = { ...THIN_PEN, width: 2.5 };
    const dashed: XdotPen = { ...wide, style: 'dashed' };
    const blue: XdotPen = { ...dashed, color: BLUE };
    const line = (pen: XdotPen): XdotStep => ({ op: 'polyline', points: [0, 0, 10, 10], pen });
    expect(write(line(THIN_PEN), line(wide), line(dashed), line(blue))).toBe(
      `${THIN_PEN_STATE} L 2 0 100 10 90 ` +
        'S 17 -setlinewidth(2.5) L 2 0 100 10 90 ' +
        'S 6 -dashed L 2 0 100 10 90 ' +
        'c 7 -#0000ff L 2 0 100 10 90 ',
    );
  });

  it('writes a dotted line', () => {
    const pen: XdotPen = { ...THIN_PEN, style: 'dotted' };
    expect(write({ op: 'polyline', points: [0, 0, 10, 10], pen })).toBe(
      'S 15 -setlinewidth(1) S 6 -dotted c 7 -#000000 L 2 0 100 10 90 ',
    );
  });

  it('states a new fill when the fill changes', () => {
    const polygon = (fill: string): XdotStep => ({ op: 'polygon', points: TRIANGLE, pen: THIN_PEN, fill });
    expect(write(polygon(RED), polygon(BLUE))).toBe(
      `${THIN_PEN_STATE} C 7 -#ff0000 P ${TRIANGLE_TEXT} C 7 -#0000ff P ${TRIANGLE_TEXT} `,
    );
  });

  it('writes a linear gradient as graphviz does: two flipped points, then each stop', () => {
    const fill = {
      x0: 0,
      y0: 0,
      x1: 10,
      y1: 0,
      stops: [
        { at: 0, color: RED },
        { at: 1, color: BLUE },
      ],
    };
    expect(write({ op: 'polygon', points: TRIANGLE, pen: THIN_PEN, fill })).toBe(
      `${THIN_PEN_STATE} C 42 -[0 100 10 100 2 0 7 -#ff0000 1 7 -#0000ff] P ${TRIANGLE_TEXT} `,
    );
  });
});

describe('writeSteps: text', () => {
  it('writes font, color, flags, then the baseline point, alignment, width and counted text', () => {
    expect(write(xdotText('Hello', { width: 30.5 }))).toBe(`${PLAIN_FONT_STATE} T 10 80 -1 30.5 5 -Hello `);
  });

  it.each([
    ['left', -1],
    ['center', 0],
    ['right', 1],
  ] as const)('writes %s alignment as %i', (align, written) => {
    expect(write(xdotText('x', { align }))).toBe(`${PLAIN_FONT_STATE} T 10 80 ${written} 30 1 -x `);
  });

  it('states font, color and flags once while they stay the same, and only what changed after', () => {
    const bold = { ...PLAIN_FONT, flags: XDOT_FONT_FLAG.BOLD + XDOT_FONT_FLAG.ITALIC };
    const big = { ...bold, size: 20 };
    expect(
      write(xdotText('a'), xdotText('b'), xdotText('c', { font: bold }), xdotText('d', { font: big, color: RED })),
    ).toBe(
      `${PLAIN_FONT_STATE} T 10 80 -1 30 1 -a T 10 80 -1 30 1 -b ` +
        't 3 T 10 80 -1 30 1 -c ' +
        'F 20 10 -sans-serif c 7 -#ff0000 T 10 80 -1 30 1 -d ',
    );
  });

  it('counts a font family in bytes', () => {
    const font = { ...PLAIN_FONT, family: 'Zapf Dingbäts' };
    expect(write(xdotText('x', { font }))).toBe('F 14 14 -Zapf Dingbäts c 7 -#000000 t 0 T 10 80 -1 30 1 -x ');
  });

  it('counts non-ASCII text in bytes and doubles a backslash', () => {
    expect(write(xdotText('é→日本'))).toBe(`${PLAIN_FONT_STATE} T 10 80 -1 30 11 -é→日本 `);
    expect(write(xdotText('C:\\dir\\'))).toBe(`${PLAIN_FONT_STATE} T 10 80 -1 30 7 -C:\\\\dir\\\\ `);
  });

  it('shares the pen color between text and shapes', () => {
    expect(write(xdotText('x'), { op: 'polyline', points: [0, 0, 10, 10], pen: THIN_PEN })).toBe(
      `${PLAIN_FONT_STATE} T 10 80 -1 30 1 -x S 15 -setlinewidth(1) S 5 -solid L 2 0 100 10 90 `,
    );
    expect(BLACK).toBe(THIN_PEN.color);
  });
});

describe('writeSteps: numbers that are not finite', () => {
  it.each([
    ['an ellipse', { op: 'ellipse', cx: Number.NaN, cy: 0, rx: 1, ry: 1, pen: THIN_PEN }],
    ['a polygon', { op: 'polygon', points: [0, 0, 1, Number.POSITIVE_INFINITY], pen: THIN_PEN }],
    ['a pen width', { op: 'polyline', points: [0, 0, 1, 1], pen: { ...THIN_PEN, width: Number.NaN } }],
    ['a text width', xdotText('x', { width: Number.NEGATIVE_INFINITY })],
    ['a font size', xdotText('x', { font: { ...PLAIN_FONT, size: Number.NaN } })],
    ['an image', { op: 'image', x: 0, y: 0, width: Number.NaN, height: 1, name: 'i' }],
  ] as const)('rejects %s', (_what, step) => {
    expect(() => write(step)).toThrow(XdotValueError);
  });

  it('rejects a page height that is not finite', () => {
    expect(() => writeSteps([{ op: 'polyline', points: [0, 0, 1, 1], pen: THIN_PEN }], Number.NaN)).toThrow(
      new XdotValueError('NaN is not a finite number'),
    );
  });

  it('rejects a point list of odd length', () => {
    expect(() => write({ op: 'polyline', points: [0, 0, 1], pen: THIN_PEN })).toThrow(
      new XdotValueError('a point list has an odd number of values: 3'),
    );
  });
});
