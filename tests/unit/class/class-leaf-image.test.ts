/**
 * csd T11 (D2): what a class diagram's leaf images answer the core svek driver: the size, and the shape, shield, ports
 * and port label width `SvekNode` writes the DOT node from. A like-class leaf, an object, a lollipop and an
 * association are class's own images until #303 moves them; every other leaf is core's (`GeneralImageBuilder`).
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekNode.java:132-165
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../src/core/abel/Entity.js';
import { LeafType } from '../../../src/core/abel/LeafType.js';
import type { DotInputGraph, DotInputNode } from '../../../src/core/graph-layout.js';
import { MagneticBorderNone } from '../../../src/core/klimt/geom/MagneticBorderNone.js';
import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { UnsupportedOperationException } from '../../../src/core/real/AbstractReal.js';
import { CucaDiagramFileMakerSvek } from '../../../src/core/svek/CucaDiagramFileMakerSvek.js';
import { EntityImageNoteSized } from '../../../src/core/svek/image/EntityImageNoteSized.js';
import { Margins } from '../../../src/core/svek/image/EntityImageDescriptionSupport.js';
import { ShapeType } from '../../../src/core/svek/ShapeType.js';
import { svekDriverSeamsOf } from '../../../src/core/svek/svek-driver-seams.js';
import type { SvekNodeImage } from '../../../src/core/svek/SvekNode.js';
import { UnportedError } from '../../../src/core/svek/UnportedError.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { ClassLeafImage, ClassLeafImages } from '../../../src/diagrams/class/class-leaf-image.js';
import { collapseEmptyNamespacesFinal } from '../../../src/diagrams/class/class-namespace.js';
import { preMeasureClassifiers } from '../../../src/diagrams/class/layout.js';
import { captureGraphs } from '../../helpers/capture-graphs.js';
import { parseClassLines } from '../../helpers/class-parse.js';

const MEASURER = new DeterministicMeasurer();
const SB = new MeasurerStringBounder(MEASURER);

/** The adapter over the page `lines` parse to. */
function leavesOf(lines: readonly string[], theme = defaultTheme) {
  const ast = collapseEmptyNamespacesFinal(parseClassLines(...lines));
  const measured = preMeasureClassifiers(ast, theme, MEASURER);
  const leaves = new ClassLeafImages({ ast, theme, measurer: MEASURER, measured, portionShower: ast.diagram });
  return { ast, measured, leaves, diagram: ast.diagram };
}

/** The image of the one leaf `pick` takes, else of the first: class's own, else core's (`ClassLeafImages#imageFor`). */
function imageOf(lines: string[], pick: (ent: Entity) => boolean = () => true, theme = defaultTheme) {
  const { ast, leaves, diagram } = leavesOf(lines, theme);
  const entity = [...diagram.leafs(), ...ast.classifiers.flatMap((c) => c.entity ?? [])].find(pick)!;
  return { image: leaves.imageFor(entity), entity };
}

function sizeOf(image: SvekNodeImage): { width: number; height: number } {
  const dim = image.calculateDimension(SB);
  return { width: dim.getWidth(), height: dim.getHeight() };
}

/** The page laid out by core, its leaves answered by the adapter. */
function coreGraphOf(lines: string[]) {
  const page = leavesOf(lines);
  const graph: DotInputGraph = captureGraphs(() => {
    new CucaDiagramFileMakerSvek(page.diagram).getTextBlock({
      ...svekDriverSeamsOf(MEASURER),
      leafImageOf: page.leaves.imageOf,
    });
  }).at(-1)!;
  const nodeOf = (name: string): DotInputNode => {
    const { uid } = {
      uid: page.diagram
        .leafs()
        .find((e) => e.getName() === name)!
        .getUid(),
    };
    return graph.nodes.find((n) => n.id === uid)!;
  };
  return { ...page, nodeOf };
}

const named =
  (name: string) =>
  (ent: Entity): boolean =>
    ent.getName() === name;
const typed =
  (type: LeafType) =>
  (ent: Entity): boolean =>
    ent.getLeafType() === type;

