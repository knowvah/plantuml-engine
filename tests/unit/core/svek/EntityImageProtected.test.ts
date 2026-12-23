/** csd T7: `skinparam sameClassWidth` and `skinparam groupInheritance` in the core driver, against the jar. */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../../src/core/abel/Entity.js';
import { LeafType } from '../../../../src/core/abel/LeafType.js';
import { Neighborhood, intersection } from '../../../../src/core/dot/Neighborhood.js';
import { XDimension2D } from '../../../../src/core/klimt/geom/XDimension2D.js';
import { XRectangle2D } from '../../../../src/core/klimt/geom/XRectangle2D.js';
import { MagneticBorderNone } from '../../../../src/core/klimt/geom/MagneticBorderNone.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { CucaDiagramFileMakerSvek } from '../../../../src/core/svek/CucaDiagramFileMakerSvek.js';
import { EntityImageProtected } from '../../../../src/core/svek/EntityImageProtected.js';
import { protectedImageOf } from '../../../../src/core/svek/GeneralImageBuilder.js';
import { Margins } from '../../../../src/core/svek/image/EntityImageDescriptionSupport.js';
import { Ports } from '../../../../src/core/svek/Ports.js';
import { ShapeType } from '../../../../src/core/svek/ShapeType.js';
import { svekDriverSeamsOf } from '../../../../src/core/svek/svek-driver-seams.js';
import type { SvekNodeImage } from '../../../../src/core/svek/SvekNode.js';
import { SvekResult } from '../../../../src/core/svek/SvekResult.js';
import {
  classCoreDotOf,
  classDiagramOf,
  neighborhoodShapes,
  withSortedAttributes,
} from '../../../helpers/class-core-dot.js';

const ROOT = join(import.meta.dirname, '../../../..');
const MEASURER = new DeterministicMeasurer();
const BOUNDER = new MeasurerStringBounder(MEASURER);

function sourceOf(path: string): string[] {
  const lines = readFileSync(join(ROOT, path), 'utf8').trim().split('\n');
  return lines.filter((l) => !/^@(start|end)uml/.test(l));
}

function imageOf(width: () => number, over: Partial<SvekNodeImage> = {}): SvekNodeImage {
  return {
    calculateDimension: () => new XDimension2D(width(), 50),
    drawU: () => undefined,
    getShapeType: () => ShapeType.RECTANGLE,
    getShield: () => Margins.NONE,
    getOverscanX: () => 3,
    isHidden: () => false,
    ...over,
  };
}

describe('sameClassWidth (GraphvizImageBuilder.java:418-449)', () => {
  /** Each node's width when an image takes `10 * name.length`, floored for a class as `EntityImageClass.java:108-110`. */
  function widthsOf(...lines: string[]): Record<string, number> {
    const diagram = classDiagramOf(...lines);
    const skinParam = diagram.getSkinParam();
    const leafImageOf = (entity: Entity): SvekNodeImage =>
      imageOf(() => {
        const own = 10 * entity.getName().length;
        return entity.getLeafType() === LeafType.CLASS ? Math.max(own, skinParam.getParamSameClassWidth()) : own;
      });
    const block = new CucaDiagramFileMakerSvek(diagram).getTextBlock({ ...svekDriverSeamsOf(MEASURER), leafImageOf });
    if (!(block instanceof SvekResult)) throw new Error('no svek pass');
    const nodes = block.getDotStringFactory().getBibliotekon().allNodes();
    return Object.fromEntries(diagram.leafs().map((leaf, i) => [leaf.getName(), nodes[i]!.getWidth()]));
  }
  const DIAGRAM = ['class a', 'class bbb', 'class ccccc', 'object objectname'];

  it('widens every class to the widest one, and no other leaf', () => {
    expect(widthsOf('skinparam sameClassWidth true', ...DIAGRAM)).toEqual({
      a: 50,
      bbb: 50,
      ccccc: 50,
      objectname: 100,
    });
  });

  it('leaves the widths alone without it', () => {
    expect(widthsOf(...DIAGRAM)).toEqual({ a: 10, bbb: 30, ccccc: 50, objectname: 100 });
  });
});

