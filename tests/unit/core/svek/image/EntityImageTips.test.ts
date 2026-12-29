/**
 * `EntityImageTips`: the tips of one side of a class, each an `Opale` whose notch points at its member's row.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageTips.java:68-205
 */
import { describe, expect, it } from 'vitest';

import type { Entity } from '../../../../../src/core/abel/Entity.js';
import { LeafType } from '../../../../../src/core/abel/LeafType.js';
import { XRectangle2D } from '../../../../../src/core/klimt/geom/XRectangle2D.js';
import {
  EntityImageTips,
  type TipsBibliotekon,
  type TipsNode,
} from '../../../../../src/core/svek/image/EntityImageTips.js';
import { parseClassLines } from '../../../../helpers/class-parse.js';
import { drawnAt, testStringBounder } from '../../../../helpers/legacy-leaf-images.js';

const SB = testStringBounder();
/** The member `x`'s row in its class image. */
const ROW = new XRectangle2D(4, 30, 40, 16);
const HOST_AT = { x: 100, y: 20 };

interface Scene {
  /** Where the tips leaf is; the host is at {@link HOST_AT}. */
  readonly tipsAt?: { x: number; y: number };
  readonly other?: false;
  readonly otherNode?: false;
  readonly match?: false;
  readonly row?: false | 'unanswered';
}

function tipsOf(lines: readonly string[], scene: Scene = {}): EntityImageTips {
  const diagram = parseClassLines('class A {', 'x: int', 'y: int', '}', ...lines).diagram;
  const tips = [...diagram.leafs()].find((e) => e.getLeafType() === LeafType.TIPS)!;
  const host = [...diagram.leafs()].find((e) => e.getName() === 'A')!;
  const image = scene.row === 'unanswered' ? {} : { getInnerPosition: () => (scene.row === false ? undefined : ROW) };
  const node = (at: { x: number; y: number }): TipsNode => ({
    getPosition: () => at,
    getBestMatch: (member) => (scene.match === false ? undefined : member),
    getImage: () => image,
  });
  const nodes = new Map<Entity, TipsNode>([[tips, node(scene.tipsAt ?? { x: 200, y: 10 })]]);
  if (scene.otherNode !== false) nodes.set(host, node(HOST_AT));
  const bibliotekon: TipsBibliotekon = {
    getOnlyOther: () => (scene.other === false ? undefined : host),
    getNode: (entity) => nodes.get(entity),
  };
  return new EntityImageTips(tips, diagram.getSkinParam(), bibliotekon);
}

const tip = (side: string, member: string, ...rest: string[]): string[] => [
  `note ${side} of A::${member}${rest.length === 0 ? '' : ` ${rest.join(' ')}`}`,
  'tip',
  'end note',
];

const draw = (image: EntityImageTips): string => drawnAt(0, 0, (ug) => image.drawU(ug));
const outlines = (svg: string): string[] => [...svg.matchAll(/<path d="([^"]*)"/g)].map((m) => m[1]!);
const sizeOf = (image: EntityImageTips): { width: number; height: number } => {
  const dim = image.calculateDimension(SB);
  return { width: dim.getWidth(), height: dim.getHeight() };
};

describe('EntityImageTips#calculateDimension', () => {
  it('stacks its tips, each with 10 under it (EntityImageTips.java:72, :119-130)', () => {
    const one = sizeOf(tipsOf(tip('right', 'x')));
    const two = sizeOf(tipsOf([...tip('right', 'x'), ...tip('right', 'y')]));
    expect(one.height).toBeGreaterThan(10);
    expect(two).toEqual({ width: one.width, height: 2 * one.height });
  });
});

describe('EntityImageTips#drawU', () => {
  it('points a right tip`s notch at the right end of its member`s row (EntityImageTips.java:166-178)', () => {
    // x: 100 - 200 + ROW's right edge 44; y: 20 - 10 + ROW's middle 38.
    expect(outlines(draw(tipsOf(tip('right', 'x'))))[0]).toContain('L-56,48 ');
  });

  it('points a left tip`s notch at the left end of the row', () => {
    // The tips leaf stands left of its host: x: 100 - 20 + ROW's left edge 4.
    const image = tipsOf(tip('left', 'x'), { tipsAt: { x: 20, y: 10 } });
    expect(outlines(draw(image))[0]).toContain('L84,48 ');
  });

  it('turns a left tip that stands right of its host to the row`s right end (EntityImageTips.java:167-168)', () => {
    expect(outlines(draw(tipsOf(tip('left', 'x'))))[0]).toContain('L-56,48 ');
  });

  it('draws the second tip under the first, its notch still on its member`s row (EntityImageTips.java:172-183)', () => {
    const image = tipsOf([...tip('right', 'x'), ...tip('right', 'y')]);
    const stacked = sizeOf(tipsOf(tip('right', 'x'))).height;
    const paths = outlines(draw(image)).filter((d) => d.includes('L-56,'));
    // The stub answers one row for both members: the second tip, drawn `stacked` lower, points back up at it.
    expect(paths.map((d) => d.split(' ').slice(0, 3))).toEqual([
      ['M0,0', 'L0,7.5', 'L-56,48'],
      [`M0,${String(stacked)}`, `L0,${String(stacked + 7.5)}`, 'L-56,48'],
    ]);
  });

  it('paints each tip its own colour (EntityImageTips.java:99-110)', () => {
    const svg = draw(tipsOf([...tip('right', 'x', '#FF0000'), ...tip('right', 'y')]));
    expect(svg).toContain('fill="#F00"');
    expect(svg).toContain('fill="#FEFFDD"');
  });

  it.each<[string, Scene]>([
    ['its entity has no single link to another', { other: false }],
    ['the other entity has no node', { otherNode: false }],
    ['the host has no member of that name', { match: false }],
    ['the host`s image answers no row for the member', { row: false }],
    ['the host`s image has no rows to ask', { row: 'unanswered' }],
  ])('draws nothing when %s (EntityImageTips.java:136-158)', (_name, scene) => {
    expect(outlines(draw(tipsOf(tip('right', 'x'), scene)))).toEqual([]);
  });
});