describe('the shape of a leaf (GeneralImageBuilder.java:107-215)', () => {
  it.each([
    ['class A', ShapeType.RECTANGLE],
    ['object A', ShapeType.RECTANGLE],
    ['map A {\n}', ShapeType.RECTANGLE_HTML_FOR_PORTS],
    ['json A {\n"a": 1\n}', ShapeType.RECTANGLE_HTML_FOR_PORTS],
    ['<> A', ShapeType.DIAMOND],
    ['circle A', ShapeType.RECTANGLE],
    ['allowmixing\nusecase A', ShapeType.OVAL],
    ['allowmixing\nstate A', ShapeType.ROUND_RECTANGLE],
    ['allowmixing\nhexagon A', ShapeType.HEXAGON],
    ['allowmixing\nfolder A', ShapeType.FOLDER],
    ['allowmixing\ncomponent A', ShapeType.RECTANGLE],
    ['allowmixing\nportin A', ShapeType.RECTANGLE_PORT],
  ])('%s is %s', (source, shape) => {
    expect(imageOf(source.split('\n'), named('A')).image.getShapeType()).toBe(shape);
  });

  it('is RECTANGLE_WITH_CIRCLE_INSIDE for a circle under fixCircleLabelOverlapping', () => {
    const source = ['skinparam fixCircleLabelOverlapping true', 'circle A'];
    expect(imageOf(source, named('A')).image.getShapeType()).toBe(ShapeType.RECTANGLE_WITH_CIRCLE_INSIDE);
  });

  it('is RECTANGLE_HTML_FOR_PORTS for a class a link names a member of (EntityImageClass.java:253-258)', () => {
    const { image } = imageOf(['class A {', 'x: int', '}', 'class B', 'A::x --> B'], named('A'));
    expect(image.getShapeType()).toBe(ShapeType.RECTANGLE_HTML_FOR_PORTS);
    expect(image.getPorts!(SB).getAllPortGeometry()).toHaveLength(1);
  });
});

describe('the size of a leaf', () => {
  it('is 10x10 for a lollipop and 4x4 for the point of an association class', () => {
    expect(sizeOf(imageOf(['class A', 'foo ()-- A'], typed(LeafType.LOLLIPOP_FULL)).image)).toEqual({
      width: 10,
      height: 10,
    });
    const point = imageOf(['class A', 'class B', 'class C', '(A, B) .. C'], typed(LeafType.POINT_FOR_ASSOCIATION));
    expect(sizeOf(point.image)).toEqual({ width: 4, height: 4 });
  });

  it('is the stacked tips, 10 below each, for a TIPS leaf (EntityImageTips.java:119-131)', () => {
    const tip = (member: string): string[] => [`note right of A::${member}`, 'note', 'end note'];
    const body = ['class A {', 'x: int', 'y: int', '}'];
    const one = sizeOf(imageOf([...body, ...tip('x')], typed(LeafType.TIPS)).image);
    const two = sizeOf(imageOf([...body, ...tip('x'), ...tip('y')], typed(LeafType.TIPS)).image);
    const alone = sizeOf(imageOf([...body, 'note right of A : note'], typed(LeafType.NOTE)).image);
    expect(one).toEqual({ width: alone.width, height: alone.height + 10 });
    expect(two).toEqual({ width: alone.width, height: 2 * (alone.height + 10) });
  });

  it('is 1.3 times the kals of a qualified class, when wider than its text (camuna-58, EntityImageClass.java:113)', () => {
    const { nodeOf, measured, diagram } = coreGraphOf(['class Shop', 'class B', 'Shop [customerId: long] ---> B']);
    const shop = diagram.leafs().find(named('Shop'))!;
    const kal = shop.getKals('DOWN')[0]!.getDimension().getWidth();
    expect(nodeOf('Shop').width).toBeCloseTo(kal * 1.3, 6);
    // The jar's DOT writes Shop's cell WIDTH="139.53875198364258".
    expect(nodeOf('Shop').width).toBeCloseTo(139.538752, 6);
    expect(measured.get('Shop')!.width).toBe(nodeOf('Shop').width);
  });

  it('is the widest class for each one under sameClassWidth (GraphvizImageBuilder.java:392-394)', () => {
    const { nodeOf, measured } = coreGraphOf([
      'skinparam sameClassWidth true',
      'class A',
      'class LongName',
      'object o',
    ]);
    expect(nodeOf('A').width).toBe(nodeOf('LongName').width);
    expect(measured.get('A')!.width).toBe(nodeOf('A').width);
    expect(nodeOf('o').width).toBeLessThan(nodeOf('A').width);
  });
});

