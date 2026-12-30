/**
 * GroupMakerState: the image of an autarkic state group. It builds the group's own svek pass (its leaves, the links
 * wholly inside it, its sub-groups other than concurrent regions) with its own `Bibliotekon`, `ClusterManager` and
 * `DotStringFactory`, solves it, and wraps the result: an `InnerStateAutonom` around the pass, or around a
 * `ConcurrentStates` of the pass and each concurrent region's own image. A concurrent region (`CONCURRENT_STATE`)
 * answers its bare pass.
 *
 * The nested pass calls `buildImage` with an empty `dotStrings[]`, so its DOT has no `nodesep` or `ranksep`, and its
 * layout happens inside `simplify`, before the parent's.
 *
 * Port-only: the measuring seams are a constructor argument (`SvekDriverSeams`), and every nested builder takes the
 * engine's leaf-image and extent seams (ssd D2, D4).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GroupMakerState.java:56-173
 */
import type { Entity } from '../abel/Entity.js';
import { isPureInnerLink12 } from '../abel/EntityUtils.js';
import { GroupType } from '../abel/GroupType.js';
import { LeafType } from '../abel/LeafType.js';
import type { Link } from '../abel/Link.js';
import type { GroupHierarchy } from '../cucadiagram/GroupHierarchy.js';
import { PortionShower } from '../cucadiagram/PortionShower.js';
import { DotData } from '../dot/DotData.js';
import {
  IllegalArgumentException,
  IllegalStateException,
  UnsupportedOperationException,
} from '../real/AbstractReal.js';
import { Bibliotekon } from './Bibliotekon.js';
import { ClusterLayout } from './cluster-layout.js';
import { ClusterManager } from './ClusterManager.js';
import { ConcurrentStates } from './ConcurrentStates.js';
import { DotMode } from './DotMode.js';
import { DotStringFactory } from './DotStringFactory.js';
import { EntityImageDegenerated } from './EntityImageDegenerated.js';
import type { EntityImageSimpleEmpty } from './EntityImageSimpleEmpty.js';
import { GraphvizImageBuilder, isOverrideImage, type GraphvizImage } from './GraphvizImageBuilder.js';
import { EntityImageState } from './image/EntityImageState.js';
import { InnerStateAutonom } from './InnerStateAutonom.js';
import { engineSeamsOf, type SvekDiagram, type SvekDriverSeams } from './svek-driver-seams.js';
import type { SvekNodeImage } from './SvekNode.js';
import type { SvekResult } from './SvekResult.js';

/** A nested pass's image: its `SvekResult`, or `EntityImageSimpleEmpty` for an empty pass. */
type PassImage = SvekResult | EntityImageSimpleEmpty;

/** What `getImage` answers. */
export type GroupMakerStateImage = InnerStateAutonom | EntityImageState | PassImage;

/**
 * A nested pass's image as an `IEntityImage`. `EntityImageDegenerated` (one root leaf alone) is never built for a
 * state pass (`GraphvizImageBuilder.java:214`), and core's lacks the `IEntityImage` members.
 */
function asEntityImage(image: GraphvizImage): PassImage {
  if (image instanceof EntityImageDegenerated) throw new IllegalStateException('a degenerated state pass');
  return image;
}

/**
 * A concurrent region's image: overridden earlier in `simplify`, it carries its bare pass (`getImage`'s
 * CONCURRENT_STATE arm). `GroupMakerState.java:129` passes `getSvekImage()` through unchecked; core's `IEntityImage`
 * is a brand, so it is narrowed to the images an override stores (`GraphvizImageBuilder.ts#isOverrideImage`).
 */
function regionImageOf(region: Entity): SvekNodeImage {
  const image = region.getSvekImage();
  if (image === undefined || !isOverrideImage(image))
    throw new IllegalStateException(`the concurrent region ${region.getName()} has no pass`);
  return image;
}

/** `filter(leafs)`: every leaf but the concurrent regions. @see GroupMakerState.java:156-163 */
function filter(leafs: readonly Entity[]): Entity[] {
  return leafs.filter((leaf) => leaf.getLeafType() !== LeafType.STATE_CONCURRENT);
}

/** `InnerGroupHierarchy#filter`: every group but the concurrent regions. @see GroupMakerState.java:76-83 */
function filterGroups(groups: readonly Entity[]): Entity[] {
  return groups.filter((g) => g.getGroupType() !== GroupType.CONCURRENT_STATE);
}

/** @see GroupMakerState.java:56 */
export class GroupMakerState {
  private readonly diagram: SvekDiagram;
  private readonly group: Entity;
  private readonly seams: SvekDriverSeams;
  private readonly dotMode: DotMode;

