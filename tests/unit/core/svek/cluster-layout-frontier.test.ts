/**
 * `cluster-layout-frontier.ts#manageEntryExitPoint` (`Cluster.java:442-465`): NORMAL nodes and boxed children are the
 * insides, every other node a border point at its centre, a child with no box skipped (`:451-455`); the box widens
 * to the title plus 10 (`:459-460`) and the title is centred on it at `IEntityImage.MARGIN` (`:462-464`).
 */
import { describe, expect, it } from 'vitest';

import { EntityPosition } from '../../../../src/core/abel/EntityPosition.js';
import { Rankdir } from '../../../../src/core/klimt/geom/Rankdir.js';
import {
  manageEntryExitPoint,
  type FrontierInput,
  type FrontierNode,
} from '../../../../src/core/svek/cluster-layout-frontier.js';
import type { ClusterRectangleArea } from '../../../../src/core/svek/cluster-layout.js';
import {
  ensureMinWidth,
  frontierCalculator,
  type RectangleArea,
} from '../../../../src/core/svek/FrontierCalculator.js';
import { ENTITY_IMAGE_MARGIN } from '../../../../src/core/svek/IEntityImage.js';

const BOX: ClusterRectangleArea = { x: 10, y: 20, width: 100, height: 80 };
const INITIAL: RectangleArea = { minX: 10, minY: 20, maxX: 110, maxY: 100 };
const NORMAL_AREA: RectangleArea = { minX: 30, minY: 40, maxX: 60, maxY: 70 };
const POINT_AREA: RectangleArea = { minX: 100, minY: 50, maxX: 120, maxY: 60 };
const CHILD: ClusterRectangleArea = { x: 70, y: 40, width: 20, height: 30 };
const WIDTH_TITLE = 24;

function node(position: EntityPosition, area: RectangleArea): FrontierNode {
  return { getEntityPosition: () => position, getRectangleArea: () => area };
}

function input(overrides: Partial<FrontierInput> = {}): FrontierInput {
  return {
    box: BOX,
    nodes: [],
    children: [],
    rankdir: Rankdir.TOP_TO_BOTTOM,
    titleAndAttributeWidth: 0,
    titleAndAttributeHeight: 0,
    widthTitle: WIDTH_TITLE,
    ...overrides,
  };
}

function boxOf(r: RectangleArea): ClusterRectangleArea {
  return { x: r.minX, y: r.minY, width: r.maxX - r.minX, height: r.maxY - r.minY };
}

describe('manageEntryExitPoint', () => {
  it('splits NORMAL nodes into insides and other nodes into centre points, with boxed children as insides', () => {
    const out = manageEntryExitPoint(
      input({
        nodes: [node(EntityPosition.NORMAL, NORMAL_AREA), node(EntityPosition.EXIT_POINT, POINT_AREA)],
        children: [CHILD, undefined],
      }),
    );
    const childArea: RectangleArea = { minX: 70, minY: 40, maxX: 90, maxY: 70 };
    const expected = frontierCalculator(INITIAL, [NORMAL_AREA, childArea], [{ x: 110, y: 55 }], 'TB');
    expect(out.box).toEqual(boxOf(expected));
  });

  it('centres the title on the box at the entity margin', () => {
    const { box, xyTitle } = manageEntryExitPoint(input({ nodes: [node(EntityPosition.NORMAL, NORMAL_AREA)] }));
    expect(xyTitle).toEqual({ x: box.x + (box.width - WIDTH_TITLE) / 2, y: box.y + ENTITY_IMAGE_MARGIN });
  });

  it('widens the box to the title and attributes plus 10 only when both their sizes are positive', () => {
    const nodes = [node(EntityPosition.NORMAL, NORMAL_AREA)];
    const core = frontierCalculator(INITIAL, [NORMAL_AREA], [], 'TB');
    const wide = manageEntryExitPoint(input({ nodes, titleAndAttributeWidth: 90, titleAndAttributeHeight: 15 }));
    expect(wide.box).toEqual(boxOf(ensureMinWidth(core, INITIAL, 100)));
    expect(wide.box.width).toBe(100);
    const noHeight = manageEntryExitPoint(input({ nodes, titleAndAttributeWidth: 90, titleAndAttributeHeight: 0 }));
    expect(noHeight.box).toEqual(boxOf(core));
  });

  it('passes a left-to-right rankdir to the frontier as LR', () => {
    const nodes = [node(EntityPosition.EXIT_POINT, POINT_AREA)];
    const out = manageEntryExitPoint(input({ nodes, rankdir: Rankdir.LEFT_TO_RIGHT }));
    expect(out.box).toEqual(boxOf(frontierCalculator(INITIAL, [], [{ x: 110, y: 55 }], 'LR')));
    expect(out.box).not.toEqual(manageEntryExitPoint(input({ nodes })).box);
  });
});
