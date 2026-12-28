import { describe, expect, it } from 'vitest';
import { TransparentFillBehavior } from '../../../../../../src/core/klimt/drawing/svg/svg-graphics-core.js';
import { XdotGraphics } from '../../../../../../src/core/klimt/drawing/xdot/xdot-graphics.js';
import { OutlineBuilder, type Outline } from '../../../../../../src/core/klimt/drawing/xdot/xdot-outline.js';
import { twoColorGradient, XDOT_TRANSPARENT } from '../../../../../../src/core/klimt/drawing/xdot/xdot-paint.js';
import type { XdotStep } from '../../../../../../src/core/xdot/xdot-types.js';
import { BLACK, BLUE, PLAIN_FONT, RED } from '../../../../../helpers/xdot-graph.js';

const BLACK_PEN = { color: BLACK, width: 1, style: 'solid' } as const;
const NO_PEN = { color: XDOT_TRANSPARENT, width: 1, style: 'solid' } as const;
const RUN = { x: 1, y: 2, width: 30, text: 'Hello', font: PLAIN_FONT };

const stepsOf = (xdot: XdotGraphics): XdotStep[] => xdot.getLayers().flatMap((layer) => layer.steps);

/** A triangle left open: two lines from (0,0). */
function openTriangle(): Outline[] {
  const builder = new OutlineBuilder();
  builder.moveTo(0, 0);
  builder.lineTo(10, 0);
  builder.lineTo(5, 8);
  return builder.outlines;
}

describe('XdotGraphics: the paint that is set', () => {
  it('starts as SvgGraphics starts: a black fill and a black line one unit wide', () => {
    const xdot = new XdotGraphics();
    xdot.rectangle({ x: 0, y: 0, width: 4, height: 2, rx: 0, ry: 0 }, 0);
    expect(stepsOf(xdot)).toEqual([{ op: 'polygon', points: [0, 0, 4, 0, 4, 2, 0, 2], pen: BLACK_PEN, fill: BLACK }]);
  });

  it('keeps a paint until it is set again', () => {
    const xdot = new XdotGraphics();
    xdot.setFillColor('#FF0000');
    xdot.setStrokeColor('#0000FF');
    xdot.setStrokeWidth(2, null);
    xdot.ellipse(5, 5, 2, 1, 0);
    xdot.ellipse(9, 5, 2, 1, 0);
    const pen = { color: BLUE, width: 2, style: 'solid' };
    expect(stepsOf(xdot)).toEqual([
      { op: 'ellipse', cx: 5, cy: 5, rx: 2, ry: 1, pen, fill: RED },
      { op: 'ellipse', cx: 9, cy: 5, rx: 2, ry: 1, pen, fill: RED },
    ]);
  });

  it.each([null, 'none', 'transparent', '#00000000'])('takes %j as no fill and as no line', (color) => {
    const xdot = new XdotGraphics();
    xdot.setFillColor(color);
    xdot.setStrokeColor(color);
    xdot.rectangle({ x: 0, y: 0, width: 4, height: 2, rx: 0, ry: 0 }, 0);
    expect(xdot.getLayers()).toEqual([]);
  });

  it('keeps a transparent fill that is asked for as an opacity: the shape is there and shows nothing', () => {
    const xdot = new XdotGraphics();
    xdot.setStrokeColor(null);
    xdot.setFillColor('#00000000', TransparentFillBehavior.WITH_FILL_OPACITY);
    xdot.rectangle({ x: 0, y: 0, width: 4, height: 2, rx: 0, ry: 0 }, 0);
    expect(stepsOf(xdot)).toEqual([
      { op: 'polygon', points: [0, 0, 4, 0, 4, 2, 0, 2], pen: NO_PEN, fill: XDOT_TRANSPARENT },
    ]);
    xdot.setFillColor(null, TransparentFillBehavior.WITH_FILL_OPACITY);
    xdot.rectangle({ x: 0, y: 0, width: 4, height: 2, rx: 0, ry: 0 }, 0);
    expect(stepsOf(xdot)).toHaveLength(1);
  });

  it('writes a colour it cannot read as it is, and records it', () => {
    const xdot = new XdotGraphics();
    xdot.setFillColor('nosuchcolor');
    xdot.setStrokeColor(null);
    xdot.rectangle({ x: 0, y: 0, width: 4, height: 2, rx: 0, ry: 0 }, 0);
    xdot.rectangle({ x: 0, y: 0, width: 4, height: 2, rx: 0, ry: 0 }, 0);
    expect(stepsOf(xdot)[0]).toMatchObject({ fill: 'nosuchcolor' });
    expect(xdot.getLosses()).toEqual([{ kind: 'color', detail: 'nosuchcolor', count: 2 }]);
  });
});

