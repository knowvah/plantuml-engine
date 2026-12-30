import { describe, expect, it } from 'vitest';
import { Back } from '../../../../../../src/core/klimt/Back.js';
import { Fore } from '../../../../../../src/core/klimt/Fore.js';
import type { UGraphic } from '../../../../../../src/core/klimt/UGraphic.js';
import type { UShape } from '../../../../../../src/core/klimt/UShape.js';
import { SvgAttributes } from '../../../../../../src/core/klimt/SvgAttributes.js';
import { UStroke } from '../../../../../../src/core/klimt/UStroke.js';
import { UTranslate } from '../../../../../../src/core/klimt/UTranslate.js';
import { XDOT_TRANSPARENT } from '../../../../../../src/core/klimt/drawing/xdot/xdot-paint.js';
import { UFontFactory } from '../../../../../../src/core/klimt/font/UFontFactory.js';
import { DotPath } from '../../../../../../src/core/klimt/shape/DotPath.js';
import { UCenteredCharacter } from '../../../../../../src/core/klimt/shape/UCenteredCharacter.js';
import { UComment } from '../../../../../../src/core/klimt/shape/UComment.js';
import { UEllipse } from '../../../../../../src/core/klimt/shape/UEllipse.js';
import { UEmpty } from '../../../../../../src/core/klimt/shape/UEmpty.js';
import { UGroup, UGroupType } from '../../../../../../src/core/klimt/shape/UGroup.js';
import { UHidden } from '../../../../../../src/core/klimt/shape/UHidden.js';
import { UImage } from '../../../../../../src/core/klimt/shape/UImage.js';
import { UImageSvg } from '../../../../../../src/core/klimt/shape/UImageSvg.js';
import { svgImageHref } from '../../../../../../src/core/klimt/drawing/svg/driver-image-svg-svg.js';
import { DEFAULT_SVG_DECIMALS } from '../../../../../../src/core/svg-format.js';
import { ULine } from '../../../../../../src/core/klimt/shape/ULine.js';
import { UPath, USegmentType } from '../../../../../../src/core/klimt/shape/UPath.js';
import { UPixel } from '../../../../../../src/core/klimt/shape/UPixel.js';
import { UPolygon } from '../../../../../../src/core/klimt/shape/UPolygon.js';
import { URectangle } from '../../../../../../src/core/klimt/shape/URectangle.js';
import { UText } from '../../../../../../src/core/klimt/shape/UText.js';
import type { LinearGradientPaint } from '../../../../../../src/core/paint.js';
import { XDOT_FONT_FLAG } from '../../../../../../src/core/xdot/xdot-types.js';
import { drawOnBoth, fontOf, newXdotGraphic, stepsOf, STUB_BOUNDER } from '../../../../../helpers/xdot-drawing.js';
import { BLACK, BLUE, RED, WHITE } from '../../../../../helpers/xdot-graph.js';
import { SVG_DOCUMENT } from '../../../../../helpers/sample-images.js';
import { DEFAULT_SPOT_FACE } from '../../../../../../src/core/spot-glyph-data.js';
import { UFontFace, type UFont } from '../../../../../../src/core/klimt/font/UFont.js';

/** `FontParam.CIRCLED_CHARACTER`'s font: bold Monospaced (FontParam.java:57). */
function spotFont(size: number): UFont {
  return UFontFactory.build(DEFAULT_SPOT_FACE.family, UFontFace.bold(), size);
}

const BLACK_PEN = { color: BLACK, width: 1, style: 'solid' } as const;
const NO_PEN = { color: XDOT_TRANSPARENT, width: 1, style: 'solid' } as const;
const NBSP = '\u00A0';

/** A black line one unit wide round a red fill, moved to (20, 5). */
function redOnBlack(ug: UGraphic): UGraphic {
  return ug.apply(new Fore('#000000')).apply(new Back('#FF0000')).apply(new UTranslate(20, 5));
}

