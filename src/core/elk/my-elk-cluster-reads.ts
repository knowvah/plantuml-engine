/**
 * What `MyElkCluster` and the ELK maker's group walk read off a group of a cuca diagram: its `ClusterHeader`, its
 * styles and its back colour. Shared by every engine with an ELK adapter (legacy activity since lae T2b, description
 * since #302); the reads are upstream's own, so no engine answers them from a theme.
 *
 * The styles are upstream's `Cluster.getDefaultStyleDefinition(styleName, uSymbol, groupType)`, merged on the skin's
 * current style builder. `MyElkCluster#drawSingleCluster` signs no stereotype and never reads the group's own
 * `BACK` colour (`getBackColor(diagramType)` is null, `MyElkCluster.java:99-102`, `:122-124`): a partition's
 * `#LightSkyBlue` does not fill its ELK box (the jar's `elk-lap-partition.svg` has no `#87CEFA`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/elk/MyElkCluster.java:82-175
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:288-298, 404-410, 703-715
 */
import type { Entity } from '../abel/Entity.js';
import { GroupType } from '../abel/GroupType.js';
import type { USymbol } from '../decoration/symbol/USymbol.js';
import type { ElkClusterHeader, ElkClusterStyle } from './ElkDiagramAdapter.js';
import { HColorSimple } from '../klimt/color/HColorSimple.js';
import { HColors } from '../klimt/color/HColors.js';
import type { StringBounder } from '../klimt/font/StringBounder.js';
import { HorizontalAlignment, horizontalAlignmentFromString } from '../klimt/geom/HorizontalAlignment.js';
import type { Paint } from '../paint.js';
import { createClusterHeader } from '../svek/ClusterHeader.js';
import { getStyleName } from '../svek/diagram-type-style-name.js';
import type { SName } from '../style/SName.js';
import type { Style } from '../style/Style.js';
import { StyleQueries } from '../style/StyleQueries.js';
import type { StyleQuery } from '../style/StyleQuery.js';
import type { CucaDiagram } from '../cucadiagram/CucaDiagram.js';
import type { SvekSkinParam } from '../svek/svek-skin-param.js';
import { lightPaintOf } from '../svek/svek-edge-input.js';

/** A cuca diagram with the skin param the cluster reads need; every engine's diagram class returns one. */
export type ElkClusterDiagram = Omit<CucaDiagram, 'getSkinParam'> & { getSkinParam(): SvekSkinParam };

/** `DiagramType.CLASS.getStyleName()`: `MyElkCluster#getMagneticBorder`'s fixed diagram type. @see MyElkCluster.java:138 */
const MAGNETIC_BORDER_STYLE_NAME: SName = 'classDiagram';

/**
 * `Cluster.getDefaultStyleDefinition(diagramStyleName, symbol, groupType)` as a signature. Its first branch, a
 * state diagram's, is not reached: no state diagram has an ELK adapter.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:288-298
 */
function getDefaultStyleDefinition(
  diagramStyleName: SName,
  symbol: USymbol | undefined,
  groupType: GroupType | undefined,
): StyleQuery {
  // `decoration/symbol/USymbol.ts` types its names as plain strings; they are style `SName`s upstream.
  if (symbol !== undefined)
    return StyleQueries.GROUP.add(diagramStyleName).addSNames(...(symbol.getSNames() as SName[]));
  if (groupType === GroupType.PACKAGE) return StyleQueries.PACKAGE_GROUP.add(diagramStyleName);
  return StyleQueries.GROUP.add(diagramStyleName);
}

function merged(diagram: ElkClusterDiagram, signature: StyleQuery): Style {
  const style = diagram.getSkinParam().getCurrentStyleBuilder().getMergedStyle(signature);
  if (style === undefined) throw new Error('NullPointerException: no group style merged');
  return style;
}

function elkStyleOf(diagram: ElkClusterDiagram, style: Style): ElkClusterStyle {
  const set = diagram.getSkinParam().getIHtmlColorSet();
  return {
    shadowing: style.getShadowing(),
    stroke: style.getStroke(),
    roundCorner: style.value('RoundCorner').asDouble(),
    lineColor: lightPaintOf(style.value('LineColor').asColor(set)),
  };
}

/** The diagram's style name, `diagram.getDiagramType().getStyleName()`. */
function styleNameOf(diagram: ElkClusterDiagram): SName {
  return getStyleName(diagram.getDiagramType());
}

/**
 * `new ClusterHeader(g, diagram, stringBounder)`: the port the svek cluster is opened with
 * (`GraphvizImageBuilder.ts#printGroup`).
 * @see CucaDiagramFileMakerElk.java:329-331, MyElkCluster.java:109, 154
 */
export function elkClusterHeader(
  diagram: ElkClusterDiagram,
  g: Entity,
  stringBounder: StringBounder,
): ElkClusterHeader {
  const header = createClusterHeader(g, styleNameOf(diagram), diagram.getSkinParam(), diagram, stringBounder);
  return {
    getTitleAndAttributeHeight: () => header.titleAndAttributeHeight,
    getTitle: () => header.title,
    getStereo: () => header.stereo,
  };
}

/** `MyElkCluster#drawSingleCluster`'s style: no stereotype. @see MyElkCluster.java:93-96 */
export function elkClusterStyle(diagram: ElkClusterDiagram, g: Entity): ElkClusterStyle {
  return elkStyleOf(
    diagram,
    merged(diagram, getDefaultStyleDefinition(styleNameOf(diagram), g.getUSymbol(), g.getGroupType())),
  );
}

/** `MyElkCluster#getMagneticBorder`'s style: `DiagramType.CLASS` and the group's stereotype. @see MyElkCluster.java:138-142 */
export function elkClusterStyleForMagneticBorder(
  diagram: ElkClusterDiagram,
  g: Entity,
  uSymbol: USymbol,
): ElkClusterStyle {
  const signature = getDefaultStyleDefinition(MAGNETIC_BORDER_STYLE_NAME, uSymbol, g.getGroupType()).withStereotype(
    g.getStereotype(),
  );
  return elkStyleOf(diagram, merged(diagram, signature));
}

/**
 * `Cluster.getBackColor(null, ...)`: the style's `BackGroundColor`, transparent when unset or transparent.
 * @see Cluster.java:703-715, MyElkCluster.java:99-102
 */
export function elkClusterBackColor(diagram: ElkClusterDiagram, g: Entity): Paint {
  const style = merged(diagram, getDefaultStyleDefinition(styleNameOf(diagram), g.getUSymbol(), g.getGroupType()));
  const backColor = style.value('BackGroundColor').asColor(diagram.getSkinParam().getIHtmlColorSet());
  return lightPaintOf(
    backColor instanceof HColorSimple && backColor.isTransparent() ? HColors.transparent() : backColor,
  );
}

/**
 * `skinParam.getHorizontalAlignment(AlignmentParam.packageTitleAlignment, null, false, null)`: the value, else
 * `packageTitleAlignment`'s default `CENTER` (the `first`/`direction` arms need an arrow direction, null here).
 * @see SkinParam.java:691-750, AlignmentParam.java:44
 */
export function elkPackageTitleAlignment(diagram: ElkClusterDiagram): HorizontalAlignment {
  return (
    horizontalAlignmentFromString(diagram.getSkinParam().getValue('packagetitlealignment')) ??
    HorizontalAlignment.CENTER
  );
}
