/**
 * `Cluster#drawUState`: the frame of a composite state drawn as a cluster, which is a group of a state diagram with no
 * `USymbol` (`Cluster.java:375-380`). A `RoundedContainer` under the title, the state's description below it, and the
 * history symbol in the bottom right corner. A separate module from `Cluster.ts` for the 500-line hook.
 *
 * Port-only: the colours, stroke and description are read off the group by {@link clusterStateInfoOf} when the cluster
 * is built, not inside `drawUState`, as this port's `Cluster` holds resolved values and no group (`Cluster.ts`).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:482-543
 */
import { ColorType } from '../abel/ColorType.js';
import type { Entity } from '../abel/Entity.js';
import { drawHorizontalAlignment, type HorizontalAlignment } from '../klimt/geom/HorizontalAlignment.js';
import { XDimension2D } from '../klimt/geom/XDimension2D.js';
import type { TextBlock } from '../klimt/shape/TextBlock.js';
import type { UGraphic } from '../klimt/UGraphic.js';
import type { UStroke } from '../klimt/UStroke.js';
import { UTranslate } from '../klimt/UTranslate.js';
import type { ClusterGeometry } from './ClusterDecoration.js';
import type { LeafImageSkinParam } from './image/AbstractEntityImage.js';
import { drawSymbol } from './image/EntityImageState.js';
import { getStyleState } from './image/EntityImageStateCommon.js';
import { applyFore, asPaintColor, type PaintColor } from './image/leaf-image-support.js';
import { ENTITY_IMAGE_MARGIN as MARGIN } from './IEntityImage.js';
import { zoneBackColors, type ZoneBackColors } from './InnerStateAutonom.js';
import { RoundedContainer } from './RoundedContainer.js';

/** What `drawUState` reads off the group and the solved cluster. */
export interface ClusterStateInfo {
  /** `group.getStateDescription(skinParam)`. @see Cluster.java:378 */
  readonly attribute: TextBlock;
  /** The group's own LINE colour, else the state style's `LineColor`. @see Cluster.java:484-490 */
  readonly borderColor: PaintColor;
  /** The group's own BACK colour for the three zones, else each zone's style. @see Cluster.java:492-506 */
  readonly backs: ZoneBackColors;
  /** The group's own line stroke, else the state style's. @see Cluster.java:514-518 */
  readonly stroke: UStroke;
  /** `xyTitle.getY()`, absent for a cluster with no title table. @see Cluster.java:529-532 */
  readonly titleY: number | undefined;
  /** `stereotype.isWithOOSymbol()`. @see Cluster.java:538-541 */
  readonly withSymbol: boolean;
}

/** The frame `drawFrameAndHeader` hands to `drawUState`. @see Cluster.java:361-380 */
export interface ClusterStateFrame {
  readonly geometry: ClusterGeometry;
  readonly title: TextBlock;
  readonly titleHorizontalAlignment: HorizontalAlignment;
  readonly rounded: number;
  readonly shadowing: number;
}

/**
 * The state half of a solved cluster: `group`'s colours, stroke, description and symbol, and the title's y.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:484-518, 538-539
 */
export function clusterStateInfoOf(
  group: Entity,
  titleY: number | undefined,
  skinParam: LeafImageSkinParam,
): ClusterStateInfo {
  const colors = group.getColors();
  const stereotype = group.getStereotype();
  const style = getStyleState(stereotype, skinParam.getCurrentStyleBuilder());
  return {
    attribute: group.getStateDescription(skinParam),
    borderColor: asPaintColor(
      colors.getColor(ColorType.LINE) ?? style.value('LineColor').asColor(skinParam.getIHtmlColorSet()),
    ),
    backs: zoneBackColors(group, skinParam),
    stroke: colors.getSpecificLineStroke() ?? style.getStroke(),
    titleY,
    withSymbol: stereotype?.isWithOOSymbol() === true,
  };
}

/** `new RoundedContainer(borderColor, rectangleArea.getDimension(), …)`. @see Cluster.java:524-525 */
function containerOf(
  frame: ClusterStateFrame,
  state: ClusterStateInfo,
  nameHeight: number,
  descriptionHeight: number,
): RoundedContainer {
  return new RoundedContainer({
    borderColor: state.borderColor,
    dim: new XDimension2D(frame.geometry.width, frame.geometry.height),
    nameHeight,
    descriptionHeight,
    northBackcolor: state.backs.north,
    centerBackcolor: state.backs.center,
    southBackcolor: state.backs.south,
    stroke: state.stroke,
    rounded: frame.rounded,
    shadowing: frame.shadowing,
  });
}

/** @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/Cluster.java:482-543 */
export function drawUState(ug: UGraphic, frame: ClusterStateFrame, state: ClusterStateInfo): void {
  const { geometry, title } = frame;
  const stringBounder = ug.getStringBounder();
  const attributeHeight = state.attribute.calculateDimension(stringBounder).getHeight();
  // `System.err.println("Cluster::drawUState issue"); return;` (Cluster.java:509-512). Nothing is printed here: `src/`
  // writes no console (`eslint.config.js`), and the frame is skipped as upstream skips it.
  if (geometry.width === 0) return;

  const descriptionHeight = attributeHeight + (attributeHeight > 0 ? MARGIN : 0);
  const nameHeight = title.calculateDimension(stringBounder).getHeight() + MARGIN;

  const r = containerOf(frame, state, nameHeight, descriptionHeight);
  r.drawU(ug.apply(geometry.position));

  const [minX, minY] = [geometry.position.getDx(), geometry.position.getDy()];
  if (state.titleY !== undefined)
    drawHorizontalAlignment(
      frame.titleHorizontalAlignment,
      ug.apply(new UTranslate(minX, state.titleY)),
      title,
      { x: MARGIN, y: 0 },
      geometry.width,
    );

  if (attributeHeight > 0)
    state.attribute.drawU(ug.apply(new UTranslate(minX + MARGIN, minY + nameHeight + MARGIN / 2.0)));

  if (state.withSymbol) drawSymbol(applyFore(ug, state.borderColor), minX + geometry.width, minY + geometry.height);
}
