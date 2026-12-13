/**
 * sdc T3: what one svek pass lays out.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/dot/DotData.java:54-182
 */
import { describe, it, expect } from 'vitest';
import { DotData } from '../../../../src/core/dot/DotData.js';
import type { EntityFactory } from '../../../../src/core/abel/EntityFactory.js';
import type { Entity } from '../../../../src/core/abel/Entity.js';
import type { ISkinParam } from '../../../../src/core/abel/ISkinParam.js';
import { Link } from '../../../../src/core/abel/Link.js';
import { LinkArg } from '../../../../src/core/abel/LinkArg.js';
import { LinkType } from '../../../../src/core/decoration/LinkType.js';
import { LinkDecor } from '../../../../src/core/decoration/LinkDecor.js';
import { PortionShower } from '../../../../src/core/cucadiagram/PortionShower.js';
import { makeWorld, makeLeaf, makeGroup, type World } from '../abel/helpers.js';

function factory(world: World, groups: readonly Entity[], values: Record<string, string> = {}): EntityFactory {
  const skinParam = { getValue: (key: string) => values[key] ?? null } as unknown as ISkinParam;
  return {
    getRootGroup: () => world.root,
    groups: () => groups,
    isHideEmptyDescriptionForState: () => true,
    getDiagramType: () => 'ACTIVITY',
    getSkinParam: () => skinParam,
  };
}

const HIERARCHY = { getChildrenGroups: () => [], isEmpty: () => true };

/** A pass over the factory's root group (`world.root`), with the shared hierarchy, every portion shown. */
function dotDataOf(entityFactory: EntityFactory, links: readonly Link[], leafs: readonly Entity[]): DotData {
  return new DotData({
    entityFactory,
    topParent: entityFactory.getRootGroup(),
    links,
    leafs,
    groupHierarchy: HIERARCHY,
    portionShower: PortionShower.ALL,
  });
}

function link(world: World, e1: Entity, e2: Entity, decor2: LinkDecor = LinkDecor.NONE): Link {
  return new Link(
    undefined,
    world.diagram,
    { mock: 'sb' },
    e1,
    e2,
    new LinkType(LinkDecor.NONE, decor2),
    LinkArg.noDisplay(2),
  );
}

describe('DotData#isDegeneratedWithFewEntities (DotData.java:69-71)', () => {
  it('is true for no group, no link and exactly nb leaves', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const data = dotDataOf(factory(world, []), [], [a]);
    expect(data.isDegeneratedWithFewEntities(1)).toBe(true);
    expect(data.isDegeneratedWithFewEntities(0)).toBe(false);
  });

  it('is false once the diagram has a group or the pass a link', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const b = makeLeaf(world, 'b');
    const g = makeGroup(world, 'g');
    expect(dotDataOf(factory(world, [g]), [], [a]).isDegeneratedWithFewEntities(1)).toBe(false);
    const ab = link(world, a, b);
    expect(dotDataOf(factory(world, []), [ab], [a, b]).isDegeneratedWithFewEntities(2)).toBe(false);
  });
});

describe('DotData getters (DotData.java:65-120, 164-180)', () => {
  it('reads the entity factory, the pass inputs and the hierarchy', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const b = makeLeaf(world, 'b');
    const c = makeLeaf(world, 'c');
    const ab = link(world, a, b);
    const bc = link(world, b, c);
    const f = factory(world, []);
    const data = dotDataOf(f, [ab, bc], [a, b, c]);
    expect(data.getRootGroup()).toBe(world.root);
    expect(data.getTopParent()).toBe(world.root);
    expect(data.geDiagramType()).toBe('ACTIVITY');
    expect(data.isHideEmptyDescriptionForState()).toBe(true);
    expect(data.getSkinParam()).toBe(f.getSkinParam());
    expect(data.getGroupHierarchy()).toBe(HIERARCHY);
    expect(data.getPortionShower()).toBe(PortionShower.ALL);
    expect(data.isEmpty(world.root)).toBe(true);
    expect(data.getLinks()).toEqual([ab, bc]);
    expect(data.getLeafs()).toEqual([a, b, c]);
    expect(data.getLinksOfThisLeaf(b)).toEqual([ab, bc]);
    expect(data.getLinksOfThisLeaf(c)).toEqual([bc]);
    expect(data.getLeaf(b.getUid())).toBe(b);
    expect(data.getLeaf('nope')).toBeUndefined();
  });
});

describe('DotData#removeIrrelevantSametail (DotData.java:122-162)', () => {
  it('gives an extends-like link its tail and drops tails shared by fewer than groupInheritance links', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const b = makeLeaf(world, 'b');
    const c = makeLeaf(world, 'c');
    const ext = link(world, a, b, LinkDecor.EXTENDS);
    const plain = link(world, a, c);
    plain.setSametail('kept-by-nobody');
    dotDataOf(factory(world, []), [ext, plain], [a, b, c]).removeIrrelevantSametail();
    expect(ext.getSametail()).toBeUndefined();
    expect(plain.getSametail()).toBeUndefined();
  });

  it('a tail shared by groupInheritance links gives its leaf the neighborhood of the sametail and the rest', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const b = makeLeaf(world, 'b');
    const c = makeLeaf(world, 'c');
    const d = makeLeaf(world, 'd');
    const extB = link(world, a, b, LinkDecor.EXTENDS);
    const extC = link(world, a, c, LinkDecor.EXTENDS);
    const plain = link(world, a, d);
    const data = dotDataOf(factory(world, [], { groupinheritance: '2' }), [extB, extC, plain], [a, b, c, d]);
    data.removeIrrelevantSametail();
    const neighborhood = a.getNeighborhood()!;
    expect(neighborhood.getLeaf()).toBe(a);
    expect(neighborhood.getSametailLinks()).toEqual([extB, extC]);
    expect(neighborhood.getAllButSametails()).toEqual([plain]);
    expect(extB.getSametail()).toBe(a.getUid());
    expect(b.getNeighborhood()).toBeUndefined();
  });

  it('a sametail that is not a leaf throws where upstream dereferences null', () => {
    const world = makeWorld();
    const g = makeGroup(world, 'g');
    const b = makeLeaf(world, 'b');
    const c = makeLeaf(world, 'c');
    const links = [link(world, g, b, LinkDecor.EXTENDS), link(world, g, c, LinkDecor.EXTENDS)];
    const data = dotDataOf(factory(world, [g], { groupinheritance: '2' }), links, [b, c]);
    expect(() => data.removeIrrelevantSametail()).toThrow(/^NullPointerException/);
  });

  it('a groupinheritance of 1 or a non-number means none', () => {
    const world = makeWorld();
    const a = makeLeaf(world, 'a');
    const b = makeLeaf(world, 'b');
    const c = makeLeaf(world, 'c');
    for (const value of ['1', 'x']) {
      const links = [link(world, a, b, LinkDecor.EXTENDS), link(world, a, c, LinkDecor.EXTENDS)];
      dotDataOf(factory(world, [], { groupinheritance: value }), links, [a, b, c]).removeIrrelevantSametail();
      expect(links.map((l) => l.getSametail())).toEqual([undefined, undefined]);
    }
  });
});
