/**
 * DotData: what one `GraphvizImageBuilder` pass lays out. The root pass reads the whole diagram
 * (`CucaDiagramFileMakerSvek#getTextBlock`, upstream's `new DotData(diagram, diagram.getRootGroup(),
 * getOrderedLinks(), diagram.leafs(), diagram, diagram)`); a nested autarkic pass reads one group (`GroupMakerActivity#getImage`).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/dot/DotData.java:54-182
 */
import type { Entity } from '../abel/Entity.js';
import type { EntityFactory } from '../abel/EntityFactory.js';
import type { Link } from '../abel/Link.js';
import { isExtendsLike } from '../decoration/LinkDecor.js';
import type { GroupHierarchy } from '../cucadiagram/GroupHierarchy.js';
import type { PortionShower } from '../cucadiagram/PortionShower.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import { Neighborhood } from './Neighborhood.js';

/** `Integer.MAX_VALUE`: `groupInheritance` when the skin param sets none, or a value ≤ 1. @see SkinParam.java:1084-1087 */
const GROUP_INHERITANCE_NONE = 2147483647;
/** The skinparam key `SkinParam#groupInheritance` reads. @see SkinParam.java:1085 */
const GROUP_INHERITANCE_KEY = 'groupinheritance';
/** `SkinParam#isDigits`: only ASCII digits, at least one. @see SkinParam.java (`isDigits`) */
const DIGITS = /^[0-9]+$/;

/**
 * Upstream's six constructor arguments, in its order, as one object: the complexity hook allows five parameters
 * (`GraphvizImageBuilderInit` is the precedent). @see DotData.java:85-86
 */
export interface DotDataInit {
  readonly entityFactory: EntityFactory;
  readonly topParent: Entity;
  readonly links: readonly Link[];
  readonly leafs: readonly Entity[];
  readonly groupHierarchy: Pick<GroupHierarchy, 'getChildrenGroups' | 'isEmpty'>;
  readonly portionShower: PortionShower;
}

/** @see DotData.java:54 */
export class DotData {
  /** @see DotData.java:56-62 */
  private readonly entityFactory: EntityFactory;
  private readonly links: readonly Link[];
  private readonly leafs: readonly Entity[];
  private readonly groupHierarchy: Pick<GroupHierarchy, 'getChildrenGroups' | 'isEmpty'>;
  private readonly topParent: Entity;
  private readonly portionShower: PortionShower;

  /** @see DotData.java:85-96 */
  constructor(init: DotDataInit) {
    this.topParent = init.topParent;
    this.links = init.links;
    this.leafs = init.leafs;
    this.groupHierarchy = init.groupHierarchy;
    this.portionShower = init.portionShower;
    this.entityFactory = init.entityFactory;
  }

  /** @see DotData.java:65-67 */
  getRootGroup(): Entity {
    return this.entityFactory.getRootGroup();
  }

  /** The diagram's groups, not the pass's: a nested pass never degenerates. @see DotData.java:69-71 */
  isDegeneratedWithFewEntities(nb: number): boolean {
    return this.entityFactory.groups().length === 0 && this.getLinks().length === 0 && this.getLeafs().length === nb;
  }

  /** @see DotData.java:73-75 */
  isHideEmptyDescriptionForState(): boolean {
    return this.entityFactory.isHideEmptyDescriptionForState();
  }

  /** Upstream's spelling (`geDiagramType`). @see DotData.java:77-79 */
  geDiagramType(): DiagramType {
    return this.entityFactory.getDiagramType();
  }

  /** @see DotData.java:81-83 */
  getSkinParam(): ReturnType<EntityFactory['getSkinParam']> {
    return this.entityFactory.getSkinParam();
  }

  /** @see DotData.java:98-100 */
  getGroupHierarchy(): Pick<GroupHierarchy, 'getChildrenGroups' | 'isEmpty'> {
    return this.groupHierarchy;
  }

  /** @see DotData.java:102-104 */
  getLinks(): readonly Link[] {
    return this.links;
  }

  /** @see DotData.java:106-108 */
  getLeafs(): readonly Entity[] {
    return this.leafs;
  }

  /** @see DotData.java:110-112 */
  getTopParent(): Entity {
    return this.topParent;
  }

  /** @see DotData.java:114-116 */
  isEmpty(g: Entity): boolean {
    return this.groupHierarchy.isEmpty(g);
  }

  /** @see DotData.java:118-120 */
  getPortionShower(): PortionShower {
    return this.portionShower;
  }

  /**
   * An extends-like link shares its tail with every other extends-like link of the same entity
   * (`setSametail(entity1 uid)`); a tail shared by fewer than `groupInheritance` links is dropped again. The kept
   * tails give their leaf a `Neighborhood`; only a class image draws it, so no other leaf reads it back. A tail that
   * is not a leaf (a group) throws where upstream's `setNeighborhood` dereferences null.
   * @see DotData.java:122-162
   */
  removeIrrelevantSametail(): void {
    const sametails = this.countSametails();
    const toremove = new Set<string>();
    const limit = this.groupInheritance();
    for (const [key, value] of sametails) {
      if (value < limit) toremove.add(key);
      else this.setNeighborhoodOf(key);
    }

    this.clearSametails(toremove);
  }

  /** @see DotData.java:140-151 */
  private setNeighborhoodOf(key: string): void {
    const some = this.links.filter((link) => link.getSametail() === key);
    const leaf = this.getLeaf(key);
    if (leaf === undefined) throw new Error(`NullPointerException: no leaf for the sametail ${key}`);
    leaf.setNeighborhood(new Neighborhood(leaf, some, this.getLinksOfThisLeaf(leaf)));
  }

  /**
   * The first loop of `removeIrrelevantSametail`: set an extends-like link's sametail, then count each sametail.
   * Split out for the complexity hook (CCN 10), in upstream's order. @see DotData.java:123-134
   */
  private countSametails(): Map<string, number> {
    const sametails = new Map<string, number>();
    for (const link of this.links) {
      if (isExtendsLike(link.getType().getDecor2())) link.setSametail(link.getEntity1().getUid());

      const sametail = link.getSametail();
      if (sametail === undefined) continue;

      sametails.set(sametail, (sametails.get(sametail) ?? 0) + 1);
    }
    return sametails;
  }

  /** The last loop of `removeIrrelevantSametail`: drop each sametail shared too rarely. @see DotData.java:153-161 */
  private clearSametails(toremove: ReadonlySet<string>): void {
    for (const link of this.links) {
      const sametail = link.getSametail();
      if (sametail === undefined) continue;

      if (toremove.has(sametail)) link.setSametail(undefined);
    }
  }

  /** `getSkinParam().groupInheritance()`: `getAsInt("groupinheritance", MAX_VALUE)`, ≤ 1 read as `MAX_VALUE`. @see SkinParam.java:1084-1087, 1186-1192 */
  private groupInheritance(): number {
    const value = this.getSkinParam().getValue(GROUP_INHERITANCE_KEY);
    const parsed = value !== null && DIGITS.test(value) ? Number.parseInt(value, 10) : GROUP_INHERITANCE_NONE;
    return parsed <= 1 ? GROUP_INHERITANCE_NONE : parsed;
  }

  /** @see DotData.java:164-171 */
  getLinksOfThisLeaf(leaf: Entity): Link[] {
    return this.links.filter((link) => link.contains(leaf));
  }

  /** @see DotData.java:173-180 */
  getLeaf(key: string): Entity | undefined {
    return this.leafs.find((entity) => entity.getUid() === key);
  }
}
