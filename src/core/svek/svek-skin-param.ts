/**
 * The skin-param surface the core svek driver reads (`ISkinParam` upstream): the leaf images' slice plus the members
 * `SvekEdge`, `DotStringFactory` and `GraphvizImageBuilder` read. Port-only: core `ISkinParam` is a slice that lacks
 * these members, and widening it breaks every existing double (the `ISkinParamWithSimple` precedent); the engines'
 * skin params (`ActivityLegacySkinParam`, `ChenEerSkinParam`) satisfy it.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/style/ISkinParam.java
 */
import type { HColor } from '../abel/Colors.js';
import type { DiagramType } from '../cucadiagram/CucaDiagram.js';
import { DiagramType as UpstreamDiagramType } from '../diagram-type-set.js';
import type { LineBreakStrategy } from '../klimt/LineBreakStrategy.js';
import type { UStroke } from '../klimt/UStroke.js';
import type { SpriteRegistry } from '../sprite-registry.js';
import type { LeafImageSkinParam } from './image/AbstractEntityImage.js';

/** @see ISkinParam.java */
export interface SvekSkinParam extends LeafImageSkinParam {
  /** `wrapmessagewidth`, then `maxmessagesize`. @see SkinParam.java:970-976 */
  maxMessageSize(): LineBreakStrategy;
  /** `getAsInt("classAttributeIconSize", 10)`: a link label's visibility icon size. @see SkinParam.java:583-585 */
  classAttributeIconSize(): number;
  /** `getHtmlColor(ColorParam.background, null, false)`, else the document style's. @see SkinParam.java:314-321 */
  getBackgroundColor(): HColor;
  /** `getThickness(param, null)`: `<param>thickness` as a plain stroke. @see SkinParam.java (`getThickness`) */
  getThickness(param: string): UStroke | null;
  /** `skinparam nodesep`, 0 when unset. @see SkinParam.java (`getNodesep`) */
  getNodesep(): number;
  /** `skinparam ranksep`, 0 when unset. @see SkinParam.java (`getRanksep`) */
  getRanksep(): number;
  /** `skinparam linetype`. @see SkinParam.java (`getDotSplines`) */
  getDotSplines(): 'polyline' | 'ortho' | undefined;
  /** The sprites a label's creole reads (`ISkinSimple#getSprite`). */
  getSprites(): SpriteRegistry;
  /** `skinparam sameClassWidth`; absent on a skin param whose diagram has no class. @see SkinParam.java:1037-1039 */
  sameClassWidth?(): boolean;
  /** The width every class image is widened to; the driver sets it before each is built. @see SkinParam.java:1294-1297 */
  setParamSameClassWidth?(width: number): void;
  /** `skinparam swimlanes`; absent on a skin param with no swimlanes (Chen). @see SkinParam.java:850-859 */
  swimlanes?(): boolean;
}

/**
 * `skinParam.useSwimlanes(type)`: swimlanes are an activity diagram's only (`swimlanes()` is the skin param's own).
 * @see SkinParam.java:870-875
 */
export function useSwimlanes(diagramType: DiagramType, skinParam: Pick<SvekSkinParam, 'swimlanes'>): boolean {
  return diagramType === UpstreamDiagramType.ACTIVITY && skinParam.swimlanes?.() === true;
}