describe('XdotGraphics: text', () => {
  it('takes the fill as the colour of the text', () => {
    const xdot = new XdotGraphics();
    xdot.setFillColor('#FF0000');
    xdot.text(RUN);
    expect(stepsOf(xdot)).toEqual([{ op: 'text', align: 'left', color: RED, ...RUN }]);
  });

  it('keeps text whose fill is none, in a colour that shows nothing: the SVG has the element too', () => {
    const xdot = new XdotGraphics();
    xdot.setFillColor(null);
    xdot.text(RUN);
    expect(stepsOf(xdot)).toEqual([{ op: 'text', align: 'left', color: XDOT_TRANSPARENT, ...RUN }]);
  });

  it('takes the first colour when the fill left behind is a gradient', () => {
    const xdot = new XdotGraphics();
    xdot.setFillGradient(twoColorGradient('#0000FF', '#FF0000', '|'));
    xdot.text(RUN);
    expect(stepsOf(xdot)[0]).toMatchObject({ color: BLUE });
    xdot.setFillGradient({ x1: 0, y1: 0, x2: 1, y2: 0, userSpaceOnUse: false, stops: [] });
    xdot.text(RUN);
    expect(stepsOf(xdot)[1]).toMatchObject({ color: XDOT_TRANSPARENT });
  });
});

describe('XdotGraphics: outlines', () => {
  it('fills an open outline of lines as a polygon when nothing strokes it', () => {
    const xdot = new XdotGraphics();
    xdot.setFillColor('#FF0000');
    xdot.fillOutlines(openTriangle());
    expect(stepsOf(xdot)).toEqual([{ op: 'polygon', points: [0, 0, 10, 0, 5, 8], pen: NO_PEN, fill: RED }]);
  });

  it('draws nothing for an outline that has neither fill nor line, and nothing for no outline', () => {
    const xdot = new XdotGraphics();
    xdot.setFillColor(null);
    xdot.fillOutlines(openTriangle());
    xdot.path([], 0);
    expect(xdot.getLayers()).toEqual([]);
  });

  it('strokes several outlines one by one when there is no fill to join them for', () => {
    const xdot = new XdotGraphics();
    xdot.setFillColor(null);
    xdot.path([...openTriangle(), ...openTriangle()], 0);
    expect(stepsOf(xdot)).toEqual([
      { op: 'polyline', points: [0, 0, 10, 0, 5, 8], pen: BLACK_PEN },
      { op: 'polyline', points: [0, 0, 10, 0, 5, 8], pen: BLACK_PEN },
    ]);
  });

  it('places a gradient on the box of all the outlines of a path', () => {
    const builder = new OutlineBuilder();
    builder.moveTo(0, 0);
    builder.lineTo(10, 0);
    builder.lineTo(10, 4);
    builder.moveTo(20, 6);
    builder.lineTo(30, 6);
    builder.lineTo(30, 10);
    const xdot = new XdotGraphics();
    xdot.setFillGradient(twoColorGradient('#FF0000', '#0000FF', '|'));
    xdot.fillOutlines(builder.outlines);
    expect(stepsOf(xdot)).toHaveLength(1);
    expect(stepsOf(xdot)[0]).toMatchObject({ op: 'bezier', pen: NO_PEN, fill: { x0: 0, y0: 5, x1: 30, y1: 5 } });
  });
});
