/**
 * One solved cluster as `Cluster#drawU` draws it: the layout half (`ClusterLayout`, its box, title position and
 * header) becomes the inputs of the shared drawing half (`Cluster.ts`). The style is `getDefaultStyleDefinition(
 * styleName, USymbols.PACKAGE, groupType)`: a group with no symbol reads the package symbol's style, whose
 * `getSNames()` is `package_` (`Cluster.java:451-457`).
 *
 * Port-only: `group.getColors().mute(skinParam)`'s muted builder is the diagram's; the group's own LINE and BACK colours
 * reach `Cluster#drawU` as overrides. `printGroup` prints `PACKAGE` and `STATE` groups; a state diagram's group with no
 * `USymbol` draws through `drawUState` (`cluster-draw-state.ts`, #302), and its magnetic border is `MagneticBorderNone`
 * as for any group with no `USymbol` that is not a `PACKAGE` (`Cluster.java:889-892`).
 *
 * Moved from `activity-legacy/renderer-cluster.ts` (sdc T8).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:298-372, 438-457, 683-712
 */
import { asDrawable } from '../klimt/color/background-relative-color.js';
import { ColorType } from '../abel/ColorType.js';
import type { Entity } from '../abel/Entity.js';
import { GroupType } from '../abel/GroupType.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import { DiagramType as UpstreamDiagramType } from '../diagram-type-set.js';
import type { HColorOrPaint } from '../klimt/color/ColorMapper.js';
import { HorizontalAlignment, horizontalAlignmentFromString } from '../klimt/geom/HorizontalAlignment.js';
import { UTranslate } from '../klimt/UTranslate.js';
import type { Style } from '../style/Style.js';
import { Cluster, type ClusterGroupInfo, type ClusterStyleDefaults } from './Cluster.js';
import { clusterStateInfoOf } from './cluster-draw-state.js';
import { getStyle as getClusterHeaderStyle } from './ClusterHeader.js';
import type { ClusterLayout } from './cluster-layout.js';
import { getStyleName } from './diagram-type-style-name.js';
import { PackageStyle, type PackageStyleName } from './PackageStyle.js';
import { useSwimlanes, type SvekSkinParam } from './svek-skin-param.js';
import { UnportedError } from './UnportedError.js';
import { IllegalStateException, NullPointerException } from '../real/AbstractReal.js';

/** `skinParam.packageStyle()`: `packageStyle`, else FOLDER. @see SkinParam.java:819-826 */
export function packageStyleOf(skinParam: SvekSkinParam): PackageStyleName {
  const value = skinParam.getValue('packagestyle')?.trim().toUpperCase();
  const known = Object.values(PackageStyle).find((name) => name === value);
  return known ?? PackageStyle.FOLDER;
}

function paintOf(color: object | undefined): HColorOrPaint | null {
  return color === undefined ? null : asDrawable(color);
}

/** `Cluster#getStyle`. @see Cluster.java:387-392 */
function clusterStyleOf(group: Entity, diagramType: DiagramType, skinParam: SvekSkinParam): Style {
  const style = Cluster.getStyle(
    skinParam.getCurrentStyleBuilder(),
    getStyleName(diagramType),
    group.getUSymbol(),
    group.getGroupType(),
    group.getStereotype(),
  );
  if (style === undefined) throw new NullPointerException('NullPointerException: no group style merged');
  return style;
}

function groupInfoOf(group: Entity): ClusterGroupInfo {
  const colors = group.getColors();
  const url = group.getUrl99();
  const location = group.getLocation();
  return {
    hidden: group.isHidden(),
    name: group.getName(),
    uid: group.getUid(),
    qualifiedName: group.getQuark().getQualifiedName(),
    location: location === undefined ? null : { position: location.getPosition() },
    isRoot: false,
    lineColorOverride: paintOf(colors.getColor(ColorType.LINE)),
    backColorOverride: paintOf(colors.getColor(ColorType.BACK)),
    specificLineStroke: colors.getSpecificLineStroke() ?? null,
    ...(url === undefined ? {} : { url: { url: url.getUrl(), tooltip: url.getTooltip() } }),
  };
}