describe('URectangle', () => {
  it('is a polygon: its four corners, clockwise from the top left', () => {
    const { steps, differences } = drawOnBoth((ug) => redOnBlack(ug).draw(URectangle.build(15, 10)));
    expect(steps).toEqual([{ op: 'polygon', points: [20, 5, 35, 5, 35, 15, 20, 15], pen: BLACK_PEN, fill: RED }]);
    expect(differences).toEqual([]);
  });

  it('with rounded corners is a closed curve, the corner radius half of what the shape states', () => {
    const { steps, differences } = drawOnBoth((ug) => redOnBlack(ug).draw(URectangle.build(15, 10).rounded(5)));
    expect(steps).toHaveLength(1);
    const step = steps[0]!;
    expect(step.op).toBe('bezier');
    if (step.op !== 'bezier') return;
    // Four sides and four corners, from the end of the top left corner: x 20 + 2.5.
    expect(step.points).toHaveLength(2 + 8 * 6);
    expect(step.points.slice(0, 2)).toEqual([22.5, 5]);
    expect(step.points.slice(-2)).toEqual([22.5, 5]);
    expect(step.fill).toBe(RED);
    expect(step.pen).toEqual(BLACK_PEN);
    expect(differences).toEqual([]);
  });

  it('draws nothing when its width or its height is not positive, as the SVG backend', () => {
    const { steps, svg } = drawOnBoth((ug) => {
      redOnBlack(ug).draw(URectangle.build(-1, 10));
      redOnBlack(ug).draw(URectangle.build(10, -1));
    });
    expect(steps).toEqual([]);
    expect(svg).not.toContain('<rect');
  });

  it('with no fill and no line draws nothing', () => {
    const { steps, differences } = drawOnBoth((ug) => ug.draw(URectangle.build(15, 10)));
    expect(steps).toEqual([]);
    expect(differences).toEqual([]);
  });

  it('with a fill and no line has a pen that draws nothing', () => {
    const { steps, differences } = drawOnBoth((ug) => ug.apply(new Back('#FF0000')).draw(URectangle.build(4, 2)));
    expect(steps).toEqual([{ op: 'polygon', points: [0, 0, 4, 0, 4, 2, 0, 2], pen: NO_PEN, fill: RED }]);
    expect(differences).toEqual([]);
  });

  it('with a line of no width is not stroked', () => {
    const draw = (ug: UGraphic): void =>
      redOnBlack(ug)
        .apply(new UStroke(0, 0, 0))
        .draw(URectangle.build(4, 2));
    const { steps, differences } = drawOnBoth(draw);
    expect(steps).toEqual([{ op: 'polygon', points: [20, 5, 24, 5, 24, 7, 20, 7], pen: NO_PEN, fill: RED }]);
    expect(differences).toEqual([]);
  });
});

