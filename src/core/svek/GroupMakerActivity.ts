/**
 * GroupMakerActivity: the image of an autarkic activity group. It builds the group's own svek pass (its leaves, the
 * links wholly inside it, its sub-groups) with its own `Bibliotekon`, `ClusterManager` and `DotStringFactory`, solves
 * it, and wraps the `SvekResult` in an {@link InnerActivity}, the rounded frame the parent pass draws as one leaf.
 *
 * The nested pass calls `buildImage` with an empty `dotStrings[]`, so its DOT has no `nodesep` or `ranksep`, and its
 * layout happens inside `simplify`, before the parent's.
 *
 * Port-only: the measuring seams are a constructor argument (`SvekDriverSeams`); the border and back colours are
 * `Rose#getHtmlColor` over this port's skin param ({@link getHtmlColor}).
 *
 * Moved from `activity-legacy/GroupMakerActivity.ts` (sdc T8, D5).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/GroupMakerActivity.java:62-155
 */
import { ColorType } from '../abel/ColorType.js';
import type { Entity } from '../abel/Entity.js';
import { GroupType } from '../abel/GroupType.js';
import type { Link } from '../abel/Link.js';
import { PortionShower } from '../cucadiagram/PortionShower.js';
import type { GroupHierarchy } from '../cucadiagram/GroupHierarchy.js';
import { DotData } from '../dot/DotData.js';
import { HColorSet } from '../klimt/color/HColorSet.js';
import type { Stereotype } from '../stereo/Stereotype.js';
import { StyleQueries } from '../style/StyleQueries.js';
import type { StyleQuery } from '../style/StyleQuery.js';
import { Bibliotekon } from './Bibliotekon.js';
import { ClusterLayout } from './cluster-layout.js';
import { ClusterManager } from './ClusterManager.js';
import { DotMode } from './DotMode.js';
import { DotStringFactory } from './DotStringFactory.js';
import { GraphvizImageBuilder } from './GraphvizImageBuilder.js';
import { EntityImageState } from './image/EntityImageState.js';
import { asPaintColor, type PaintColor } from './image/leaf-image-support.js';
import { InnerActivity } from './InnerActivity.js';
import type { SvekDiagram, SvekDriverSeams } from './svek-driver-seams.js';
import { NullPointerException, UnsupportedOperationException } from '../real/AbstractReal.js';

/** `ColorParam.activityBorder`: its name and default, `HColors.MY_RED`. @see ColorParam.java:45, HColors.java:96 */
const ACTIVITY_BORDER = { name: 'activityBorder', defaultValue: '#A80036' } as const;
/** `ColorParam.background`: its name and default, `HColors.WHITE`. @see ColorParam.java:43, HColors.java:87 */
const BACKGROUND = { name: 'background', defaultValue: '#FFFFFF' } as const;
/** `SkinParam#getParamName`'s suffix. @see SkinParam.java:431 */
const COLOR_SUFFIX = 'color';

/**
 * `Rose#getHtmlColor(skinParam, stereotype, colorParam)` over `SkinParam#getHtmlColor`: the stereotype's own
 * `<param>color<<label>>`, then `<param>color`, else the parameter's default.
 * @see Rose.java:72-80, SkinParam.java:371-396
 */
function getHtmlColor(
  diagram: SvekDiagram,
  stereo: Stereotype | undefined,
  param: { readonly name: string; readonly defaultValue: string },
): PaintColor {
  const skinParam = diagram.getSkinParam();
  const set = HColorSet.instance();
  if (stereo !== undefined)
    for (const s of stereo.getMultipleLabels()) {
      const value = skinParam.getValue(`${param.name}${COLOR_SUFFIX}<<${s}>>`);
      if (value !== null) return asPaintColor(set.getColorOrWhite(value));
    }
  const value = skinParam.getValue(`${param.name}${COLOR_SUFFIX}`);
  if (value !== null) {
    if (param === BACKGROUND && (value.toLowerCase() === 'transparent' || value.toLowerCase() === 'none'))
      return asPaintColor(set.getColorOrWhite('transparent'));

    return asPaintColor(set.getColorOrWhite(value));
  }
  return asPaintColor(set.getColorOrWhite(param.defaultValue));
}

