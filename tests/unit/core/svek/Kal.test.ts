/**
 * csd T4: `Kal`, the box of a qualified association's end, in the core driver. Every expected line is the jar's: the
 * class goldens and `tests/fixtures/class-style`, laid out by core with class's own node sizes.
 */
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { Direction } from '../../../../src/core/abel/Direction.js';
import type { Entity } from '../../../../src/core/abel/Entity.js';
import type { Link } from '../../../../src/core/abel/Link.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { UTranslate } from '../../../../src/core/klimt/UTranslate.js';
import { Kal } from '../../../../src/core/svek/Kal.js';
import { classCoreDotOf, classDiagramOf, linkGroups } from '../../../helpers/class-core-dot.js';

const REPO = join(import.meta.dirname, '../../../..');
const BOUNDER = new MeasurerStringBounder(new DeterministicMeasurer());

/** The source lines and the jar's drawn lines of a golden slug or a `class-style` fixture. */
function oracleOf(name: string): { lines: string[]; jarLines: string[] } {
  const golden = join(REPO, 'oracle/goldens/svg-class', name);
  const fixture = join(REPO, 'tests/fixtures/class-style', name);
  const [puml, svg] = existsSync(golden)
    ? [join(golden, 'in.puml'), join(golden, 'golden.svg')]
    : [`${fixture}.puml`, `${fixture}.svg`];
  const lines = readFileSync(puml, 'utf8')
    .trim()
    .split('\n')
    .filter((l) => !/^@(?:start|end)uml/.test(l));
  return { lines, jarLines: linkGroups(readFileSync(svg, 'utf8')) };
}

interface MadeKal {
  readonly kal: Kal;
  readonly entity: Entity;
  readonly moves: [number, number][];
}

/** The box `text` makes on `end` of the one link of `A <arrow> B`. */
function kalOf(arrow: string, end: 1 | 2, text = 'key'): MadeKal {
  const diagram = classDiagramOf('class A', 'class B', `A ${arrow} B`);
  const link: Link = diagram.getLinks()[0]!;
  const entity = end === 1 ? link.getEntity1() : link.getEntity2();
  const moves: [number, number][] = [];
  const line = { moveStartPoint: (dx: number, dy: number) => void moves.push([dx, dy]) };
  const ctx = { diagramType: 'CLASS' as const, skinParam: diagram.getSkinParam(), stringBounder: BOUNDER };
  return { kal: new Kal(line, text, { entity, link }, ctx), entity, moves };
}

describe('new Kal (Kal.java:87-126)', () => {
  it.each([
    ['->', 1, Direction.RIGHT],
    ['->', 2, Direction.LEFT],
    ['-->', 1, Direction.DOWN],
    ['-->', 2, Direction.UP],
  ] as const)('%s, end %i: sits %s and reserves its margin there', (arrow, end, position) => {
    const { kal, entity } = kalOf(arrow, end);
    const width = kal.getDimension().getWidth();
    const height = kal.getDimension().getHeight();
    const margins = entity.getMargins();
    expect(kal.getPosition()).toBe(position);
    expect(entity.getKals(position)).toEqual([kal]);
    expect([margins.getX1(), margins.getX2(), margins.getY1(), margins.getY2()]).toEqual([
      position === Direction.LEFT ? width : 0,
      position === Direction.RIGHT ? width : 0,
      position === Direction.UP ? height : 0,
      position === Direction.DOWN ? height : 0,
    ]);
    const { [position]: decoration } = {
      RIGHT: [width, 0],
      LEFT: [-width, 0],
      DOWN: [0, height],
      UP: [0, -height],
    };
    const translate = kal.getTranslateForDecoration();
    expect([translate.getDx(), translate.getDy()]).toEqual(decoration);
  });

  it('refuses an entity on neither end of the link', () => {
    const { entity } = kalOf('-->', 1);
    const diagram = classDiagramOf('class A', 'class B', 'A --> B');
    const ctx = { diagramType: 'CLASS' as const, skinParam: diagram.getSkinParam(), stringBounder: BOUNDER };
    const line = { moveStartPoint: () => undefined };
    expect(() => new Kal(line, 'key', { entity, link: diagram.getLinks()[0]! }, ctx)).toThrow(/^IllegalState/);
  });
});