describe('paint', () => {
  it('writes a colour with an alpha as eight hex digits', () => {
    const { steps, differences } = drawOnBoth((ug) => ug.apply(new Back('#FF000080')).draw(URectangle.build(4, 2)));
    expect(steps[0]).toMatchObject({ fill: '#ff000080' });
    expect(differences).toEqual([]);
  });

  it('places a two colour gradient on the box of the shape', () => {
    const gradient = { color1: '#FF0000', color2: '#0000FF', policy: '|' } as const;
    const { steps, differences, losses } = drawOnBoth((ug) =>
      redOnBlack(ug).apply(new Back(gradient)).draw(URectangle.build(15, 10)),
    );
    expect(steps[0]).toMatchObject({
      fill: {
        x0: 20,
        y0: 10,
        x1: 35,
        y1: 10,
        stops: [
          { at: 0, color: RED },
          { at: 1, color: BLUE },
        ],
      },
    });
    expect(losses).toEqual([]);
    expect(differences).toEqual([]);
  });

  it('records a slanted gradient on a box that is not square: xdot draws it at another angle', () => {
    const gradient = { color1: '#FF0000', color2: '#0000FF', policy: '/' } as const;
    const { losses, differences } = drawOnBoth((ug) => ug.apply(new Back(gradient)).draw(URectangle.build(15, 10)));
    expect(losses).toEqual([{ kind: 'gradient-angle', detail: '15x10', count: 1 }]);
    expect(differences).toEqual([]);
  });

  it('keeps every stop of a gradient with several', () => {
    const gradient: LinearGradientPaint = {
      color1: '#FF0000',
      color2: '#0000FF',
      policy: '-',
      x1: 0,
      y1: 0,
      x2: 0,
      y2: 1,
      userSpaceOnUse: false,
      spreadMethod: 'PAD',
      stops: [
        { offset: 0, color: '#FF0000', opacity: 1 },
        { offset: 0.5, color: '#FFFFFF', opacity: 0.5 },
        { offset: 1, color: '#0000FF', opacity: 1 },
      ],
    };
    const { steps, differences } = drawOnBoth((ug) => ug.apply(new Back(gradient)).draw(URectangle.build(10, 20)));
    expect(steps[0]).toMatchObject({
      fill: {
        x0: 0,
        y0: 0,
        x1: 0,
        y1: 20,
        stops: [
          { at: 0, color: RED },
          { at: 0.5, color: '#ffffff80' },
          { at: 1, color: BLUE },
        ],
      },
    });
    expect(differences).toEqual([]);
  });

  it('strokes with the first colour of a gradient and records the rest as lost', () => {
    const gradient = { color1: '#FF0000', color2: '#0000FF', policy: '|' } as const;
    const { steps, losses } = drawOnBoth((ug) => ug.apply(new Fore(gradient)).draw(URectangle.build(4, 2)));
    expect(steps[0]).toMatchObject({ pen: { color: RED, width: 1, style: 'solid' } });
    expect(losses).toEqual([{ kind: 'stroke-gradient', detail: '#FF0000', count: 1 }]);
  });

  it('strokes with the first stop of a gradient that has several, and with nothing when it has none', () => {
    const stops = [
      { offset: 0, color: '#0000FF', opacity: 1 },
      { offset: 1, color: '#FF0000', opacity: 1 },
    ];
    const gradient: LinearGradientPaint = {
      color1: '#0000FF',
      color2: '#FF0000',
      policy: '|',
      x1: 0,
      y1: 0,
      x2: 1,
      y2: 0,
      userSpaceOnUse: false,
      spreadMethod: 'PAD',
      stops,
    };
    const ug = newXdotGraphic();
    ug.apply(new Fore(gradient)).draw(URectangle.build(4, 2));
    const stopless: LinearGradientPaint = { ...gradient, stops: [] };
    ug.apply(new Fore(stopless)).draw(URectangle.build(4, 2));
    expect(stepsOf(ug)).toEqual([
      { op: 'polygon', points: [0, 0, 4, 0, 4, 2, 0, 2], pen: { color: BLUE, width: 1, style: 'solid' } },
    ]);
    expect(ug.getLosses()).toEqual([
      { kind: 'stroke-gradient', detail: '#0000ff', count: 1 },
      { kind: 'stroke-gradient', detail: 'none', count: 1 },
    ]);
  });

  it('draws a line or a pixel whose colour is a gradient in its first colour, as the SVG backend', () => {
    const gradient = { color1: '#FF0000', color2: '#0000FF', policy: '|' } as const;
    const { steps, losses, differences } = drawOnBoth((ug) => ug.apply(new Fore(gradient)).draw(new ULine(10, 0)));
    expect(steps).toEqual([{ op: 'polyline', points: [0, 0, 10, 0], pen: { color: RED, width: 1, style: 'solid' } }]);
    expect(losses).toEqual([]);
    expect(differences).toEqual([]);
  });

  it('puts the width in the pen, and names a dash pattern as xdot can: dashed or dotted', () => {
    const { steps, losses, differences } = drawOnBoth((ug) => {
      ug.apply(new Fore('#000000'))
        .apply(new UStroke(7, 7, 1.5))
        .draw(new ULine(10, 0));
      ug.apply(new Fore('#000000'))
        .apply(new UStroke(1, 3, 1))
        .draw(new ULine(10, 0));
      ug.apply(new Fore('#000000'))
        .apply(new UStroke(7, 7, 1.5))
        .draw(new ULine(0, 10));
    });
    expect(steps.map((step) => (step.op === 'polyline' ? step.pen : undefined))).toEqual([
      { color: BLACK, width: 1.5, style: 'dashed' },
      // A dash no longer than the line is wide is a dot.
      { color: BLACK, width: 1, style: 'dotted' },
      { color: BLACK, width: 1.5, style: 'dashed' },
    ]);
    expect(losses).toEqual([
      { kind: 'dash-pattern', detail: '7,7', count: 2 },
      { kind: 'dash-pattern', detail: '1,3', count: 1 },
    ]);
    expect(differences).toEqual([]);
  });

  it('records a shadow, which xdot cannot draw', () => {
    const rect = URectangle.build(15, 10);
    rect.setDeltaShadow(3);
    const { steps, losses } = drawOnBoth((ug) => redOnBlack(ug).draw(rect));
    expect(steps).toHaveLength(1);
    expect(losses).toEqual([{ kind: 'shadow', detail: '3', count: 1 }]);
  });
});

describe('UEllipse', () => {
  it('is an ellipse step: its centre and its two radii', () => {
    const { steps, differences } = drawOnBoth((ug) => redOnBlack(ug).draw(UEllipse.build(16, 10)));
    expect(steps).toEqual([{ op: 'ellipse', cx: 28, cy: 10, rx: 8, ry: 5, pen: BLACK_PEN, fill: RED }]);
    expect(differences).toEqual([]);
  });

  it.each([
    ['a quarter', 0, 90],
    ['a quarter the other way', 0, -90],
    ['a third from an angle', 30, 120],
  ])('with a start and an extent is %s of the ellipse as a curve', (_name, start, extend) => {
    const draw = (ug: UGraphic): void =>
      ug
        .apply(new Fore('#000000'))
        .apply(new UTranslate(20, 5))
        .draw(new UEllipse(20, 20, start, extend));
    const { steps, differences } = drawOnBoth(draw);
    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({ op: 'bezier', pen: BLACK_PEN });
    expect(steps[0]).not.toHaveProperty('fill');
    expect(differences).toEqual([]);
  });

  it('fills an arc as the SVG does: the part between the arc and its chord', () => {
    const { steps, differences } = drawOnBoth((ug) => redOnBlack(ug).draw(new UEllipse(20, 20, 0, 90)));
    expect(steps[0]).toMatchObject({ op: 'bezier', fill: RED });
    expect(differences).toEqual([]);
  });
});

