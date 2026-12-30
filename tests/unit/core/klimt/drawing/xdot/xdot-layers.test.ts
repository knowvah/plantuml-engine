/**
 * Whose a shape is in the xdot device (#429): a group that names an element or a link owns its shapes at any
 * depth, and an element that draws in no group owns them through the scope its pass opened for it.
 */
import { describe, expect, it } from 'vitest';
import { XdotGraphics, type XdotLayer } from '../../../../../../src/core/klimt/drawing/xdot/xdot-graphics.js';
import { UGroupType } from '../../../../../../src/core/klimt/shape/UGroup.js';

const NO_RADIUS = { rx: 0, ry: 0 };

/** Draws a square whose corner tells it from the others. */
function square(xdot: XdotGraphics, x: number): void {
  xdot.rectangle({ x, y: 0, width: 1, height: 1, ...NO_RADIUS }, 0);
}

const named = (uid: string): Map<UGroupType, string> => new Map([[UGroupType.DATA_UID, uid]]);
const UNNAMED = new Map([[UGroupType.CLASS, 'title']]);

/** Each layer as the uid of its group, the element of its scope, and where its squares start. */
function owners(xdot: XdotGraphics): [string | undefined, string | undefined, number[]][] {
  const xs = (layer: XdotLayer): number[] =>
    layer.steps.map((step) => (step.op === 'polygon' ? step.points[0]! : Number.NaN));
  return xdot.getLayers().map((layer) => [layer.group?.get(UGroupType.DATA_UID), layer.element, xs(layer)]);
}