describe('Kal#getX1, getX2, overlapx, moveX (Kal.java:149-209)', () => {
  it('keeps 5 on each side of the box, centred under the line end', () => {
    const { kal } = kalOf('-->', 1);
    kal.setTranslate(new UTranslate(100, 50));
    const width = kal.getDimension().getWidth();
    expect([kal.getX1(), kal.getX2()]).toEqual([100 - width / 2 - 5, 100 + width / 2 + 5]);
  });

  it('moves the line start with the box of entity1, and never the end of entity2', () => {
    const tail = kalOf('-->', 1);
    tail.kal.moveX(7);
    tail.kal.moveX(0);
    expect(tail.moves).toEqual([[7, 0]]);
    const head = kalOf('-->', 2);
    head.kal.moveX(7);
    expect(head.moves).toEqual([]);
  });

  it('measures the overlap of two boxes on one side only', () => {
    const [one, two] = [kalOf('-->', 1).kal, kalOf('-->', 1).kal];
    const width = one.getX2() - one.getX1();
    one.setTranslate(new UTranslate(0, 0));
    const at = (x: number): number => {
      two.setTranslate(new UTranslate(x, 0));
      return one.overlapx(two);
    };
    expect(at(4)).toBeCloseTo(width - 4, 9);
    expect(at(-4)).toBeCloseTo(4 - width, 9);
    expect(at(width * 2)).toBe(0);
    expect(() => one.overlapx(kalOf('->', 1).kal)).toThrow(/^IllegalArgument/);
  });

  it('measures a box inside a wider one from either side (:195-198)', () => {
    const [narrow, wide] = [kalOf('-->', 1).kal, kalOf('-->', 1, 'a much wider key').kal];
    narrow.setTranslate(new UTranslate(3, 0));
    wide.setTranslate(new UTranslate(0, 0));
    // The wide box starts and ends outside the narrow one: its right edge less the narrow one's left.
    expect(narrow.overlapx(wide)).toBe(wide.getX2() - narrow.getX1());
    // Seen from the wide box, the narrow one starts inside it.
    expect(wide.overlapx(narrow)).toBe(wide.getX2() - narrow.getX1());
  });
});

describe('the lines of a qualified association (SvekEdge.java:563-591, 1066-1070, 1100-1109)', () => {
  it.each([
    'p_kal_ends',
    'p_kal_order',
    'p_qualifier',
    'p_qualifier_tag',
    'p_stereostyle_qualified',
    'p_link_dark',
    'mucoti-34-seve858',
    // Three DOWN boxes on one class, spread by the walk and again by the draw.
    'rilali-81-gifu188',
    // Seven boxes whose first pass stalls on 2.84e-14 pushes: the second starts from what it left.
    'ririlu-13-zipi740',
  ])('%s: every line equals the jar', (name) => {
    const { lines, jarLines } = oracleOf(name);
    expect(jarLines.length).toBeGreaterThan(0);
    expect(classCoreDotOf(...lines).drawLines()).toEqual(jarLines);
  });

  it('a second draw starts from the ends the first one moved (SvekEdge.java:1377-1380)', () => {
    const { result, drawFirstPass } = classCoreDotOf(...oracleOf('rilali-81-gifu188').lines);
    const moves = (): readonly number[][] =>
      result
        .getDotStringFactory()
        .getBibliotekon()
        .allLines()
        .map((l) => l.getStartMoves().map((move) => Number(move.x.toFixed(4)) + 0));
    expect(moves()).toEqual([[], [], []]);
    drawFirstPass();
    const walked = moves();
    drawFirstPass();
    // The walk spreads the boxes, once per line; the draw finds them apart and moves nothing (up to float dust).
    expect(walked).toEqual([[-52.9975], [0], [52.9975]]);
    expect(moves()).toEqual(walked);
  });
});