describe('the shield of a leaf', () => {
  it("is the entity's margins for a class (EntityImageClass.java:270-272)", () => {
    const { image, entity } = imageOf(['class A']);
    entity.ensureMargins(new Margins(1, 2, 3, 4));
    expect(image.getShield(SB)).toEqual(new Margins(1, 2, 3, 4));
  });

  it('is as wide as the text a circle hides (EntityImageDescription.java:251-275)', () => {
    const { image } = imageOf(['circle LongInterfaceName', 'class B'], named('LongInterfaceName'));
    const label = MEASURER.measure('LongInterfaceName', { family: defaultTheme.fontFamily, size: 14 });
    expect(image.getShield(SB).getX1()).toBeCloseTo((label.width - sizeOf(image).width) / 2, 6);
  });

  it('is none for a circle on a short visible link', () => {
    const { image } = imageOf(['circle LongInterfaceName', 'class B', 'LongInterfaceName - B'], (e) =>
      e.getName().startsWith('Long'),
    );
    expect(image.getShield(SB).isZero()).toBe(true);
  });
});

describe('what only some leaves answer', () => {
  it('is an EntityImageNote for a note, which the opale fold needs', () => {
    expect(imageOf(['class A', 'note right of A : hi'], typed(LeafType.NOTE)).image).toBeInstanceOf(
      EntityImageNoteSized,
    );
  });

  it('is a port label width for a port only (SvekNode.java:204)', () => {
    const { image } = imageOf(['allowmixing', 'portin LongPortName'], named('LongPortName'));
    const label = MEASURER.measure('LongPortName', { family: defaultTheme.fontFamily, size: 14 });
    expect(image.getMaxWidthFromLabelForEntryExit!(SB)).toBeCloseTo(label.width, 6);
    expect(() => imageOf(['class A']).image.getMaxWidthFromLabelForEntryExit!(SB)).toThrow(
      UnsupportedOperationException,
    );
  });

  it('is a magnetic border for a folder only (EntityImageDescription.java:408-420)', () => {
    const folder = imageOf(['allowmixing', 'folder Some'], named('Some')).image;
    expect(folder.getMagneticBorder!()).not.toBeInstanceOf(MagneticBorderNone);
    expect(
      folder.getMagneticBorder!()
        .getForceAt({ x: sizeOf(folder).width - 1, y: 0 }, SB)
        .getDy(),
    ).toBeGreaterThan(0);
    expect(imageOf(['class A']).image.getMagneticBorder!()).toBeInstanceOf(MagneticBorderNone);
  });

  it("keeps a half lollipop's last impact (EntityImageLollipopInterface.java:138-142)", () => {
    const { leaves, diagram } = leavesOf(['class A', 'foo ()-- A']);
    const lollipop = diagram.leafs().find(typed(LeafType.LOLLIPOP_FULL))!;
    expect(leaves.impactOf(lollipop)).toBeUndefined();
    const image = leaves.imageFor(lollipop);
    image.addImpact!(1);
    image.addImpact!(2);
    expect(leaves.impactOf(lollipop)).toBe(2);
  });

  it('draws nothing itself: class draws its leaves until #303', () => {
    const { image } = imageOf(['class A']);
    expect(image).toBeInstanceOf(ClassLeafImage);
    expect(() => image.drawU(undefined as never)).toThrow(UnportedError);
    expect(image.getOverscanX(SB)).toBe(0);
    expect(image.isHidden()).toBe(false);
  });
});