describe('XdotGraphics: whose a shape is', () => {
  it('gives a group that names an element inside another its own layer, and the outer one what is drawn around it', () => {
    const xdot = new XdotGraphics();
    xdot.startGroup(named('composite'));
    square(xdot, 1);
    xdot.startGroup(named('child'));
    square(xdot, 2);
    xdot.closeGroup();
    square(xdot, 3);
    xdot.closeGroup();
    square(xdot, 4);

    expect(owners(xdot)).toEqual([
      ['composite', undefined, [1]],
      ['child', undefined, [2]],
      ['composite', undefined, [3]],
      [undefined, undefined, [4]],
    ]);
  });

  it('keeps a group that names nothing in the layer of the group around it', () => {
    const xdot = new XdotGraphics();
    xdot.startGroup(named('entity'));
    square(xdot, 1);
    xdot.startGroup(UNNAMED);
    square(xdot, 2);
    xdot.closeGroup();
    square(xdot, 3);
    xdot.closeGroup();

    expect(owners(xdot)).toEqual([['entity', undefined, [1, 2, 3]]]);
  });

  it('gives the outermost group its shapes whatever it names: a page part is one layer', () => {
    const xdot = new XdotGraphics();
    xdot.startGroup(UNNAMED);
    square(xdot, 1);
    xdot.closeGroup();

    expect(xdot.getLayers()).toEqual([
      { group: UNNAMED, steps: [expect.objectContaining({ op: 'polygon' })], parts: [] },
    ]);
  });

  it('files what an element draws in no group under the scope its pass opened', () => {
    const xdot = new XdotGraphics();
    square(xdot, 1);
    xdot.startElement('fork');
    square(xdot, 2);
    xdot.closeElement();
    square(xdot, 3);

    expect(owners(xdot)).toEqual([
      [undefined, undefined, [1]],
      [undefined, 'fork', [2]],
      [undefined, undefined, [3]],
    ]);
  });

  it('files what a link draws in no group under its scope, each part where it starts', () => {
    const xdot = new XdotGraphics();
    xdot.startLink('lnk1');
    square(xdot, 1);
    xdot.linkPart('head');
    square(xdot, 2);
    xdot.closeLink();
    square(xdot, 3);

    expect(owners(xdot)).toEqual([
      [undefined, 'lnk1', [1, 2]],
      [undefined, undefined, [3]],
    ]);
    expect(xdot.getLayers()[0]!.parts).toEqual([{ part: 'head', from: 1 }]);
  });

  it('refuses a close that does not match what is open', () => {
    const link = new XdotGraphics();
    link.startLink('lnk1');
    expect(() => link.closeElement()).toThrow('xdot: closeElement without an element that is open');
    const element = new XdotGraphics();
    element.startElement('a');
    expect(() => element.closeLink()).toThrow('xdot: closeLink without a link that is open');
  });

  it('ignores a part that is named outside any link', () => {
    const xdot = new XdotGraphics();
    xdot.linkPart('head');
    square(xdot, 1);
    expect(xdot.getLayers()[0]!.parts).toEqual([]);
  });

  it('keeps the group that is open around a scope: the SVG shows the shape in that group', () => {
    const xdot = new XdotGraphics();
    xdot.startElement('composite');
    xdot.startGroup(named('composite'));
    square(xdot, 1);
    xdot.startElement('history');
    square(xdot, 2);
    xdot.closeElement();
    square(xdot, 3);
    xdot.closeGroup();
    xdot.closeElement();

    expect(owners(xdot)).toEqual([
      ['composite', undefined, [1]],
      ['composite', 'history', [2]],
      ['composite', undefined, [3]],
    ]);
  });

  it('lets the group of an element name it inside its own scope, and a link inside a composite stay a link', () => {
    const link = new Map([
      [UGroupType.DATA_UID, 'lnk1'],
      [UGroupType.DATA_ENTITY_1_UID, 'a'],
      [UGroupType.DATA_ENTITY_2_UID, 'b'],
    ]);
    const xdot = new XdotGraphics();
    xdot.startElement('composite');
    xdot.startGroup(named('composite'));
    xdot.startElement('a');
    xdot.startGroup(named('a'));
    square(xdot, 1);
    xdot.closeGroup();
    xdot.closeElement();
    xdot.startGroup(link);
    xdot.linkPart('head');
    square(xdot, 2);
    xdot.closeGroup();
    xdot.closeGroup();
    xdot.closeElement();

    const layers = xdot.getLayers();
    expect(owners(xdot)).toEqual([
      ['composite', undefined, []],
      ['a', undefined, [1]],
      ['lnk1', undefined, [2]],
    ]);
    expect(layers[2]!.group).toBe(link);
    expect(layers[2]!.parts).toEqual([{ part: 'head', from: 0 }]);
  });

  it('files a group that names nothing under the scope it is drawn in', () => {
    const xdot = new XdotGraphics();
    xdot.startElement('state');
    xdot.startGroup(UNNAMED);
    square(xdot, 1);
    xdot.closeGroup();
    xdot.closeElement();

    expect(owners(xdot)).toEqual([[undefined, 'state', [1]]]);
    expect(xdot.getLayers()[0]!.group).toBe(UNNAMED);
  });

  it('leaves no layer for a scope in which nothing is drawn', () => {
    const xdot = new XdotGraphics();
    xdot.startElement('empty');
    xdot.closeElement();

    expect(xdot.getLayers()).toEqual([]);
  });

  it('drops the layer of a hidden element inside a composite, and keeps the composite', () => {
    const xdot = new XdotGraphics();
    xdot.startGroup(named('composite'));
    square(xdot, 1);
    xdot.startGroup(named('hidden'));
    xdot.hiddenShape();
    xdot.closeGroup();
    xdot.closeGroup();

    expect(owners(xdot)).toEqual([['composite', undefined, [1]]]);
  });

  it('refuses a close that does not match what is open', () => {
    const scope = new XdotGraphics();
    scope.startElement('a');
    expect(() => scope.closeGroup()).toThrow('xdot: closeGroup without a group that is open');

    const group = new XdotGraphics();
    group.startGroup(named('a'));
    expect(() => group.closeElement()).toThrow('xdot: closeElement without an element that is open');
    expect(() => new XdotGraphics().closeElement()).toThrow('xdot: closeElement without an element that is open');
  });
});