  /** @see GroupMakerState.java:91-99 */
  constructor(diagram: SvekDiagram, group: Entity, seams: SvekDriverSeams, dotMode: DotMode = DotMode.NORMAL) {
    this.diagram = diagram;
    this.seams = seams;
    this.group = group;
    this.dotMode = dotMode;
    if (group.isGroup() === false) throw new IllegalArgumentException(`GroupMakerState of the leaf ${group.getName()}`);
  }

  /** `InnerGroupHierarchy`; its `getRootGroup` is never read. @see GroupMakerState.java:63-89 */
  private innerGroupHierarchy(): Pick<GroupHierarchy, 'getChildrenGroups' | 'isEmpty'> {
    const { diagram, group } = this;
    return {
      getChildrenGroups(parent: Entity): readonly Entity[] {
        if (parent.isRoot()) return filterGroups(diagram.getChildrenGroups(group));

        return filterGroups(diagram.getChildrenGroups(parent));
      },
      isEmpty(g: Entity): boolean {
        return diagram.isEmpty(g);
      },
    };
  }

  /** @see GroupMakerState.java:101-108 */
  private getPureInnerLinks(): Link[] {
    const result: Link[] = [];
    for (const link of this.diagram.getLinks()) if (isPureInnerLink12(this.group, link)) result.push(link);

    return result;
  }

  /** @see GroupMakerState.java:110-138 */
  getImage(): GroupMakerStateImage {
    const { group, diagram } = this;
    const skinParam = diagram.getSkinParam();

    if (group.countChildren() === 0 && group.groups().length === 0) return new EntityImageState(group, skinParam);

    if (group.getGroupType() === GroupType.CONCURRENT_STATE) return this.buildPass(group.leafs());

    if (group.getGroupType() !== GroupType.STATE) throw new UnsupportedOperationException(String(group.getGroupType()));

    let image: SvekNodeImage;
    if (this.containsSomeConcurrentStates()) {
      const inners: SvekNodeImage[] = [this.buildPass(filter(group.leafs()))];
      // Port-only (`element-mark.ts`): the region each inner draws; the first is the composite's own leaves.
      const regions: (string | undefined)[] = [undefined];
      for (const inner of group.leafs())
        if (inner.getLeafType() === LeafType.STATE_CONCURRENT) {
          inners.push(regionImageOf(inner));
          regions.push(inner.getUid());
        }
      image = new ConcurrentStates(inners, group.getConcurrentSeparator(), skinParam, group.getStereotype(), regions);
    } else {
      image = this.buildPass(filter(group.leafs()));
    }

    return new InnerStateAutonom(image, group, skinParam);
  }

  /** `createGeneralImageBuilder(leafs).buildImage(stringBounder, null, new String[0], false)`. */
  private buildPass(leafs: readonly Entity[]): PassImage {
    return asEntityImage(this.createGeneralImageBuilder(leafs).buildImage(this.seams.stringBounder, []));
  }

  /** The pass's `DotData`. @see GroupMakerState.java:144-145 */
  private dotDataOf(links: Link[], leafs: readonly Entity[]): DotData {
    return new DotData({
      entityFactory: this.diagram,
      topParent: this.group,
      links,
      leafs,
      groupHierarchy: this.innerGroupHierarchy(),
      portionShower: PortionShower.ALL,
    });
  }

  /** @see GroupMakerState.java:140-154 */
  protected createGeneralImageBuilder(leafs: readonly Entity[]): GraphvizImageBuilder {
    const { diagram, group, seams } = this;
    const skinParam = diagram.getSkinParam();
    const links = this.getPureInnerLinks();
    const bibliotekon = new Bibliotekon(links);

    const dotData = this.dotDataOf(links, leafs);

    const root = ClusterLayout.root(
      group.getLocation(),
      diagram,
      bibliotekon.getColorSequence(),
      dotData.getRootGroup(),
    );

    const clusterManager = new ClusterManager(bibliotekon, root);
    const dotStringFactory = new DotStringFactory(bibliotekon, root, diagram.getDiagramType(), skinParam);
    return new GraphvizImageBuilder({
      dotData,
      dotMode: this.dotMode,
      dotStringFactory,
      clusterManager,
      edgeContext: {
        diagramType: diagram.getDiagramType(),
        skinParam,
        stringBounder: seams.stringBounder,
      },
      inkWalk: seams.inkWalk,
      ...engineSeamsOf(seams),
    });
  }

  /** @see GroupMakerState.java:165-171 */
  private containsSomeConcurrentStates(): boolean {
    for (const entity of this.group.leafs()) if (entity.getLeafType() === LeafType.STATE_CONCURRENT) return true;

    return false;
  }
}