describe('ULine and UPixel', () => {
  it('a line is a polyline of two points, with a pen and no fill', () => {
    const { steps, differences } = drawOnBoth((ug) =>
      redOnBlack(ug)
        .apply(new UStroke(0, 0, 2))
        .draw(new ULine(10, -3)),
    );
    expect(steps).toEqual([
      { op: 'polyline', points: [20, 5, 30, 2], pen: { color: BLACK, width: 2, style: 'solid' } },
    ]);
    expect(differences).toEqual([]);
  });

  it('a line with no colour draws nothing', () => {
    const { steps, differences } = drawOnBoth((ug) => ug.draw(new ULine(10, 0)));
    expect(steps).toEqual([]);
    expect(differences).toEqual([]);
  });

  it('a pixel is a square half a unit wide, filled with what the shape before it was filled with', () => {
    const { steps, differences } = drawOnBoth((ug) => {
      ug.apply(new Back('#FF0000')).draw(URectangle.build(1, 1));
      ug.apply(new Fore('#0000FF')).apply(new UTranslate(3, 4)).draw(new UPixel());
    });
    expect(steps[1]).toEqual({
      op: 'polygon',
      points: [3, 4, 3.5, 4, 3.5, 4.5, 3, 4.5],
      pen: { color: BLUE, width: 0.5, style: 'solid' },
      fill: RED,
    });
    expect(differences).toEqual([]);
  });

  it('the first pixel of a drawing is filled black, the fill the SVG backend starts with', () => {
    const { steps, differences } = drawOnBoth((ug) => ug.apply(new Fore('#0000FF')).draw(new UPixel()));
    expect(steps[0]).toMatchObject({ fill: BLACK });
    expect(differences).toEqual([]);
  });
});

describe('UPolygon', () => {
  const TRIANGLE = [
    { x: 0, y: 0 },
    { x: 10, y: 0 },
    { x: 5, y: 8 },
  ];

  it('is a polygon step with its points moved to where it is drawn', () => {
    const { steps, differences } = drawOnBoth((ug) => redOnBlack(ug).draw(new UPolygon(TRIANGLE)));
    expect(steps).toEqual([{ op: 'polygon', points: [20, 5, 30, 5, 25, 13], pen: BLACK_PEN, fill: RED }]);
    expect(differences).toEqual([]);
  });

  it('with no points draws nothing', () => {
    const { steps } = drawOnBoth((ug) => redOnBlack(ug).draw(new UPolygon()));
    expect(steps).toEqual([]);
  });
});

