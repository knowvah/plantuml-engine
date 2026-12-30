/**
 * The marks of `element-mark.ts` (#429): the recorder keeps where each element is drawn and where a note's link
 * runs, a replay repeats them for a backend that listens, and the SVG backend never hears of them.
 */
import { describe, expect, it } from 'vitest';
import { Back } from '../../../../../../src/core/klimt/Back.js';
import { Fore } from '../../../../../../src/core/klimt/Fore.js';
import type { UGraphic } from '../../../../../../src/core/klimt/UGraphic.js';
import { UTranslate } from '../../../../../../src/core/klimt/UTranslate.js';
import { UGraphicStencil } from '../../../../../../src/core/klimt/drawing/UGraphicStencil.js';
import {
  closeElement,
  curvePointsOf,
  markConnector,
  startElement,
} from '../../../../../../src/core/klimt/drawing/element-mark.js';
import { UGraphicHandwritten } from '../../../../../../src/core/klimt/drawing/hand/UGraphicHandwritten.js';
import { closeLink, markLinkPart, startLink } from '../../../../../../src/core/klimt/drawing/link-part.js';
import { basicSvgOption } from '../../../../../../src/core/klimt/drawing/svg/svg-graphics.js';
import { UGraphicSvg } from '../../../../../../src/core/klimt/drawing/svg/u-graphic-svg.js';
import { replay, type DisplayList } from '../../../../../../src/core/klimt/drawing/xdot/display-list.js';
import { UGraphicRecorder } from '../../../../../../src/core/klimt/drawing/xdot/u-graphic-recorder.js';
import { XDimension2D } from '../../../../../../src/core/klimt/geom/XDimension2D.js';
import { DotPath } from '../../../../../../src/core/klimt/shape/DotPath.js';
import { UGroup, UGroupType } from '../../../../../../src/core/klimt/shape/UGroup.js';
import { URectangle } from '../../../../../../src/core/klimt/shape/URectangle.js';
import { newXdotGraphic, STUB_BOUNDER, STUB_MEASURER } from '../../../../../helpers/xdot-drawing.js';

const BOX = { uid: 'ent7', width: 40, height: 20 };
const CONNECTOR = { uid: 'lnk9', tail: 'ent1', head: 'ent7', points: [0, 0, 1, 2, 3, 4, 5, 6] };

function newRecorder(): UGraphicRecorder {
  return UGraphicRecorder.build(basicSvgOption(), STUB_BOUNDER, STUB_MEASURER);
}

function newSvg(): UGraphicSvg {
  return UGraphicSvg.build(0, basicSvgOption(), '$version$', STUB_BOUNDER, STUB_MEASURER);
}

type Grouped = UGraphic & { startGroup(g: UGroup): void; closeGroup(): void };

const square = (ug: UGraphic): void =>
  ug.apply(new Fore('#000000')).apply(new Back('#FF0000')).draw(URectangle.build(4, 4));

/** A pseudo state as its pass draws it: no group, a scope around its shape, then a note's link. */
function drawing(root: UGraphic): void {
  const at = root.apply(new UTranslate(30, 50));
  startElement(at, BOX);
  square(at);
  closeElement(root);
  markConnector(root.apply(new UTranslate(100, 200)), CONNECTOR);
}

function recorded(draw: (ug: UGraphic) => void = drawing): DisplayList {
  const recorder = newRecorder();
  draw(recorder);
  return recorder.getDisplayList();
}

const marksOf = (list: DisplayList): DisplayList => list.filter((entry) => entry.op !== 'draw');

describe('UGraphicRecorder, the marks of an element', () => {
  it('keeps the box of an element where the graphic stood, and the path of a connector moved to the page', () => {
    expect(marksOf(recorded())).toEqual([
      { op: 'startElement', uid: 'ent7', x: 30, y: 50, width: 40, height: 20 },
      { op: 'closeElement' },
      { op: 'connector', mark: { ...CONNECTOR, points: [100, 200, 101, 202, 103, 204, 105, 206] } },
    ]);
  });

  it.each([
    ['a handwritten drawing', (ug: UGraphic): UGraphic => new UGraphicHandwritten(ug)],
    ['a stencil', (ug: UGraphic): UGraphic => UGraphicStencil.create(ug, new XDimension2D(10, 10))],
  ])('hears them through %s, at the place that decorator draws', (_name, decorate) => {
    // The stencil keeps its translation to itself and applies it as it draws
    // (`AbstractUGraphicHorizontalLine#markTarget`).
    expect(marksOf(recorded((ug) => drawing(decorate(ug))))).toEqual(marksOf(recorded()));
  });
});