describe('groupInheritance', () => {
  it.each([
    ['oracle/goldens/svg-class/lazeju-60-boki114/in.puml', 'oracle/goldens/svg-class/lazeju-60-boki114/golden.svg', 4],
    ['oracle/goldens/svg-class/mefike-75-vova900/in.puml', 'oracle/goldens/svg-class/mefike-75-vova900/golden.svg', 3],
    ['oracle/goldens/svg-class/xifuza-00-paze682/in.puml', 'oracle/goldens/svg-class/xifuza-00-paze682/golden.svg', 2],
    ['tests/fixtures/class-style/p_link_grouped.puml', 'tests/fixtures/class-style/p_link_grouped.svg', 2],
  ])('draws the neighbourhoods of %s as the jar does', (puml, svg, count) => {
    const jar = neighborhoodShapes(readFileSync(join(ROOT, svg), 'utf8')).map(withSortedAttributes);
    const { drawNeighborhoods } = classCoreDotOf(...sourceOf(puml));
    expect(jar).toHaveLength(count);
    expect(drawNeighborhoods().map(withSortedAttributes)).toEqual(jar);
  });

  it('reserves 20 more on every side of the grouped parent', () => {
    const { graph } = classCoreDotOf(...sourceOf('tests/fixtures/class-style/p_link_grouped.puml'));
    // width=1.130035,height=1.222222 and twice width=0.574479,height=0.666667 in the jar's svek-1.dot.
    expect(graph.nodes.map((n) => [(n.width / 72).toFixed(6), (n.height / 72).toFixed(6)])).toEqual([
      ['1.130035', '1.222222'],
      ['0.574479', '0.666667'],
      ['0.574479', '0.666667'],
    ]);
  });

  it('draws around a hidden class', () => {
    const lines = ['skinparam groupInheritance 2', 'P <|-- A', 'P <|-- B'];
    const visible = classCoreDotOf(...lines).drawNeighborhoods();
    expect(visible).toHaveLength(2);
    expect(classCoreDotOf(...lines, 'hide P').drawNeighborhoods()).toEqual(visible);
  });

  it('fails as upstream on a grouped link graphviz lost (Neighborhood.java:98, 151)', () => {
    const lost = [
      'class A {',
      'a',
      '}',
      'note right of A::a',
      'some note',
      'end note',
      'class B extends A',
      'class B extends A',
    ];
    const { drawNeighborhoods } = classCoreDotOf('skinparam groupInheritance 2', ...lost);
    expect(drawNeighborhoods).toThrow('Cannot draw grouped inheritance: no route was found for the link B -> A');
  });
});

describe('EntityImageProtected', () => {
  const [parent, child] = classDiagramOf('class P', 'class C').leafs();
  const LINES = { getLine: () => ({ getStartContactPoint: () => undefined, getEndContactPoint: () => undefined }) };
  const wrap = (orig: SvekNodeImage): EntityImageProtected =>
    new EntityImageProtected(orig, 20, new Neighborhood(parent!, [], []), LINES);

  it('is its image with 20 more on every side, and passes the rest on', () => {
    const shield = new Margins(1, 2, 3, 4);
    const orig = imageOf(() => 100, {
      getShield: () => shield,
      isHidden: () => true,
      getMagneticBorder: () => new MagneticBorderNone(),
    });
    const image = wrap(orig);
    const dim = image.calculateDimension(BOUNDER);
    expect([dim.getWidth(), dim.getHeight()]).toEqual([140, 90]);
    expect(image.getShield(BOUNDER)).toBe(shield);
    expect(image.getOverscanX(BOUNDER)).toBe(3);
    expect(image.getShapeType()).toBe(ShapeType.RECTANGLE);
    expect(image.isHidden()).toBe(true);
    expect('getMagneticBorder' in image).toBe(false);
  });

  it("answers its image's ports, and has none when the image has none", () => {
    const ports = new Ports();
    expect(wrap(imageOf(() => 1, { getPorts: () => ports })).getPorts(BOUNDER)).toBe(ports);
    expect(() => wrap(imageOf(() => 1)).getPorts(BOUNDER)).toThrow('the image has no ports');
  });

  it('wraps only a class with a neighbourhood (GeneralImageBuilder.java:110-118)', () => {
    const image = imageOf(() => 100);
    expect(protectedImageOf(child!, image, LINES)).toBe(image);
    parent!.setNeighborhood(new Neighborhood(parent!, [], []));
    expect(protectedImageOf(parent!, image, LINES)).toBeInstanceOf(EntityImageProtected);
    const note = classDiagramOf('note "x" as N').leafs()[0]!;
    note.setNeighborhood(new Neighborhood(note, [], []));
    expect(protectedImageOf(note, image, LINES)).toBe(image);
  });
});

describe('Neighborhood.intersection (Neighborhood.java:123-181)', () => {
  const rect = new XRectangle2D(10, 10, 100, 50);
  const center = { x: 60, y: 35 };

  it.each([
    ['top', { x: 60, y: -15 }, { x: 60, y: 10 }],
    ['bottom', { x: 110, y: 85 }, { x: 85, y: 60 }],
    ['left', { x: -40, y: 35 }, { x: 10, y: 35 }],
    ['right', { x: 160, y: 55 }, { x: 110, y: 45 }],
  ])('crosses the %s side', (_side, pt, expected) => {
    expect(intersection(rect, center, pt)).toEqual(expected);
  });

  it('is none for a point inside', () => {
    expect(intersection(rect, center, { x: 70, y: 40 })).toBeUndefined();
  });
});