describe('UPath', () => {
  it('of lines that is not filled is a polyline', () => {
    const path = new UPath(null, null);
    path.moveTo(0, 0);
    path.lineTo(10, 0);
    path.lineTo(10, 10);
    const { steps, differences } = drawOnBoth((ug) =>
      ug.apply(new Fore('#000000')).apply(new UTranslate(20, 5)).draw(path),
    );
    expect(steps).toEqual([{ op: 'polyline', points: [20, 5, 30, 5, 30, 15], pen: BLACK_PEN }]);
    expect(differences).toEqual([]);
  });

  it('of lines that comes back to its start and is filled is a polygon', () => {
    const path = new UPath(null, null);
    path.moveTo(0, 0);
    path.lineTo(10, 0);
    path.lineTo(10, 10);
    path.lineTo(0, 0);
    const { steps, differences } = drawOnBoth((ug) => redOnBlack(ug).draw(path));
    expect(steps).toEqual([{ op: 'polygon', points: [20, 5, 30, 5, 30, 15], pen: BLACK_PEN, fill: RED }]);
    expect(differences).toEqual([]);
  });

  it('of lines that is filled and left open stays open: SVG strokes only what was drawn', () => {
    const path = new UPath(null, null);
    path.moveTo(0, 0);
    path.lineTo(10, 0);
    path.lineTo(10, 10);
    path.closePath(); // adds no segment (`UPath.java#closePath` is empty)
    path.add([], USegmentType.SEG_CLOSE); // and the SVG backend writes nothing for one
    const { steps, differences, svg } = drawOnBoth((ug) => redOnBlack(ug).draw(path));
    expect(svg).toContain('d="M20,5 L30,5 L30,15"');
    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({ op: 'bezier', fill: RED, pen: BLACK_PEN });
    // Two lines as curves: the start and two times three points.
    expect(steps[0]).toHaveProperty('points', [
      20,
      5,
      20 + 10 / 3,
      5,
      20 + 20 / 3,
      5,
      30,
      5,
      30,
      5 + 10 / 3,
      30,
      5 + 20 / 3,
      30,
      15,
    ]);
    expect(differences).toEqual([]);
  });

  it('turns a quadratic curve, a cubic curve and an arc into cubic curves', () => {
    const path = new UPath(null, null);
    path.moveTo(0, 0);
    path.add([5, 10, 10, 0], USegmentType.SEG_QUADTO);
    path.cubicTo(12, 0, 14, 4, 16, 4);
    path.arcTo(6, 4, 0, 0, 1, 28, 4);
    path.arcTo(10, 10, 0, 1, 0, 28, 24);
    const { steps, differences } = drawOnBoth((ug) => redOnBlack(ug).draw(path));
    expect(steps).toHaveLength(1);
    const step = steps[0]!;
    expect(step.op).toBe('bezier');
    if (step.op !== 'bezier') return;
    // The quadratic curve raised: control points two thirds of the way to (25, 15) from each end.
    expect(step.points.slice(0, 8)).toEqual([20, 5, 20 + 10 / 3, 5 + 20 / 3, 30 - 10 / 3, 5 + 20 / 3, 30, 5]);
    // The cubic curve as it is, moved.
    expect(step.points.slice(8, 14)).toEqual([32, 5, 34, 9, 36, 9]);
    // Half an ellipse is two curves, and the long way round a circle is more: every curve is three points.
    expect((step.points.length - 2) % 6).toBe(0);
    expect(step.points.slice(-2)).toEqual([48, 29]);
    expect(differences).toEqual([]);
  });

  it('fills several outlines as one shape and strokes each one', () => {
    const path = new UPath(null, null);
    path.moveTo(0, 0);
    path.lineTo(10, 0);
    path.lineTo(10, 10);
    path.lineTo(0, 10);
    path.lineTo(0, 0);
    path.moveTo(2, 2);
    path.lineTo(2, 8);
    path.lineTo(8, 8);
    path.lineTo(8, 2);
    path.lineTo(2, 2);
    const { steps, differences } = drawOnBoth((ug) => redOnBlack(ug).draw(path));
    expect(
      steps.map((step) => [step.op, 'fill' in step ? step.fill : undefined, 'pen' in step ? step.pen : undefined]),
    ).toEqual([
      ['bezier', RED, NO_PEN],
      ['polyline', undefined, BLACK_PEN],
      ['polyline', undefined, BLACK_PEN],
    ]);
    expect(differences).toEqual([]);
  });

  it('whose line has the colour of its fill is filled and not stroked', () => {
    const path = new UPath(null, null);
    path.moveTo(0, 0);
    path.lineTo(10, 0);
    path.lineTo(5, 8);
    const { steps, differences } = drawOnBoth((ug) =>
      ug.apply(new Fore('#FF0000')).apply(new Back('#FF0000')).draw(path),
    );
    expect(steps).toEqual([{ op: 'polygon', points: [0, 0, 10, 0, 5, 8], pen: NO_PEN, fill: RED }]);
    expect(differences).toEqual([]);
  });

  it('that only moves draws nothing', () => {
    const path = new UPath(null, null);
    path.moveTo(3, 3);
    const { steps, differences } = drawOnBoth((ug) => redOnBlack(ug).draw(path));
    expect(steps).toEqual([]);
    expect(differences).toEqual([]);
  });
});

describe('DotPath', () => {
  const ROUTE = DotPath.fromBeziers([
    { x1: 0, y1: 0, ctrlx1: 2, ctrly1: 0, ctrlx2: 4, ctrly2: 4, x2: 6, y2: 4 },
    { x1: 6, y1: 4, ctrlx1: 8, ctrly1: 4, ctrlx2: 9, ctrly2: 9, x2: 12, y2: 9 },
  ]);

  it('is one curve through its Bezier pieces, never filled', () => {
    const { steps, differences } = drawOnBoth((ug) => redOnBlack(ug).draw(ROUTE));
    expect(steps).toEqual([
      { op: 'bezier', points: [20, 5, 22, 5, 24, 9, 26, 9, 28, 9, 29, 14, 32, 14], pen: BLACK_PEN },
    ]);
    expect(differences).toEqual([]);
  });

  it('with a transparent colour draws nothing', () => {
    const { steps, differences } = drawOnBoth((ug) => ug.apply(new Fore('transparent')).draw(ROUTE));
    expect(steps).toEqual([]);
    expect(differences).toEqual([]);
  });
});

