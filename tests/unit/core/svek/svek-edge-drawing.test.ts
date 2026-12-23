/** csd T6: link constraints, rounded corners, lollipop impacts and the reversed spline of `SvekEdge`, against the jar. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import { arrowFontConfiguration } from '../../../../src/core/skin/SkinParamFont.js';
import { orientedLine } from '../../../../src/core/svek/svek-edge-solve.js';
import { classCoreDotOf, classDiagramOf, linkGroups, withSortedAttributes } from '../../../helpers/class-core-dot.js';

const FIXTURES = join(import.meta.dirname, '../../../fixtures/class-svek');

function sourceOf(name: string): string[] {
  const lines = readFileSync(join(FIXTURES, `${name}.puml`), 'utf8')
    .trim()
    .split('\n');
  return lines.filter((l) => !/^@(start|end)uml/.test(l));
}

/** Every dashed line of `groups`, as `[x1, y1, x2, y2]`. */
function dashedLines(groups: readonly string[]): number[][] {
  return [...groups.join('').matchAll(/<line [^>]*>/g)]
    .filter(([tag]) => tag.includes('3,3'))
    .map(([tag]) => ['x1', 'y1', 'x2', 'y2'].map((k) => Number(new RegExp(` ${k}="([^"]*)"`).exec(tag)![1])));
}

/**
 * The impact each half circle of `svg` was drawn for, in degrees: the arc starts at `180 - impact - 90` and spans 180
 * (`EntityImageLollipopInterface.java:101-102, 146-148`), so its chord gives the start back.
 */
function jarImpacts(svg: string): number[] {
  return [...svg.matchAll(/<path d="M([\d.]+),([\d.]+) A5,5 0 0 0 ([\d.]+) ([\d.]+)"/g)]
    .map((m) => {
      const [x1, y1, x2, y2] = m.slice(1).map(Number) as [number, number, number, number];
      return 90 - (Math.atan2(y2 - y1, x1 - x2) * 180) / Math.PI;
    })
    .map((degrees) => (degrees + 360) % 360);
}

describe('SvekEdge drawing', () => {
  it.each([
    ['constraints', 4],
    ['corner-radius', 6],
    ['lollipop-half', 5],
  ])('draws the lines of %s as the jar does', (name, count) => {
    const jar = linkGroups(readFileSync(join(FIXTURES, `${name}.svg`), 'utf8')).map(withSortedAttributes);
    expect(jar).toHaveLength(count);
    expect(
      classCoreDotOf(...sourceOf(name))
        .drawLines()
        .map(withSortedAttributes),
    ).toEqual(jar);
  });

  it('draws a constraint once on the ink walk, and from both links on the drawing', () => {
    const source = ['class A', 'class B', 'class C', 'A --> B', 'A --> C', 'constraint on links : {xor}'];
    const walk = dashedLines(classCoreDotOf(...source).drawFirstPass());
    const drawn = dashedLines(classCoreDotOf(...source).drawLines());
    expect(walk).toHaveLength(1);
    expect(drawn).toHaveLength(2);
  });

  it('a corner radius that is no number, or not above 0, rounds nothing', () => {
    const drawn = (pragma: string): string[] =>
      classCoreDotOf(...sourceOf('corner-radius').map((l) => (l.startsWith('!pragma') ? pragma : l))).drawLines();
    const plain = drawn("' no pragma");
    expect(drawn('!pragma EDGE_CORNER_RADIUS ten')).toEqual(plain);
    expect(drawn('!pragma EDGE_CORNER_RADIUS 0')).toEqual(plain);
    expect(drawn('!pragma EDGE_CORNER_RADIUS')).toEqual(plain);
    expect(drawn('!pragma edge_corner_radius 10')).not.toEqual(plain);
  });

  it('tells each half lollipop, and no full one, the angle its line reaches it at', () => {
    const core = classCoreDotOf(...sourceOf('lollipop-half'));
    core.drawLines();
    const impacts = core.diagram
      .leafs()
      .filter((leaf) => leaf.getLeafType() === LeafType.LOLLIPOP_HALF)
      .map((leaf) => core.impactsOn(leaf.getName()));
    expect(impacts.map((told) => told.length)).toEqual([1, 1, 1]);

    const jar = jarImpacts(readFileSync(join(FIXTURES, 'lollipop-half.svg'), 'utf8'));
    impacts.forEach(([angle], i) => expect((angle! * 180) / Math.PI).toBeCloseTo(jar[i]!, 1));
    const full = core.diagram.leafs().filter((leaf) => leaf.getLeafType() === LeafType.LOLLIPOP_FULL);
    expect(full.map((leaf) => core.impactsOn(leaf.getName()))).toEqual([[]]);
  });
});

describe('orientedLine (SvekEdge.java:693-707)', () => {
  const top = { minX: 0, minY: 0, maxX: 20, maxY: 20 };
  const bottom = { minX: 0, minY: 100, maxX: 20, maxY: 120 };
  const down = [20, 40, 70, 100].map((y) => ({ x: 10, y }));

  it('reverses a spline handed over from head to tail', () => {
    expect(orientedLine([...down].reverse(), top, bottom)).toEqual(down);
  });

  it('keeps one that runs from the first node to the second, and one between two boxes with one centre', () => {
    expect(orientedLine(down, top, bottom)).toEqual(down);
    expect(orientedLine(down, top, top)).toEqual(down);
  });
});

describe('arrowFontConfiguration (FontConfiguration.java:202-206)', () => {
  const fontOf = (...lines: string[]) => arrowFontConfiguration(classDiagramOf('class A', ...lines).getSkinParam());

  it('is the arrow default of FontParam with no line', () => {
    expect(fontOf()).toEqual({ family: 'sans-serif', size: 13, color: '#000000', styles: new Set() });
  });

  it('takes the arrow and hyperlink lines', () => {
    const read: Record<string, string> = {
      arrowfontname: 'Courier',
      arrowfontsize: '20',
      arrowfontcolor: 'red',
      hyperlinkcolor: 'blue',
      hyperlinkunderline: 'false',
    };
    const font = arrowFontConfiguration({ getValue: (key) => read[key.toLowerCase()] ?? null });
    expect(font).toEqual({
      family: 'Courier',
      size: 20,
      color: '#FF0000',
      styles: new Set(),
      hyperlinkColor: '#0000FF',
      hyperlinkUnderlineStroke: null,
    });
  });
});