function styleDefaultsOf(style: Style, skinParam: SvekSkinParam): ClusterStyleDefaults<HColorOrPaint> {
  const set = skinParam.getIHtmlColorSet();
  return {
    shadowing: style.getShadowing(),
    roundCorner: style.value('RoundCorner').asDouble(),
    strictUmlStyle: skinParam.strictUmlStyle(),
    diagonalCorner: style.value('DiagonalCorner').asDouble(),
    lineColorDefault: paintOf(style.value('LineColor').asColor(set)) ?? 'none',
    backGroundColorDefault: paintOf(style.value('BackGroundColor').asColor(set)),
    strokeDefault: style.getStroke(),
  };
}

/** Under swimlanes `drawU` draws the title at `xyTitle.x`, the min x `solve` read back. @see Cluster.java:347-350, 438-446 */
function swimlaneTitle(cluster: ClusterLayout, swimlanes: boolean): { swimlaneTitleX?: number } {
  if (!swimlanes) return {};
  const title = cluster.getTitlePosition();
  if (title === undefined) throw new UnportedError('a swimlane with no title table');
  return { swimlaneTitleX: title.x };
}

/** The `Cluster` of a solved cluster: what `drawU` draws and what `getMagneticBorder` answers for a link to it. */
export function buildCluster(cluster: ClusterLayout, diagramType: DiagramType, skinParam: SvekSkinParam): Cluster {
  const group = cluster.getGroup();
  const style = clusterStyleOf(group, diagramType, skinParam);
  const header = cluster.getClusterHeader();
  const box = cluster.getRectangleArea();
  if (box === undefined) throw new IllegalStateException('the cluster is not solved');
  return new Cluster(
    groupInfoOf(group),
    {
      title: header.title,
      stereo: header.stereo,
      titleHorizontalAlignment: titleAlignmentOf(group, diagramType, skinParam, style),
    },
    {
      position: new UTranslate(box.x, box.y),
      width: box.width,
      height: box.height,
      ...swimlaneTitle(cluster, useSwimlanes(diagramType, skinParam)),
    },
    styleDefaultsOf(style, skinParam),
    { ...symbolOptionsOf(group, skinParam), ...stateOptionsOf(cluster, diagramType, skinParam) },
  );
}

/**
 * The title's alignment. A state group's is `clusterHeader.getTitleHorizontalAlignment()`, its title style's
 * (`ClusterHeader.java:167-169`, read by `drawUState` at `Cluster.java:530`).
 *
 * Port-only: every other group keeps the group style's alignment, as before #302's state step; the title style's is
 * upstream's for them too, and moves with their engines (#302, description and class steps).
 */
function titleAlignmentOf(
  group: Entity,
  diagramType: DiagramType,
  skinParam: SvekSkinParam,
  groupStyle: Style,
): HorizontalAlignment {
  const style = isStateFrame(group, diagramType)
    ? getClusterHeaderStyle(getStyleName(diagramType), group, skinParam)
    : groupStyle;
  return style.getHorizontalAlignment() ?? HorizontalAlignment.LEFT;
}

/** `isState && group.getUSymbol() == null`: the group `drawUState` draws. @see Cluster.java:373-376 */
function isStateFrame(group: Entity, diagramType: DiagramType): boolean {
  return diagramType === UpstreamDiagramType.STATE && group.getUSymbol() === undefined;
}

/** `drawUState`'s inputs for a state diagram's group with no symbol; nothing for any other group. */
function stateOptionsOf(cluster: ClusterLayout, diagramType: DiagramType, skinParam: SvekSkinParam) {
  const group = cluster.getGroup();
  if (!isStateFrame(group, diagramType)) return {};
  return { state: clusterStateInfoOf(group, cluster.getTitlePosition()?.y, skinParam) };
}

/** The group's symbol, package style and stereotype alignment, as `Cluster`'s constructor reads them. */
function symbolOptionsOf(group: Entity, skinParam: SvekSkinParam) {
  return {
    symbol: group.getUSymbol() ?? null,
    ...(group.getGroupType() === GroupType.PACKAGE ? { packageGroup: true as const } : {}),
    packageStyle: group.getPackageStyle() ?? null,
    defaultPackageStyle: packageStyleOf(skinParam),
    stereoAlignment:
      horizontalAlignmentFromString(skinParam.getValue('stereotypealignment')) ?? HorizontalAlignment.CENTER,
  };
}
