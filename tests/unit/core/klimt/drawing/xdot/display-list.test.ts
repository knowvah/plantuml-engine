import { describe, expect, it } from 'vitest';
import { Back } from '../../../../../../src/core/klimt/Back.js';
import { Fore } from '../../../../../../src/core/klimt/Fore.js';
import type { UGraphic } from '../../../../../../src/core/klimt/UGraphic.js';
import { UStroke } from '../../../../../../src/core/klimt/UStroke.js';
import { UTranslate } from '../../../../../../src/core/klimt/UTranslate.js';
import { ColorMapper } from '../../../../../../src/core/klimt/color/ColorMapper.js';
import { UGraphicHandwritten } from '../../../../../../src/core/klimt/drawing/hand/UGraphicHandwritten.js';
import { markLinkPart } from '../../../../../../src/core/klimt/drawing/link-part.js';
import { basicSvgOption } from '../../../../../../src/core/klimt/drawing/svg/svg-graphics.js';
import { UGraphicSvg } from '../../../../../../src/core/klimt/drawing/svg/u-graphic-svg.js';
import { replay, type DisplayList } from '../../../../../../src/core/klimt/drawing/xdot/display-list.js';
import { UGraphicRecorder } from '../../../../../../src/core/klimt/drawing/xdot/u-graphic-recorder.js';
import { UGroup, UGroupType } from '../../../../../../src/core/klimt/shape/UGroup.js';
import { UImage } from '../../../../../../src/core/klimt/shape/UImage.js';
import { ULine } from '../../../../../../src/core/klimt/shape/ULine.js';
import { URectangle } from '../../../../../../src/core/klimt/shape/URectangle.js';
import { UText } from '../../../../../../src/core/klimt/shape/UText.js';
import { fontOf, newXdotGraphic, stepsOf, STUB_BOUNDER, STUB_MEASURER } from '../../../../../helpers/xdot-drawing.js';
import { BLACK, RED } from '../../../../../helpers/xdot-graph.js';

const GROUP = UGroup.singletonMap(UGroupType.DATA_UID, 'ent1');
const LINK = { url: 'https://example.org/a', tooltip: 'A' };

function newRecorder(option = basicSvgOption()): UGraphicRecorder {
  return UGraphicRecorder.build(option, STUB_BOUNDER, STUB_MEASURER);
}

function newSvg(): UGraphicSvg {
  return UGraphicSvg.build(0, basicSvgOption(), '$version$', STUB_BOUNDER, STUB_MEASURER);
}

type Linked = UGraphic & {
  startGroup(g: UGroup): void;
  closeGroup(): void;
  startUrl?(u: typeof LINK): void;
  closeUrl?(): void;
};

/** A drawing with every kind of call: shapes in and out of a group, a link, text. */
function drawing(root: UGraphic): void {
  const ug = root as Linked;
  ug.apply(new Fore('#000000'))
    .apply(new UStroke(7, 7, 2))
    .draw(new ULine(30, 0));
  ug.startGroup(GROUP);
  ug.startUrl?.(LINK);
  const at = ug.apply(new UTranslate(20, 5));
  at.apply(new Fore('#000000')).apply(new Back('#FF0000')).draw(URectangle.build(15, 10).rounded(4));
  at.apply(new UTranslate(2, 9)).draw(UText.build('Hello', fontOf(['BOLD'])));
  ug.closeUrl?.();
  ug.closeGroup();
}

/** A link as `SvekEdge#drawU` draws one: a shape before its group, then its line, its head and its label. */
function linkDrawing(root: UGraphic): void {
  const ug = root as Linked;
  markLinkPart(ug, 'label');
  ug.apply(new Fore('#000000')).draw(new ULine(5, 0));
  ug.startGroup(GROUP);
  markLinkPart(ug, 'line');
  ug.apply(new Fore('#000000')).draw(new ULine(30, 0));
  markLinkPart(ug, 'head');
  ug.apply(new Fore('#000000')).apply(new Back('#000000')).draw(URectangle.build(4, 4));
  markLinkPart(ug, 'label');
  ug.apply(new UTranslate(2, 9)).draw(UText.build('uses', fontOf()));
  ug.closeGroup();
}

