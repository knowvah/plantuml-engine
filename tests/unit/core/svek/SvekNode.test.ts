/**
 * sdc T4: the core `SvekNode`. A fresh node hands the seam the node the core driver laid out for the same leaf (legacy
 * activity, Chen EER; T4 proved them against those engines' copies, which T9a and T10 retired), and every
 * `appendShape` branch maps to the `DotInputNode` fields the emitter reads.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/SvekNode.java:60-513
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it, expect } from 'vitest';
import { SvekNode } from '../../../../src/core/svek/SvekNode.js';
import { kalOn } from '../../../helpers/kal.js';
import { ColorSequence } from '../../../../src/core/svek/ColorSequence.js';
import { ShapeType } from '../../../../src/core/svek/ShapeType.js';
import { Ports } from '../../../../src/core/svek/Ports.js';
import { Margins } from '../../../../src/core/svek/image/EntityImageDescriptionSupport.js';
import { IllegalStateException } from '../../../../src/core/real/AbstractReal.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { layoutGraph } from '../../../../src/core/graph-layout.js';
import { Direction } from '../../../../src/core/abel/Direction.js';
import { UTranslate } from '../../../../src/core/klimt/UTranslate.js';
import { CucaDiagramFileMakerSvek } from '../../../../src/core/svek/CucaDiagramFileMakerSvek.js';
import { MEASURER, SEAMS, dotOf, parseThroughPreprocessor } from '../../../helpers/legacy-activity-dot.js';
import { rootPassOf } from '../../../helpers/svek-root-pass.js';
import { stubImage } from '../../../helpers/svek-node-image.js';
import { parseOk as parseChenOk } from '../../cheneer/helpers.js';
import { makeWorld, makeLeaf } from '../abel/helpers.js';

const SB = new MeasurerStringBounder(MEASURER);
/** A golden with an octagon (stereotyped activity), a rounded activity and a start circle. */
const OCTAGON_GOLDEN = join(
  import.meta.dirname,
  '../../../../oracle/goldens/activity-legacy/nikezu-09-lovu442/input.puml',
);

function leafNode(shape: ShapeType, extra: Parameters<typeof stubImage>[3] = {}, w = 30, h = 20): SvekNode {
  const world = makeWorld();
  return new SvekNode(makeLeaf(world, 'a'), stubImage(w, h, shape, extra), new ColorSequence(), SB);
}

describe('SvekNode#appendShape against the core driver pass', () => {
  it('equals the laid-out node for every leaf of an octagon golden', () => {
    const dot = dotOf(parseThroughPreprocessor(readFileSync(OCTAGON_GOLDEN, 'utf8')));
    const shapes = dot.nodes.map((n) => {
      const node = new SvekNode(n.entity, n.image, new ColorSequence(), SB);
      const expected = dot.graph.nodes.find((g) => g.id === n.id);
      expect(node.appendShape(SB)).toEqual(expected);
      return node.appendShape(SB).shape;
    });
    expect(shapes.sort()).toEqual(['circle', 'octagon', 'rounded']);
  });

  it('equals the laid-out node for every Chen leaf (Chen declares no port node)', () => {
    const diagram = parseChenOk(
      '@startchen',
      'entity A {',
      '  id <<key>>',
      '}',
      'relationship R {',
      '}',
      'A -1- R',
      '@endchen',
    );
    const dot = rootPassOf(new CucaDiagramFileMakerSvek(diagram).getTextBlock(SEAMS));
    expect(dot.nodes.length).toBeGreaterThan(2);
    for (const n of dot.nodes) {
      const node = new SvekNode(n.entity, n.image, new ColorSequence(), SB);
      expect(node.appendShape(SB)).toEqual(dot.graph.nodes.find((g) => g.id === n.id));
    }
  });

  it('a solved corner moved by (dx, dy) is the layout corner plus (dx, dy)', () => {
    const dot = dotOf(parseThroughPreprocessor(readFileSync(OCTAGON_GOLDEN, 'utf8')));
    const result = layoutGraph(dot.graph);
    for (const n of dot.nodes) {
      const placed = result.nodes.find((p) => p.id === n.id)!;
      const node = new SvekNode(n.entity, n.image, new ColorSequence(), SB);
      node.moveDelta(placed.x, placed.y);
      node.moveDelta(7, -3);
      expect([node.getMinX(), node.getMinY()]).toEqual([placed.x + 7, placed.y - 3]);
      expect(node.getPosition()).toEqual({ x: placed.x + 7, y: placed.y - 3 });
    }
  });
});

