/**
 * What a description leaf's image answers the core svek driver: the shape, shield, ports and port label width
 * `SvekNode` writes the DOT node from. Description's seam answers a note only (#304); core `GeneralImageBuilder` builds
 * every other leaf's image (#303), as the driver does when the seam answers nothing.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekNode.java:132-165
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GeneralImageBuilder.java:104-262
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../src/core/abel/Entity.js';
import { MagneticBorderNone } from '../../../src/core/klimt/geom/MagneticBorderNone.js';
import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { createEntityImageBlockInternal } from '../../../src/core/svek/GeneralImageBuilder.js';
import { NO_POLYGONS } from '../../../src/core/svek/image/EntityImageActivity.js';
import { EntityImageDescription } from '../../../src/core/svek/image/EntityImageDescription.js';
import { EntityImageNoteSized } from '../../../src/core/svek/image/EntityImageNoteSized.js';
import { EntityImagePort } from '../../../src/core/svek/image/EntityImagePort.js';
import { Margins } from '../../../src/core/svek/image/EntityImageDescriptionSupport.js';
import { Ports } from '../../../src/core/svek/Ports.js';
import { ShapeType } from '../../../src/core/svek/ShapeType.js';
import type { SvekNodeImage } from '../../../src/core/svek/SvekNode.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { annotateEntityStyles } from '../../../src/diagrams/description/description-entity-style.js';
import { descriptionLeafImageOf } from '../../../src/diagrams/description/description-leaf-image.js';
import type { DescriptionDiagram } from '../../../src/diagrams/description/DescriptionDiagram.js';
import { parseDescriptionLines } from '../../helpers/description-parse.js';

const MEASURER = new DeterministicMeasurer();
const SB = new MeasurerStringBounder(MEASURER);

/** The seam's answer for the leaf named `name`, and its entity. */
function seamOf(name: string, lines: string[]): { seam: SvekNodeImage | undefined; entity: Entity } {
  const ast = parseDescriptionLines(...lines);
  annotateEntityStyles(ast.nodes, () => undefined);
  const diagram = ast.nodes.find((n) => n.entity !== undefined)!.entity!.getDiagram();
  const entity = diagram.leafs().find((e) => e.getName() === name)!;
  return { seam: descriptionLeafImageOf(ast, defaultTheme, MEASURER)(entity), entity };
}

/** The image of the leaf named `name` as `GraphvizImageBuilder#leafImage` takes it: the seam's, else core's. */
function imageOf(name: string, lines: string[]): { image: SvekNodeImage; entity: Entity } {
  const { seam, entity } = seamOf(name, lines);
  const diagram = entity.getDiagram() as DescriptionDiagram;
  const image =
    seam ??
    createEntityImageBlockInternal(entity, diagram.getSkinParam(), NO_POLYGONS, {
      isHideEmptyDescriptionForState: diagram.isHideEmptyDescriptionForState(),
      portionShower: diagram,
    });
  return { image, entity };
}

describe('the shape of a leaf (EntityImageDescription.java:124-134)', () => {
  it.each([
    ['component A', ShapeType.RECTANGLE],
    ['folder A', ShapeType.FOLDER],
    ['hexagon A', ShapeType.HEXAGON],
    ['usecase A', ShapeType.OVAL],
    ['interface A', ShapeType.RECTANGLE],
    ['circle A', ShapeType.RECTANGLE],
  ])('%s is %s', (line, shape) => {
    expect(imageOf('A', [line]).image.getShapeType()).toBe(shape);
  });

  it('is RECTANGLE_WITH_CIRCLE_INSIDE for an interface under fixCircleLabelOverlapping', () => {
    const lines = ['skinparam fixCircleLabelOverlapping true', 'interface A'];
    expect(imageOf('A', lines).image.getShapeType()).toBe(ShapeType.RECTANGLE_WITH_CIRCLE_INSIDE);
  });
});

describe('the shield of an interface (EntityImageDescription.java:235-289)', () => {
  const shieldOf = (...lines: string[]): Margins => imageOf('Long', lines).image.getShield(SB);

  it('is as wide and as high as the hidden text needs', () => {
    const { image } = imageOf('LongInterfaceName', ['interface LongInterfaceName', 'component B']);
    const shield = image.getShield(SB);
    const label = MEASURER.measure('LongInterfaceName', { family: defaultTheme.fontFamily, size: 14 });
    const circle = image.calculateDimension(SB).getWidth();
    expect(shield.getX1()).toBeCloseTo((label.width - circle) / 2, 6);
    expect([shield.getX1(), shield.getY1()]).toEqual([shield.getX2(), shield.getY2()]);
  });

  it('is none with a double link, a visible horizontal link, or on any other symbol', () => {
    expect(shieldOf('interface Long', 'component B', 'Long --> B', 'B --> Long')).toBe(Margins.NONE);
    expect(shieldOf('interface Long', 'component B', 'Long -> B')).toBe(Margins.NONE);
    expect(shieldOf('component Long', 'component B', 'Long --> B')).toBe(Margins.NONE);
    expect(shieldOf('interface Long', 'component B', 'Long --> B')).not.toBe(Margins.NONE);
  });
});

describe('the other leaves', () => {
  it('answers a map one encoded port id per row', () => {
    const { image } = imageOf('M', ['component B', 'map M {', 'one => 1', 'two *-> B', '}']);
    expect(image.getShapeType()).toBe(ShapeType.RECTANGLE_HTML_FOR_PORTS);
    expect(
      image.getPorts!(SB)
        .getAllPortGeometry()
        .map((g) => g.getId()),
    ).toEqual([Ports.encodePortNameToId('one'), Ports.encodePortNameToId('two')]);
  });

  it("answers a port its marker's size and its label's width", () => {
    const { image } = imageOf('p1', ['node N {', 'portin p1', 'component C', '}']);
    expect(image).toBeInstanceOf(EntityImagePort);
    const dim = image.calculateDimension(SB);
    const label = MEASURER.measure('p1', { family: defaultTheme.fontFamily, size: 14 }).width;
    expect([image.getShapeType(), dim.getWidth(), dim.getHeight()]).toEqual([ShapeType.RECTANGLE_PORT, 12, 12]);
    expect(image.getMaxWidthFromLabelForEntryExit!(SB)).toBeCloseTo(label, 6);
  });

  it('answers a note with an EntityImageNote, which the opale fold needs', () => {
    const lines = ['component A', 'note right of A : hello'];
    const note = parseDescriptionLines(...lines).nodes.find((n) => n.symbol === 'note')!;
    expect(imageOf(note.entity!.getName(), lines).image).toBeInstanceOf(EntityImageNoteSized);
  });

  it('answers nothing for any leaf but a note: core builds its image', () => {
    const lines = ['component A', 'node N {', 'portin p1', '}', 'map M {', 'one => 1', '}', 'json J {', '"a": 1', '}'];
    for (const name of ['A', 'p1', 'M', 'J']) expect(seamOf(name, lines).seam).toBeUndefined();
    expect(imageOf('A', lines).image).toBeInstanceOf(EntityImageDescription);
  });

  it('answers a folder its own border, and any other symbol none (EntityImageDescription#getMagneticBorder)', () => {
    expect(imageOf('A', ['folder A']).image.getMagneticBorder!()).not.toBeInstanceOf(MagneticBorderNone);
    expect(imageOf('A', ['component A']).image.getMagneticBorder!()).toBeInstanceOf(MagneticBorderNone);
  });
});