/** @see GroupMakerActivity.java:62 */
export class GroupMakerActivity {
  private readonly diagram: SvekDiagram;
  private readonly group: Entity;
  private readonly seams: SvekDriverSeams;
  private readonly dotMode: DotMode;

  /** @see GroupMakerActivity.java:88-93 */
  constructor(diagram: SvekDiagram, group: Entity, seams: SvekDriverSeams, dotMode: DotMode = DotMode.NORMAL) {
    this.diagram = diagram;
    this.group = group;
    this.seams = seams;
    this.dotMode = dotMode;
  }

  /** `InnerGroupHierarchy`. @see GroupMakerActivity.java:69-86 */
  private innerGroupHierarchy(): Pick<GroupHierarchy, 'getChildrenGroups' | 'isEmpty'> {
    const { diagram, group } = this;
    return {
      getChildrenGroups(parent: Entity): readonly Entity[] {
        if (parent.isRoot()) return diagram.getChildrenGroups(group);

        return diagram.getChildrenGroups(parent);
      },
      isEmpty(g: Entity): boolean {
        return diagram.isEmpty(g);
      },
    };
  }

  /** @see GroupMakerActivity.java:95-106 */
  private getPureInnerLinks(): Link[] {
    const result: Link[] = [];
    for (const link of this.diagram.getLinks()) {
      const e1 = link.getEntity1();
      const e2 = link.getEntity2();
      if (
        e1.getParentContainer() === this.group &&
        e1.isGroup() === false &&
        e2.getParentContainer() === this.group &&
        e2.isGroup() === false
      )
        result.push(link);
    }
    return result;
  }

  /** `{root, element, activityDiagram, group}`. @see GroupMakerActivity.java:108-110 */
  getDefaultStyleDefinitionGroup(): StyleQuery {
    return StyleQueries.ACTIVITYDIAG_GROUP;
  }

  /**
   * `new DotData(diagram, group, links, group.leafs(), groupHierarchy, PortionShower.ALL)`, split from `svek2` for the
   * complexity hook (30 NLOC). @see GroupMakerActivity.java:120-121
   */
  private innerDotData(links: readonly Link[]): DotData {
    return new DotData({
      entityFactory: this.diagram,
      topParent: this.group,
      links,
      leafs: this.group.leafs(),
      groupHierarchy: this.innerGroupHierarchy(),
      portionShower: PortionShower.ALL,
    });
  }

  /** The nested pass's builder over its own registry. @see GroupMakerActivity.java:116-129 */
  private svek2(links: readonly Link[]): GraphvizImageBuilder {
    const { diagram, group, seams } = this;
    const skinParam = diagram.getSkinParam();
    const bibliotekon = new Bibliotekon(links);
    const dotData = this.innerDotData(links);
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
        measurer: seams.measurer,
      },
      inkWalk: seams.inkWalk,
    });
  }

  /** @see GroupMakerActivity.java:112-146 */
  getImage(): InnerActivity | EntityImageState {
    if (this.group.countChildren() === 0) return new EntityImageState(this.group, this.diagram.getSkinParam());

    const links = this.getPureInnerLinks();
    const svek2 = this.svek2(links);

    if (this.group.getGroupType() !== GroupType.INNER_ACTIVITY)
      throw new UnsupportedOperationException(`UnsupportedOperationException: ${String(this.group.getGroupType())}`);

    const stereo = this.group.getStereotype();
    const borderColor = getHtmlColor(this.diagram, stereo, ACTIVITY_BORDER);
    const back = this.group.getColors().getColor(ColorType.BACK);
    const backColor = back === undefined ? getHtmlColor(this.diagram, stereo, BACKGROUND) : asPaintColor(back);

    const style = this.diagram
      .getSkinParam()
      .getCurrentStyleBuilder()
      .getMergedStyle(this.getDefaultStyleDefinitionGroup());
    if (style === undefined) throw new NullPointerException('NullPointerException: no group style merged');

    const image = svek2.buildImage(this.seams.stringBounder, []);
    return new InnerActivity(
      {
        drawU: (ug) => image.drawU(ug),
        calculateDimension: (sb) => image.calculateDimension(sb),
        isHidden: () => false,
      },
      borderColor,
      backColor,
      style.getShadowing(),
    );
  }
}