describe('UText', () => {
  /** Five characters of size 14 at half the size each. */
  const HELLO_WIDTH = 35;

  it('is a text step on its baseline, with the width that was measured', () => {
    const { steps, differences } = drawOnBoth((ug) =>
      ug.apply(new UTranslate(20, 30)).draw(UText.build('Hello', fontOf())),
    );
    expect(steps).toEqual([
      {
        op: 'text',
        x: 20,
        y: 30,
        align: 'left',
        width: HELLO_WIDTH,
        text: 'Hello',
        color: BLACK,
        font: { family: 'sans-serif', size: 14, flags: 0 },
      },
    ]);
    expect(differences).toEqual([]);
  });

  it.each([
    ['bold', ['BOLD'], XDOT_FONT_FLAG.BOLD],
    ['italic', ['ITALIC'], XDOT_FONT_FLAG.ITALIC],
    ['underlined', ['UNDERLINE'], XDOT_FONT_FLAG.UNDERLINE],
    ['struck', ['STRIKE'], XDOT_FONT_FLAG.STRIKE_THROUGH],
    ['bold, italic, underlined and struck', ['BOLD', 'ITALIC', 'UNDERLINE', 'STRIKE'], 1 + 2 + 4 + 32],
  ] as const)('%s text sets the font flags', (_name, styles, flags) => {
    const { steps, differences, losses } = drawOnBoth((ug) => ug.draw(UText.build('Hello', fontOf(styles))));
    expect(steps[0]).toMatchObject({ op: 'text', font: { flags } });
    expect(losses).toEqual([]);
    expect(differences).toEqual([]);
  });

  it('names the family as the SVG does, and uses the colour of the font', () => {
    const font = fontOf([], { family: 'Monospaced', color: '#FF0000' });
    const { steps, differences } = drawOnBoth((ug) => ug.draw(UText.build('a b', font)));
    // Spaces of a monospaced run are no-break spaces (`SvgGraphics.java:739-750`).
    expect(steps[0]).toMatchObject({ text: `a${NBSP}b`, color: RED, font: { family: 'monospace' } });
    expect(differences).toEqual([]);
  });

  it('moves the start by the width of the spaces in front, and draws the text without them', () => {
    const { steps, differences } = drawOnBoth((ug) =>
      ug.apply(new UTranslate(20, 30)).draw(UText.build('  Hi ', fontOf())),
    );
    // Two spaces of width 7 each.
    expect(steps[0]).toMatchObject({ x: 34, y: 30, text: 'Hi', width: 14 });
    expect(differences).toEqual([]);
  });

  it('draws a coloured underline or strike as a line of its own after the text', () => {
    const font = fontOf(['UNDERLINE', 'STRIKE'], { extendedColor: '#FF0000' });
    const { steps, differences } = drawOnBoth((ug) =>
      ug.apply(new UTranslate(20, 30)).draw(UText.build('Hello', font)),
    );
    const pen = { color: RED, width: 0.5, style: 'solid' };
    expect(steps.slice(1)).toEqual([
      // Under the baseline by a fourteenth of the size, and a quarter of the size above it.
      { op: 'polyline', points: [20, 31, 20 + HELLO_WIDTH, 31], pen },
      { op: 'polyline', points: [20, 26.5, 20 + HELLO_WIDTH, 26.5], pen },
    ]);
    expect(steps[0]).toMatchObject({ font: { flags: 0 } });
    expect(differences).toEqual([]);
  });

  it('draws a gradient behind the text as a rectangle under it', () => {
    const font = fontOf(['BACKCOLOR'], { extendedColor: '#FF0000/#0000FF' });
    const { steps, differences } = drawOnBoth((ug) =>
      ug.apply(new UTranslate(20, 30)).draw(UText.build('Hello', font)),
    );
    expect(steps).toHaveLength(2);
    // The height of the line, 14, up from the baseline and 2 down (`DriverTextSvg.java:167-168`).
    expect(steps[0]).toMatchObject({ op: 'polygon', points: [20, 18, 55, 18, 55, 32, 20, 32], pen: NO_PEN });
    expect(steps[1]).toMatchObject({ op: 'text', text: 'Hello', color: BLACK });
    expect(differences).toEqual([]);
  });

  it('records what an xdot text cannot say', () => {
    const { losses, steps } = drawOnBoth((ug) => {
      ug.draw(UText.build('wavy', fontOf(['WAVE'])));
      ug.draw(UText.build('marked', fontOf(['BACKCOLOR'], { extendedColor: '#FFFF00' })));
      ug.draw(UText.build('light', fontOf([], { fontFace: { cssWeight: 300, italic: false } })));
      ug.draw(UText.build('turned', fontOf()).withOrientation(90));
      ug.draw(UText.build('turned back', fontOf()).withOrientation(270));
      ug.draw(UText.build('tagged', fontOf([], { svgAttributes: SvgAttributes.build('data-a="1" data-b="2"') })));
    });
    expect(losses).toEqual([
      { kind: 'wavy-underline', detail: 'wavy underline', count: 1 },
      { kind: 'text-background', detail: '#FFFF00', count: 1 },
      { kind: 'font-weight', detail: '300', count: 1 },
      { kind: 'text-rotation', detail: '90', count: 1 },
      { kind: 'text-rotation', detail: '270', count: 1 },
      { kind: 'text-attributes', detail: 'data-a data-b', count: 1 },
    ]);
    expect(steps.map((step) => (step.op === 'text' ? [step.text, step.font.flags] : undefined))).toEqual([
      ['wavy', XDOT_FONT_FLAG.UNDERLINE],
      ['marked', 0],
      ['light', 0],
      ['turned', 0],
      ['turned back', 0],
      ['tagged', 0],
    ]);
  });

  it('draws nothing for a transparent font colour, and nothing for an empty text', () => {
    const { steps } = drawOnBoth((ug) => {
      ug.draw(UText.build('hidden', fontOf([], { color: null })));
      ug.draw(UText.build('', fontOf()));
    });
    expect(steps).toEqual([]);
  });
});