describe('SvekNode#appendShape branches (SvekNode.java:132-338)', () => {
  it('maps every plain shape type', () => {
    const cases: [ShapeType, string][] = [
      [ShapeType.RECTANGLE, 'rect'],
      [ShapeType.FOLDER, 'rect'],
      [ShapeType.OCTAGON, 'octagon'],
      [ShapeType.HEXAGON, 'hexagon'],
      [ShapeType.DIAMOND, 'diamond'],
      [ShapeType.CIRCLE, 'circle'],
      [ShapeType.OVAL, 'ellipse'],
      [ShapeType.ROUND_RECTANGLE, 'rounded'],
    ];
    for (const [type, shape] of cases) expect(leafNode(type).appendShape(SB).shape).toBe(shape);
    expect(() => leafNode(ShapeType.PORT).appendShape(SB)).toThrow(IllegalStateException);
  });

  it('a port table carries one row per port band', () => {
    const ports = new Ports();
    ports.add('p1', 1, 10, 6);
    ports.add('p2', 1, 30, 4);
    const node = leafNode(ShapeType.RECTANGLE_HTML_FOR_PORTS, { getPorts: () => ports }, 40, 50);
    expect(node.appendShape(SB)).toEqual({
      id: node.getUid(),
      width: 40,
      height: 50,
      shape: 'plaintext',
      portRows: [
        { id: Ports.encodePortNameToId('p1'), position: 10, height: 6 },
        { id: Ports.encodePortNameToId('p2'), position: 30, height: 4 },
      ],
    });
    expect(() => leafNode(ShapeType.RECTANGLE_HTML_FOR_PORTS).appendShape(SB)).toThrow(/^ClassCastException/);
  });

  it('a port wider than 40 is a P cell padded to its label less 40, floored at 10 (the oracle pin)', () => {
    const wide = leafNode(ShapeType.RECTANGLE_PORT, { getMaxWidthFromLabelForEntryExit: () => 75.9 }, 12, 12);
    expect(wide.appendShape(SB)).toEqual({
      id: wide.getUid(),
      width: 12,
      height: 12,
      shape: 'plaintext',
      isPort: true,
      portPad: 35,
    });
    const floored = leafNode(ShapeType.RECTANGLE_PORT, { getMaxWidthFromLabelForEntryExit: () => 45 }, 12, 12);
    expect(floored.appendShape(SB)).toMatchObject({ shape: 'plaintext', portPad: 10 });
    expect(() => leafNode(ShapeType.RECTANGLE_PORT).appendShape(SB)).toThrow(/^UnsupportedOperationException/);
  });

  it('a port whose label is 40 or narrower is a P cell padded by 10 (`appendLabelHtmlSpecialForPort`)', () => {
    for (const label of [20, 40.9]) {
      const narrow = leafNode(ShapeType.RECTANGLE_PORT, { getMaxWidthFromLabelForEntryExit: () => label }, 12, 12);
      expect(narrow.appendShape(SB)).toEqual({
        id: narrow.getUid(),
        width: 12,
        height: 12,
        shape: 'plaintext',
        isPort: true,
        portPad: 10,
      });
    }
  });

  it('a shielded rectangle is the 3x3 table, named through :h', () => {
    const node = leafNode(ShapeType.RECTANGLE, { getShield: () => new Margins(1, 2, 3, 4) });
    expect(node.isShielded()).toBe(true);
    expect(node.appendShape(SB)).toEqual({
      id: node.getUid(),
      width: 30,
      height: 20,
      shape: 'plaintext',
      qualifierShielded: true,
      shieldMargins: { x1: 1, x2: 2, y1: 3, y2: 4 },
    });
  });

  it('a rectangle with a circle inside is the table even unshielded', () => {
    const node = leafNode(ShapeType.RECTANGLE_WITH_CIRCLE_INSIDE);
    expect(node.appendShape(SB)).toEqual({
      id: node.getUid(),
      width: 30,
      height: 20,
      shape: 'plaintext',
      shieldMargins: { x1: 0, x2: 0, y1: 0, y2: 0 },
    });
  });

  it('a non-zero shield on another shape is illegal', () => {
    const node = leafNode(ShapeType.OVAL, { getShield: () => new Margins(1, 0, 0, 0) });
    expect(() => node.isShielded()).toThrow(IllegalStateException);
  });
});