describe('UGraphicRecorder', () => {
  it('keeps every call in order, each shape with the state it was drawn in', () => {
    const recorder = newRecorder();
    drawing(recorder);
    const list = recorder.getDisplayList();
    expect(list.map((entry) => entry.op)).toEqual([
      'draw',
      'startGroup',
      'startUrl',
      'draw',
      'draw',
      'closeUrl',
      'closeGroup',
    ]);

    const [line, group, url, rect, text] = list;
    expect(line).toMatchObject({ op: 'draw', color: '#000000', backcolor: 'none', dx: 0, dy: 0 });
    expect(line).toHaveProperty('stroke', new UStroke(7, 7, 2));
    expect(line).toHaveProperty('shape', new ULine(30, 0));
    expect(group).toEqual({ op: 'startGroup', group: GROUP });
    expect(url).toEqual({ op: 'startUrl', url: LINK });
    expect(rect).toMatchObject({ op: 'draw', color: '#000000', backcolor: '#FF0000', dx: 20, dy: 5 });
    expect(rect).toHaveProperty('stroke', UStroke.simple());
    // The translations of nested backends add up to a place on the page.
    expect(text).toMatchObject({ op: 'draw', dx: 22, dy: 14 });
  });

  it('keeps a shape that no backend can draw: what can be drawn is for the backend that replays', () => {
    const recorder = newRecorder();
    const image = UImage.build(10, 10, 'data:image/png;base64,AAAA');
    recorder.draw(image);
    expect(recorder.getDisplayList()).toHaveLength(1);
    expect(recorder.getDisplayList()[0]).toHaveProperty('shape', image);
    expect(() => replay(recorder.getDisplayList(), newXdotGraphic())).toThrow('No driver registered for shape UImage');
  });

  it('answers what a drawing asks as the SVG backend built from the same options', () => {
    const option = basicSvgOption({ backcolor: '#112233', colorMapper: ColorMapper.MONOCHROME });
    const recorder = newRecorder(option);
    const svg = UGraphicSvg.build(0, option, '$version$', STUB_BOUNDER, STUB_MEASURER);
    expect(recorder.getColorMapper()).toBe(svg.getColorMapper());
    expect(recorder.getDefaultBackground()).toBe('#112233');
    expect(recorder.getDefaultBackground()).toBe(svg.getDefaultBackground());
    const font = { family: 'sans-serif', size: 14 };
    const [ours, theirs] = [recorder.getStringBounder(), svg.getStringBounder()];
    expect(ours.calculateDimension(font, 'Hello')).toEqual(theirs.calculateDimension(font, 'Hello'));
    expect(ours.calculateDimension(font, 'Hello').getWidth()).toBe(35);
    expect(ours.getDescent?.(font, 'Hello')).toBe(3.5);
    // A colour relative to the background resolves on the recorder as it would on the SVG backend.
    recorder.apply(new Fore('automatic')).draw(new ULine(1, 0));
    const onSvg = svg.apply(new Fore('automatic'));
    expect(recorder.getDisplayList()[0]).toHaveProperty('color', onSvg.getParam().getColor());
  });
});

describe('replay', () => {
  function recorded(): DisplayList {
    const recorder = newRecorder();
    drawing(recorder);
    return recorder.getDisplayList();
  }

  it('gives on the SVG backend the document that a direct drawing gives', () => {
    const direct = newSvg();
    drawing(direct);
    const replayed = newSvg();
    replay(recorded(), replayed);
    expect(replayed.getSvgString()).toBe(direct.getSvgString());
    expect(direct.getSvgString()).toContain('<a target="_top" href="https://example.org/a"');
    expect(direct.getSvgString()).toContain('font-weight="700"');
  });

  it('draws at the place that was recorded, wherever the target stands', () => {
    const direct = newSvg();
    drawing(direct);
    const replayed = newSvg();
    replay(recorded(), replayed.apply(new UTranslate(100, 100)));
    expect(replayed.getSvgString()).toBe(direct.getSvgString());
  });

  it('gives on the xdot backend the steps that a direct drawing gives', () => {
    const direct = newXdotGraphic();
    drawing(direct);
    const replayed = newXdotGraphic();
    replay(recorded(), replayed);
    expect(replayed.getLayers()).toEqual(direct.getLayers());
    expect(replayed.getLosses()).toEqual(direct.getLosses());
    // The link calls are not made on a backend that has none; the group still owns the shapes.
    expect(replayed.getLayers().map((layer) => layer.group?.get(UGroupType.DATA_UID))).toEqual([undefined, 'ent1']);
    expect(stepsOf(replayed).map((step) => step.op)).toEqual(['polyline', 'bezier', 'text']);
    expect(stepsOf(replayed)[1]).toMatchObject({ fill: RED, pen: { color: BLACK } });
  });

  it('makes no link-part call on the SVG backend, which has none: its document does not change', () => {
    const direct = newSvg();
    linkDrawing(direct);
    const recorder = newRecorder();
    linkDrawing(recorder);
    const replayed = newSvg();
    replay(recorder.getDisplayList(), replayed);
    expect(recorder.getDisplayList().filter((entry) => entry.op === 'linkPart')).toEqual([
      { op: 'linkPart', part: 'label' },
      { op: 'linkPart', part: 'line' },
      { op: 'linkPart', part: 'head' },
      { op: 'linkPart', part: 'label' },
    ]);
    expect(replayed.getSvgString()).toBe(direct.getSvgString());
  });

  it('tells the xdot backend where each part of a link starts, through a decorator too', () => {
    const recorder = newRecorder();
    linkDrawing(new UGraphicHandwritten(recorder));
    const replayed = newXdotGraphic();
    replay(recorder.getDisplayList(), replayed);
    const [before, link] = replayed.getLayers();
    // A part named outside a group belongs to no link.
    expect(before).toMatchObject({ group: undefined, parts: [] });
    expect(link!.parts).toEqual([
      { part: 'line', from: 0 },
      { part: 'head', from: 1 },
      { part: 'label', from: 2 },
    ]);
    expect(link!.steps.map((step) => step.op)).toEqual(['polyline', 'polygon', 'text']);
  });

  it('makes no group call on a backend that has no groups', () => {
    const calls: string[] = [];
    const bare: UGraphic = {
      apply: () => bare,
      draw: () => calls.push('draw'),
      getParam: () => newRecorder().getParam(),
      getTranslate: () => UTranslate.none(),
      getStringBounder: () => newRecorder().getStringBounder(),
    };
    replay(recorded(), bare);
    expect(calls).toEqual(['draw', 'draw', 'draw']);
  });
});