describe('UCenteredCharacter', () => {
  it('is the outline of the letter, filled and not stroked', () => {
    const draw = (ug: UGraphic): void =>
      ug
        .apply(new Fore('#000000'))
        .apply(new UTranslate(28, 28))
        .draw(new UCenteredCharacter('A', spotFont(17)));
    const { steps, differences } = drawOnBoth(draw);
    // The letter A has an outside and the triangle inside it: two outlines, filled as one.
    expect(steps).toHaveLength(1);
    expect(steps[0]).toMatchObject({ op: 'bezier', fill: BLACK, pen: NO_PEN });
    expect(differences).toEqual([]);
  });

  it('draws nothing for a letter whose outline was not captured', () => {
    const draw = (ug: UGraphic): void => ug.apply(new Fore('#000000')).draw(new UCenteredCharacter('A', spotFont(99)));
    expect(drawOnBoth(draw).steps).toEqual([]);
  });
});

describe('images (ADR-004, decision 4)', () => {
  const PNG = 'data:image/png;base64,AAAA';
  const OTHER = 'data:image/png;base64,BBBB';
  const at = (ug: UGraphic, x: number, y: number): UGraphic => ug.apply(new UTranslate(x, y));

  it('draws an image as a step in its box that names its data', () => {
    const ug = newXdotGraphic();
    at(ug, 5, 7).draw(UImage.build(10.4, 20.6, PNG));
    expect(stepsOf(ug)).toEqual([{ op: 'image', x: 5, y: 7, width: 10.4, height: 20.6, name: '_image_0_' }]);
    expect([...ug.getImages()]).toEqual([['_image_0_', PNG]]);
  });

  it('gives the drawn size as the SVG does: rounded when a raster backs the image', () => {
    const ug = newXdotGraphic();
    ug.draw(UImage.build(6.5, 3.9, PNG, { rasterWidth: 2, rasterHeight: 1 }));
    expect(stepsOf(ug)).toEqual([{ op: 'image', x: 0, y: 0, width: 7, height: 4, name: '_image_0_' }]);
  });

  it('keeps one image once, and numbers the others in the order of first use', () => {
    const ug = newXdotGraphic();
    at(ug, 1, 0).draw(UImage.build(10, 10, PNG));
    at(ug, 2, 0).draw(UImage.build(10, 10, OTHER));
    at(ug, 3, 0).draw(UImage.build(30, 30, PNG));
    expect(stepsOf(ug).map((step) => (step.op === 'image' ? [step.x, step.width, step.name] : []))).toEqual([
      [1, 10, '_image_0_'],
      [2, 10, '_image_1_'],
      [3, 30, '_image_0_'],
    ]);
    expect([...ug.getImages()]).toEqual([
      ['_image_0_', PNG],
      ['_image_1_', OTHER],
    ]);
  });

  it('draws an SVG image as the document the SVG backend embeds, in the size of the shape', () => {
    const image = new UImageSvg(SVG_DOCUMENT, 1);
    const ug = newXdotGraphic();
    at(ug, 3, 4).draw(image);
    expect(stepsOf(ug)).toEqual([
      { op: 'image', x: 3, y: 4, width: image.getWidth(), height: image.getHeight(), name: '_image_0_' },
    ]);
    const data = ug.getImages().get('_image_0_')!;
    expect(data).toBe(svgImageHref(image, { scale: 1, decimal: DEFAULT_SVG_DECIMALS }));
    const document = Buffer.from(data.replace('data:image/svg+xml;base64,', ''), 'base64').toString('utf8');
    expect(document.startsWith('<svg height="10" width="10" xmlns="http://www.w3.org/2000/svg" >')).toBe(true);
    expect(document).toContain('<rect width="10" height="10" fill="blue"/>');
  });

  it('leaves out an image that is not given as data, and counts it: a file holds no URL and no path', () => {
    const ug = newXdotGraphic();
    ug.draw(UImage.build(10, 10, 'https://example.org/x.png'));
    ug.draw(UImage.build(10, 10, '/tmp/x.png'));
    expect(stepsOf(ug)).toEqual([]);
    expect(ug.getImages().size).toBe(0);
    expect(ug.getLosses()).toEqual([{ kind: 'image-source', detail: 'not a data: URI', count: 2 }]);
  });
});