describe('SvekNode members (SvekNode.java:76-511)', () => {
  it('takes one colour, keys by the entity uid and memoises the image size', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const seq = new ColorSequence();
    seq.getValue();
    const image = stubImage(30, 20);
    const node = new SvekNode(a, image, seq, SB);
    expect(node.getColor()).toBe(3);
    expect(seq.getValue()).toBe(4);
    expect(node.getUid()).toBe(a.getUid());
    expect([node.getWidth(), node.getHeight(), node.getSize().getWidth()]).toEqual([30, 20, 30]);
    expect(image.dimensionCalls).toBe(1);
    expect(node.getType()).toBe(ShapeType.RECTANGLE);
    expect(node.getImage()).toBe(image);
    expect(node.getEntityPosition()).toBe(a.getEntityPosition());
    expect(node.getTogether()).toBeUndefined();
    expect(node.getCluster()).toBeUndefined();
    expect(node.isHidden()).toBe(false);
    expect(node.getOverscanX(SB)).toBe(0);
    expect(node.getLayoutWidth()).toBe(30);
  });

  it('moves, resets and reports its area and points', () => {
    const node = leafNode(ShapeType.RECTANGLE);
    node.moveDelta(10, 5);
    expect(node.getRectangleArea()).toEqual({ minX: 10, minY: 5, maxX: 40, maxY: 25 });
    expect(node.getPoint2D(1, 2)).toEqual({ x: 11, y: 7 });
    node.resetMove();
    expect(node.getPosition()).toEqual({ x: 0, y: 0 });
  });

  it('keeps the polygon in its own frame', () => {
    const node = leafNode(ShapeType.OCTAGON);
    expect(node.getPolygon()).toBeUndefined();
    node.setPolygon(10, 20, [
      { x: 10, y: 20 },
      { x: 40, y: 20 },
      { x: 40, y: 40 },
    ]);
    expect(node.getPolygon()!.getPoints()).toEqual([
      { x: 0, y: 0 },
      { x: 30, y: 0 },
      { x: 30, y: 20 },
    ]);
  });

  it("reads the image's magnetic border in the node frame, none by default", () => {
    const seen: { x: number; y: number }[] = [];
    const border = { getForceAt: (p: { x: number; y: number }) => (seen.push(p), new UTranslate(1, 2)) };
    const node = leafNode(ShapeType.RECTANGLE, { getMagneticBorder: () => border });
    node.moveDelta(10, 20);
    expect(node.getMagneticBorder().getForceAt({ x: 15, y: 25 })).toEqual(new UTranslate(1, 2));
    expect(seen).toEqual([{ x: 5, y: 5 }]);
    expect(leafNode(ShapeType.RECTANGLE).getMagneticBorder().getForceAt({ x: 1, y: 1 })).toEqual(new UTranslate(0, 0));
  });

  it('forwards impacts to a lollipop, and fails on any other image', () => {
    const angles: number[] = [];
    leafNode(ShapeType.CIRCLE, { addImpact: (a) => angles.push(a) }).addImpact(1.5);
    expect(angles).toEqual([1.5]);
    expect(() => leafNode(ShapeType.CIRCLE).addImpact(1)).toThrow(/^ClassCastException/);
  });

  it('a port image has no Smetana layout width yet', () => {
    const node = leafNode(ShapeType.RECTANGLE_PORT, { getMaxWidthFromLabelForEntryExit: () => 50 });
    expect(() => node.getLayoutWidth()).toThrow(/^unported: EntityImagePort/);
  });

  it('draws and spreads no box when the leaf has no Kal', () => {
    const node = leafNode(ShapeType.RECTANGLE);
    const drawn: unknown[] = [];
    node.drawKals({ draw: (s: unknown) => drawn.push(s) } as never);
    node.fixOverlap();
    expect(drawn).toEqual([]);
  });

  it('spreads the boxes of the DOWN and of the UP side, and draws every side', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const moves: [string, number][] = [];
    const drawn: string[] = [];
    const add = (name: string, position: Direction, x1: number): void =>
      a.addKal({
        ...kalOn(position, x1, x1 + 20),
        moveX: (dx) => moves.push([name, dx]),
        drawU: () => drawn.push(name),
      });
    add('right', Direction.RIGHT, 0);
    add('up', Direction.UP, 0);
    add('down1', Direction.DOWN, 0);
    add('down2', Direction.DOWN, 10);
    const node = new SvekNode(a, stubImage(10, 10), new ColorSequence(), SB);
    node.fixOverlap();
    // Two 20-wide boxes 10 apart overlap by 10: pushed apart about their mean. A side's only box stays.
    expect(moves).toEqual([
      ['down1', -5],
      ['down2', 5],
      ['up', 0],
    ]);
    node.drawKals({} as never);
    expect(drawn).toEqual(['down1', 'down2', 'up', 'right']);
  });
});