describe('replay, the marks of an element', () => {
  it('leaves the SVG as a direct drawing gives it: that backend has no such call', () => {
    const direct = newSvg();
    drawing(direct);
    const replayed = newSvg();
    replay(recorded(), replayed);
    expect(replayed.getSvgString()).toBe(direct.getSvgString());
    expect(direct.getSvgString()).toContain('<rect ');
  });

  it('names the element of the shapes for the xdot backend, with no group around them', () => {
    const xdot = newXdotGraphic();
    replay(recorded(), xdot);
    expect(xdot.getLayers().map(({ element, group, steps }) => [element, group, steps.length])).toEqual([
      ['ent7', undefined, 1],
    ]);
  });

  it('repeats them to a recorder as they were', () => {
    const again = newRecorder();
    replay(recorded(), again);
    expect(again.getDisplayList()).toEqual(recorded());
  });

  it('puts a recording that is one part of a larger drawing where it is given, marks and shapes alike', () => {
    const again = newRecorder();
    replay(recorded(), again, new UTranslate(1000, 2000));
    expect(marksOf(again.getDisplayList())).toEqual([
      { op: 'startElement', uid: 'ent7', x: 1030, y: 2050, width: 40, height: 20 },
      { op: 'closeElement' },
      { op: 'connector', mark: { ...CONNECTOR, points: [1100, 2200, 1101, 2202, 1103, 2204, 1105, 2206] } },
    ]);
    const shapes = again.getDisplayList().flatMap((entry) => (entry.op === 'draw' ? [[entry.dx, entry.dy]] : []));
    expect(shapes).toEqual([[1030, 2050]]);
  });

  it('keeps a group inside an element its own', () => {
    const xdot = newXdotGraphic();
    const list = recorded((root) => {
      const ug = root as Grouped;
      startElement(ug, BOX);
      square(ug);
      ug.startGroup(UGroup.singletonMap(UGroupType.DATA_UID, 'ent8'));
      square(ug);
      ug.closeGroup();
      closeElement(ug);
    });
    replay(list, xdot);
    expect(xdot.getLayers().map(({ element, group }) => [element, group?.get(UGroupType.DATA_UID)])).toEqual([
      ['ent7', undefined],
      [undefined, 'ent8'],
    ]);
  });
});

/** A link as an engine whose SVG has no groups draws it (#446): a scope, its line, then its head. */
function linkDrawing(root: UGraphic): void {
  startLink(root, 'lnk3');
  square(root.apply(new UTranslate(5, 5)));
  markLinkPart(root, 'head');
  square(root.apply(new UTranslate(9, 9)));
  closeLink(root);
}

describe('the scope of a link that is drawn in no group', () => {
  it('is kept by the recorder, with the parts named inside it', () => {
    expect(marksOf(recorded(linkDrawing))).toEqual([
      { op: 'startLink', uid: 'lnk3' },
      { op: 'linkPart', part: 'head' },
      { op: 'closeLink' },
    ]);
  });

  it('is heard through a decorator', () => {
    const decorated = recorded((ug) => linkDrawing(new UGraphicHandwritten(ug)));
    expect(marksOf(decorated)).toEqual(marksOf(recorded(linkDrawing)));
  });

  it('leaves the SVG as it is without the scope: that backend has no such call', () => {
    const marked = newSvg();
    linkDrawing(marked);
    const bare = newSvg();
    square(bare.apply(new UTranslate(5, 5)));
    square(bare.apply(new UTranslate(9, 9)));
    expect(marked.getSvgString()).toBe(bare.getSvgString());
  });

  it.each([
    ['drawn', (xdot: UGraphic) => linkDrawing(xdot)],
    ['replayed', (xdot: UGraphic) => replay(recorded(linkDrawing), xdot)],
  ])('names the link of the shapes for the xdot backend, and where its head starts, when %s', (_name, draw) => {
    const xdot = newXdotGraphic();
    draw(xdot);
    expect(xdot.getLayers().map(({ element, group, steps, parts }) => [element, group, steps.length, parts])).toEqual([
      ['lnk3', undefined, 2, [{ part: 'head', from: 1 }]],
    ]);
  });
});

describe('curvePointsOf', () => {
  const bezier = (x1: number, x2: number) => ({
    x1,
    y1: 0,
    ctrlx1: x1 + 1,
    ctrly1: 1,
    ctrlx2: x2 - 1,
    ctrly2: 1,
    x2,
    y2: 0,
  });

  it('is the start of the first segment and three points for each segment, x and y in turn', () => {
    const path = DotPath.fromBeziers([bezier(0, 10), bezier(10, 20)]);
    expect(curvePointsOf(path)).toEqual([0, 0, 1, 1, 9, 1, 10, 0, 11, 1, 19, 1, 20, 0]);
  });

  it('is empty for a path without a segment', () => {
    expect(curvePointsOf(DotPath.fromBeziers([]))).toEqual([]);
  });
});
