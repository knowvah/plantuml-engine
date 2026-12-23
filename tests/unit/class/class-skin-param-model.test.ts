/**
 * What the class commands put on the core skin param, which the svek driver reads: the direction
 * (`CommandRankDir.java#executeArg`, `SkinParam.java:1046-1048`) and the block's sprites (`SkinParam.java:819-836`).
 */
import { describe, expect, it } from 'vitest';
import { Rankdir } from '../../../src/core/klimt/geom/Rankdir.js';
import type { ClassDiagramAST } from '../../../src/diagrams/class/ast.js';
import type { ClassDiagram } from '../../../src/diagrams/class/ClassDiagram.js';
import { classDiagramOf } from '../../helpers/class-core-dot.js';
import { parseClassLines } from '../../helpers/class-parse.js';

const rankdirOf = (...lines: string[]) =>
  classDiagramOf(...lines, 'class A')
    .getSkinParam()
    .getRankdir();

describe('class direction', () => {
  it.each([
    [[], Rankdir.TOP_TO_BOTTOM],
    [['left to right direction'], Rankdir.LEFT_TO_RIGHT],
    [['left to right direction', 'top to bottom direction'], Rankdir.TOP_TO_BOTTOM],
    [['top to bottom direction', 'left to right direction'], Rankdir.LEFT_TO_RIGHT],
  ])('%j sets %s, the last line winning', (lines, expected) => {
    expect(rankdirOf(...lines)).toBe(expected);
  });

  it('undoes the direction class lays out with', () => {
    expect(parseClassLines('left to right direction', 'top to bottom direction', 'class A').rankdir).toBeUndefined();
  });
});

it('refuses a direction line with a tail, which CommandRankDir does not match', () => {
  expect(() => parseClassLines('left to right direction please', 'class A')).toThrow('Syntax Error?');
});

describe('class sprites', () => {
  it('hands the block sprites to the skin param', () => {
    const diagram = classDiagramOf('sprite $dot [2x2/16] {', 'F0', '0F', '}', 'class A');
    expect(diagram.getSkinParam().getSprite('dot')).not.toBeNull();
    expect(diagram.getSkinParam().getSprite('other')).toBeNull();
  });

  it('starts a new page without the sprites of the page before', () => {
    const ast = parseClassLines('sprite $dot [2x2/16] {', 'F0', '0F', '}', 'class A', 'newpage', 'class B');
    const spriteOf = (page: ClassDiagramAST) =>
      (page.classifiers[0]!.entity!.getDiagram() as ClassDiagram).getSkinParam().getSprite('dot');
    expect(ast.pages!.map((page) => spriteOf(page) !== null)).toEqual([true, false]);
  });
});
