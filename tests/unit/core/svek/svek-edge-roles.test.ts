/**
 * csd T3: role labels in the core driver. `RoleLabels#create`, the room `SvekEdge#reserveRoomForRoles` keeps around
 * the two ends, and the role drawn beside its quantifier. Expected values are the jar's (`tests/fixtures/class-svek`,
 * rendered by `scripts/oracle-render.sh`).
 */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { DotPath } from '../../../../src/core/klimt/shape/DotPath.js';
import { DeterministicMeasurer } from '../../../../src/core/measurer-deterministic.js';
import { MeasurerStringBounder } from '../../../../src/core/measurer-bounder.js';
import { labelFontOf } from '../../../../src/core/svek/svek-edge-texts.js';
import { create } from '../../../../src/core/svek/RoleLabels.js';
import { classCoreDotOf, classDiagramOf, linkGroups } from '../../../helpers/class-core-dot.js';

const FIXTURES = join(import.meta.dirname, '../../../fixtures/class-svek');
const BOUNDER = new MeasurerStringBounder(new DeterministicMeasurer());

function fixture(slug: string): { lines: string[]; jarLines: string[] } {
  const lines = readFileSync(join(FIXTURES, `${slug}.puml`), 'utf8')
    .trim()
    .split('\n')
    .slice(1, -1);
  return { lines, jarLines: linkGroups(readFileSync(join(FIXTURES, `${slug}.svg`), 'utf8')) };
}

describe('RoleLabels#create (RoleLabels.java:77-100)', () => {
  function sizeOf(role: string, ...skin: string[]): [number, number] {
    const diagram = classDiagramOf(...skin, 'class A', 'class B', 'A --> B');
    const skinParam = diagram.getSkinParam();
    const font = labelFontOf(diagram.getLinks()[0]!, 'CLASS', skinParam);
    const dim = create(role, font, skinParam).calculateDimension(BOUNDER);
    return [dim.getWidth(), dim.getHeight()];
  }

  // withMargin(icon, 0, 1, 2, 0) of the (size + 1) square: 12 x 13.
  it.each(['+', '-', '#', '~', '*'])(
    'merges the 12-wide icon of a leading %s left of the trimmed text',
    (character) => {
      const [plainWidth, plainHeight] = sizeOf('owner');
      expect(sizeOf(`${character}owner`)).toEqual([plainWidth + 12, Math.max(plainHeight, 13)]);
      expect(sizeOf(`${character}  owner`)).toEqual([plainWidth + 12, Math.max(plainHeight, 13)]);
    },
  );

  it('keeps a doubled character as text (getVisibilityModifier: s[1] == c)', () => {
    expect(sizeOf('++x')).toEqual(sizeOf('++x', 'skinparam classAttributeIconSize 0'));
  });

  it('keeps the character as text under classAttributeIconSize 0', () => {
    expect(sizeOf('+owner', 'skinparam classAttributeIconSize 0')[0]).toBeGreaterThan(sizeOf('owner')[0]);
  });
});

describe('SvekEdge#reserveRoomForRoles (SvekEdge.java:367-386)', () => {
  it('shields both nodes by the role width rounded up, plus 2', () => {
    const { graph } = classCoreDotOf(...fixture('roles').lines);
    // The shield cells of the three nodes in the jar's svek-1.dot of this fixture.
    expect(graph.nodes.map((n) => n.shieldMargins)).toEqual([
      { x1: 50, x2: 50, y1: 0, y2: 0 },
      { x1: 34, x2: 34, y1: 0, y2: 0 },
      { x1: 40, x2: 40, y1: 0, y2: 0 },
    ]);
  });
});

describe('DotPath#sample (DotPath.java:134-155)', () => {
  it('keeps a flat segment whose control points are within 4 as they stand', () => {
    const path = new DotPath().addCurve({ x: 0, y: 0 }, { x: 1, y: 0 }, { x: 4, y: 0 }, { x: 6, y: 0 });
    expect(path.sample()).toEqual([
      { x: 1, y: 0 },
      { x: 4, y: 0 },
    ]);
  });

  it('halves a longer segment until its control points are', () => {
    const path = new DotPath().addCurve({ x: 0, y: 0 }, { x: 4, y: 0 }, { x: 12, y: 0 }, { x: 16, y: 0 });
    expect(path.sample().map((p) => p.x)).toEqual([2, 5, 11, 14]);
  });
});

describe('the role beside its quantifier (SvekEdge.java:1005-1035, 1080-1098)', () => {
  it.each(['roles', 'roles-long'])('%s: every line equals the jar', (slug) => {
    const { lines, jarLines } = fixture(slug);
    const { drawLines } = classCoreDotOf(...lines);
    expect(jarLines.length).toBeGreaterThan(1);
    expect(drawLines()).toEqual(jarLines);
  });
});
