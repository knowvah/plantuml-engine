/**
 * sdc T3: the cluster stack of one svek pass, and the four `ColorSequence` values each cluster consumes.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterManager.java:40-74
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:161-180, 258-264
 */
import { Rankdir } from '../../../../src/core/klimt/geom/Rankdir.js';
import { describe, it, expect } from 'vitest';
import { IllegalStateException } from '../../../../src/core/real/AbstractReal.js';
import { Bibliotekon } from '../../../../src/core/svek/Bibliotekon.js';
import { ClusterManager } from '../../../../src/core/svek/ClusterManager.js';
import {
  ClusterLayout,
  type ClusterLayoutDiagram,
  type ClusterLayoutNode,
} from '../../../../src/core/svek/cluster-layout.js';
import type { ClusterHeaderResult } from '../../../../src/core/svek/ClusterHeader.js';
import { EntityPosition } from '../../../../src/core/abel/EntityPosition.js';
import { TextBlockUtils } from '../../../../src/core/klimt/shape/TextBlockUtils.js';
import { Pragma } from '../../../../src/core/skin/Pragma.js';
import type { StyleBuilder } from '../../../../src/core/style/StyleBuilder.js';
import { makeWorld, makeGroup } from '../abel/helpers.js';

const HEADER: ClusterHeaderResult = {
  titleAndAttributeWidth: 30,
  titleAndAttributeHeight: 12,
  title: TextBlockUtils.EMPTY_TEXT_BLOCK,
  stereo: TextBlockUtils.EMPTY_TEXT_BLOCK,
};

function diagram(swimlanes: boolean): ClusterLayoutDiagram {
  return {
    getDiagramType: () => 'ACTIVITY',
    getPragma: () => Pragma.createEmpty(),
    getSkinParam: () => ({
      // No test here reads a group style: `isLabel` answers from the header height first.
      getCurrentStyleBuilder: (): StyleBuilder => {
        throw new Error('the cluster reads no style in these tests');
      },
      swimlanes: () => swimlanes,
      getRankdir: () => Rankdir.TOP_TO_BOTTOM,
    }),
  };
}

function setup(swimlanes = false) {
  const world = makeWorld();
  const bib = new Bibliotekon([]);
  const root = ClusterLayout.root(undefined, diagram(swimlanes), bib.getColorSequence(), world.root);
  return { world, bib, root, manager: new ClusterManager(bib, root) };
}

describe('ClusterManager (ClusterManager.java:40-74)', () => {
  it('the root cluster consumes the first four colours, each opened cluster the next four', () => {
    const { world, bib, root, manager } = setup();
    expect([root.getColor(), root.getTitleColor(), root.getColorNoteTop(), root.getColorNoteBottom()]).toEqual([
      2, 3, 4, 5,
    ]);
    const g = makeGroup(world, 'g');
    manager.openCluster(g, HEADER);
    const child = manager.getCurrent();
    expect([child.getColor(), child.getTitleColor(), child.getColorNoteTop(), child.getColorNoteBottom()]).toEqual([
      6, 7, 8, 9,
    ]);
    expect(child.getClusterId()).toBe('cluster6');
    expect(child.getParentCluster()).toBe(root);
    expect(root.getChildren()).toEqual([child]);
    expect(bib.allCluster()).toEqual([child]);
    expect(bib.getCluster(g)).toBe(child);
    expect(bib.getCluster(world.root)).toBeUndefined();
    expect(manager.getBibliotekon()).toBe(bib);
  });

  it('closeCluster returns to the parent and throws at the root', () => {
    const { world, root, manager } = setup();
    const g = makeGroup(world, 'g');
    const h = makeGroup(world, 'h', undefined, g.getQuark());
    manager.openCluster(g, HEADER);
    const cg = manager.getCurrent();
    manager.openCluster(h, HEADER);
    expect(manager.getCurrent().getParentCluster()).toBe(cg);
    manager.closeCluster();
    expect(manager.getCurrent()).toBe(cg);
    manager.closeCluster();
    expect(manager.getCurrent()).toBe(root);
    expect(() => manager.closeCluster()).toThrow(IllegalStateException);
  });

  it('addNode puts the node in the current cluster and tells the node', () => {
    const { world, manager } = setup();
    const seen: ClusterLayout[] = [];
    const node: ClusterLayoutNode = {
      getUid: () => 'n1',
      getEntityPosition: () => EntityPosition.NORMAL,
      setCluster: (c) => seen.push(c),
      getRectangleArea: () => ({ minX: 0, minY: 0, maxX: 0, maxY: 0 }),
    };
    manager.openCluster(makeGroup(world, 'g'), HEADER);
    manager.addNode(node);
    expect(manager.getCurrent().getNodes()).toEqual([node]);
    expect(seen).toEqual([manager.getCurrent()]);
  });
});

describe('ClusterLayout (Cluster.java:140-152, 274-297, 707-739)', () => {
  it('moveDelta shifts the solved box, title and note positions', () => {
    const { world, manager } = setup();
    manager.openCluster(makeGroup(world, 'g'), HEADER);
    const c = manager.getCurrent();
    expect(c.getRectangleArea()).toBeUndefined();
    c.setPosition(10, 20, 100, 50);
    c.setTitlePosition({ x: 15, y: 22 });
    c.setNoteTopPosition({ x: 1, y: 2 });
    c.setNoteBottomPosition({ x: 3, y: 4 });
    c.moveDelta(5, -2);
    expect(c.getRectangleArea()).toEqual({ x: 15, y: 18, width: 100, height: 50 });
    expect(c.getTitlePosition()).toEqual({ x: 20, y: 20 });
  });

  it('min/max swimlane points exist only on a swimlane activity diagram', () => {
    const plain = setup(false);
    plain.manager.openCluster(makeGroup(plain.world, 'g'), HEADER);
    expect(plain.manager.getCurrent().getMinPoint('ACTIVITY')).toBeUndefined();
    const lanes = setup(true);
    lanes.manager.openCluster(makeGroup(lanes.world, 'g'), HEADER);
    expect(lanes.manager.getCurrent().getMinPoint('ACTIVITY')).toBe('minPoint6');
    expect(lanes.manager.getCurrent().getMaxPoint('ACTIVITY')).toBe('maxPoint6');
    expect(lanes.manager.getCurrent().getMaxPoint('CLASS')).toBeUndefined();
  });

  it('the root cluster has no header', () => {
    const { root } = setup();
    expect(() => root.getClusterHeader()).toThrow(IllegalStateException);
    expect(root.getGroups()).toEqual([root.getGroup()]);
    expect(root.getLocation()).toBeUndefined();
  });

  it('a cluster with a title height is a label; its height is the header height', () => {
    const { world, manager } = setup();
    manager.openCluster(makeGroup(world, 'g'), HEADER);
    expect(manager.getCurrent().getTitleAndAttributeHeight()).toBe(12);
    expect(manager.getCurrent().isLabel()).toBe(true);
    expect(manager.getCurrent().getClusterHeader()).toBe(HEADER);
  });
});
