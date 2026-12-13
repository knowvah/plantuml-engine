/**
 * dsd T11 (D2): what description's leaf images answer the core svek driver: the size of description's own sizer, and
 * the shape, shield, ports and port label width `SvekNode` writes the DOT node from.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekNode.java:132-165
 */
import { describe, expect, it } from 'vitest';
import type { Entity } from '../../../src/core/abel/Entity.js';
import { MagneticBorderNone } from '../../../src/core/klimt/geom/MagneticBorderNone.js';
import { UnsupportedOperationException } from '../../../src/core/real/AbstractReal.js';
import { MeasurerStringBounder } from '../../../src/core/measurer-bounder.js';
import { DeterministicMeasurer } from '../../../src/core/measurer-deterministic.js';
import { EntityImageNoteSized } from '../../../src/core/svek/image/EntityImageNoteSized.js';
import { Margins } from '../../../src/core/svek/image/EntityImageDescriptionSupport.js';
import { Ports } from '../../../src/core/svek/Ports.js';
import { ShapeType } from '../../../src/core/svek/ShapeType.js';
import type { SvekNodeImage } from '../../../src/core/svek/SvekNode.js';
import { defaultTheme } from '../../../src/core/theme.js';
import { annotateEntityStyles } from '../../../src/diagrams/description/description-entity-style.js';
import { descriptionLeafImageOf } from '../../../src/diagrams/description/description-leaf-image.js';
import { parseDescriptionLines } from '../../helpers/description-parse.js';

const MEASURER = new DeterministicMeasurer();
const SB = new MeasurerStringBounder(MEASURER);

/** The image of the leaf named `name`, and its entity. */
function imageOf(name: string, lines: string[], theme = defaultTheme): { image: SvekNodeImage; entity: Entity } {
  const ast = parseDescriptionLines(...lines);
  annotateEntityStyles(ast.nodes, () => undefined, theme);
  const diagram = ast.nodes.find((n) => n.entity !== undefined)!.entity!.getDiagram();
  const entity = diagram.leafs().find((e) => e.getName() === name)!;
  return { image: descriptionLeafImageOf(ast, theme, MEASURER)(entity), entity };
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
    const theme = { ...defaultTheme, fixCircleLabelOverlapping: true };
    expect(imageOf('A', ['interface A'], theme).image.getShapeType()).toBe(ShapeType.RECTANGLE_WITH_CIRCLE_INSIDE);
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

  it('draws nothing itself, and refuses a port label width on a leaf that is no port', () => {
    const { image } = imageOf('A', ['component A']);
    expect(() => image.drawU(undefined as never)).toThrow('unported: description leaf drawU (#303)');
    expect(() => image.getMaxWidthFromLabelForEntryExit!(SB)).toThrow(UnsupportedOperationException);
    expect(() => image.getMaxWidthFromLabelForEntryExit!(SB)).toThrow('a port label width on the non-port leaf A');
  });

  it('builds a folder border once per leaf, whatever asks for it and however often (SvekNode, SvekEdge)', () => {
    const { image } = imageOf('A', ['folder A']);
    const border = image.getMagneticBorder!();
    expect(image.getMagneticBorder!()).toBe(border);
    expect(border).not.toBeInstanceOf(MagneticBorderNone);
  });
});