describe('shapes that draw nothing, and shapes with no driver', () => {
  it('UComment and UEmpty draw nothing', () => {
    const ug = newXdotGraphic();
    ug.draw(new UComment('a note in the SVG file'));
    ug.draw(new UEmpty(10, 10));
    expect(ug.getLayers()).toEqual([]);
  });

  it('a shape nobody knows fails, and nothing is drawn in its place', () => {
    class UStar implements UShape {}
    const ug = newXdotGraphic();
    expect(() => ug.draw(new UStar())).toThrow('No driver registered for shape UStar');
    expect(ug.getLayers()).toEqual([]);
  });
});

describe('layers', () => {
  const group = (uid: string): UGroup => UGroup.singletonMap(UGroupType.DATA_UID, uid);

  it('puts a shape in the layer of the group that is open, and the rest on the page', () => {
    const ug = newXdotGraphic();
    const pen = ug.apply(new Fore('#000000'));
    pen.draw(new ULine(1, 0));
    ug.startGroup(group('ent1'));
    pen.draw(new ULine(2, 0));
    pen.draw(new ULine(3, 0));
    ug.closeGroup();
    pen.draw(new ULine(4, 0));
    ug.startGroup(group('ent2'));
    ug.closeGroup();
    const layers = ug.getLayers().map((layer) => [layer.group?.get(UGroupType.DATA_UID), layer.steps.length]);
    expect(layers).toEqual([
      [undefined, 1],
      ['ent1', 2],
      [undefined, 1],
      // A group with nothing in it still has a layer: the element exists.
      ['ent2', 0],
    ]);
  });

  it('keeps no layer for a group whose shapes were drawn hidden, and nothing of a hidden shape on the page', () => {
    const ug = newXdotGraphic();
    const hidden = ug.apply(new Fore('#000000')).apply(UHidden.HIDDEN);
    hidden.draw(new ULine(1, 0));
    ug.startGroup(group('gone'));
    hidden.draw(new ULine(2, 0));
    ug.closeGroup();
    ug.startGroup(group('kept'));
    hidden.apply(UHidden.NORMAL_SHOWN).draw(new ULine(3, 0));
    ug.closeGroup();
    const layers = ug.getLayers().map((layer) => [layer.group?.get(UGroupType.DATA_UID), layer.steps.length]);
    expect(layers).toEqual([['kept', 1]]);
  });

  it('gives the shapes of a group that names nothing to the group around it', () => {
    const ug = newXdotGraphic();
    const pen = ug.apply(new Fore('#000000'));
    ug.startGroup(group('outer'));
    ug.startGroup(UGroup.singletonMap(UGroupType.CLASS, 'part'));
    pen.draw(new ULine(1, 0));
    ug.closeGroup();
    pen.draw(new ULine(2, 0));
    ug.closeGroup();
    expect(ug.getLayers()).toHaveLength(1);
    expect(ug.getLayers()[0]!.group?.get(UGroupType.DATA_UID)).toBe('outer');
    expect(stepsOf(ug)).toHaveLength(2);
  });

  it('refuses a closeGroup that closes nothing', () => {
    expect(() => newXdotGraphic().closeGroup()).toThrow('xdot: closeGroup without a group that is open');
  });
});

describe('what the backend answers', () => {
  it('measures text as the SVG backend built from the same bounder', () => {
    const font = { family: 'sans-serif', size: 14 };
    const dim = newXdotGraphic().getStringBounder().calculateDimension(font, 'Hello');
    expect(dim.getWidth()).toBe(STUB_BOUNDER.calculateDimension(font, 'Hello').width);
    expect(dim.getHeight()).toBe(14);
  });

  it('keeps the state of a copy apart from the state of the backend it was made from', () => {
    const ug = newXdotGraphic();
    const moved = ug.apply(new UTranslate(5, 5)).apply(new Fore('#000000'));
    moved.draw(new ULine(1, 0));
    ug.apply(new Fore(WHITE)).draw(new ULine(1, 0));
    expect(stepsOf(ug)).toEqual([
      { op: 'polyline', points: [5, 5, 6, 5], pen: BLACK_PEN },
      { op: 'polyline', points: [0, 0, 1, 0], pen: { color: WHITE, width: 1, style: 'solid' } },
    ]);
  });
});
