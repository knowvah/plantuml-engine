/**
 * clst T10: a `map Name { key => value }` leaf in a state diagram. Core `EntityImageMap` measures and draws it, as
 * `GeneralImageBuilder` does for every cuca diagram (`GeneralImageBuilder.java:188-189`); this file resolves what the
 * image's constructor and `drawU` read off the entity and its skin param (`EntityImageMap.java:88-113`, `:151-186`).
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageMap.java
 */
import { ColorType } from '../../core/abel/ColorType.js';
import type { Entity } from '../../core/abel/Entity.js';
import { EntityPortion } from '../../core/abel/EntityPortion.js';
import { BodierMap } from '../../core/cucadiagram/BodierMap.js';
import type { UGraphic, UGraphicWithUrl } from '../../core/klimt/UGraphic.js';
import { driverBounderFor, runInkWalk } from '../../core/klimt/drawing/ink-walk.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { MeasurerStringBounder } from '../../core/measurer-bounder.js';
import { styleFont } from '../../core/style/style-reads.js';
import {
  EntityImageMap,
  MAP_HEADER_STYLE_SIGNATURE,
  MAP_STYLE_SIGNATURE,
  mapStereotypeStyleQuery,
} from '../../core/svek/image/EntityImageMap.js';
import { asPaintColor, mergedStyleOf, type PaintColor } from '../../core/svek/image/leaf-image-support.js';
import type { ShapeType } from '../../core/svek/ShapeType.js';
import type { StyleBuilder } from '../../core/style/StyleBuilder.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../../core/stereo/StereotypeDecoration.js';
import { GUILLEMET_DEFAULT } from '../../core/text/Guillemet.js';
import type { Theme } from '../../core/theme.js';
import type { State } from './ast.js';
import { addPoint, type InkBox } from './layout-ink-transition.js';
import type { StateNodeGeo, StateUrl } from './state-geo-types.js';
import type { StateDiagram } from './StateDiagram.js';
import { type FragmentPaint, passFragmentMarkup } from './state-svek-lines.js';

/** `getColors().getColor(type)`, or undefined when the declaration wrote none. */
function ownColor(entity: Entity, type: ColorType): PaintColor | undefined {
  const color = entity.getColors().getColor(type);
  return color === undefined ? undefined : asPaintColor(color);
}

/** The stereotype's lines, or undefined where the constructor leaves `stereo` null. @see EntityImageMap.java:99-106 */
function stereoLabelsOf(entity: Entity, theme: Theme): readonly string[] | undefined {
  const stereotype = entity.getStereotype();
  if (stereotype?.getLabel(GUILLEMET_DOUBLE_COMPARATOR) === undefined) return undefined;
  const shower = entity.getDiagram() as StateDiagram;
  if (!shower.showPortion(EntityPortion.STEREOTYPE, entity)) return undefined;
  const { guillemetStart, guillemetEnd } = theme.colors.graph;
  return stereotype.getLabels({
    start: guillemetStart ?? GUILLEMET_DEFAULT.start,
    end: guillemetEnd ?? GUILLEMET_DEFAULT.end,
  });
}

/** `new EntityImageMap(entity, portionShower)`. @see EntityImageMap.java:88-113 */
export function mapImageOf(entity: Entity, theme: Theme): EntityImageMap {
  const skinParam = entity.getSkinParam();
  // `ISkinParam.ts` types the builder as an opaque stand-in for `style/StyleBuilder.java`.
  const builder = skinParam.getCurrentStyleBuilder() as StyleBuilder;
  const stereotype = entity.getStereotype();
  const location = entity.getLocation();
  return new EntityImageMap({
    entity: {
      name: entity.getName(),
      qualifiedName: entity.getQuark().getQualifiedName(),
      uid: entity.getUid(),
      location: location === undefined ? null : { position: location.getPosition() },
    },
    display: entity.getDisplay().asList().join('\n'),
    stereoLabels: stereoLabelsOf(entity, theme),
    map: rowsOf(entity),
    style: mergedStyleOf(MAP_STYLE_SIGNATURE.withStereotype(stereotype), builder),
    styleHeader: mergedStyleOf(MAP_HEADER_STYLE_SIGNATURE.withStereotype(stereotype), builder),
    stereoFont: styleFont(mergedStyleOf(mapStereotypeStyleQuery(stereotype), builder)),
    lineColor: ownColor(entity, ColorType.LINE),
    backColor: ownColor(entity, ColorType.BACK),
    headerBackColor: ownColor(entity, ColorType.HEADER),
    pragma: skinParam.getPragma(),
  });
}

/** A map leaf's image on the geometry, and its `LimitFinder` ink drawn at the origin. */
export interface MapLeafContent {
  readonly image: EntityImageMap;
  readonly ink: InkBox;
}

/** The rows `CommandCreateMap` put in the entity's bodier. */
function rowsOf(entity: Entity): ReadonlyMap<string, string> {
  const bodier = entity.getBodier();
  return bodier instanceof BodierMap ? bodier.getMap() : new Map();
}

/** The `LeafType.MAP` leaf `CommandCreateMap` made for a `'map'` record. */
function mapEntityOf(state: State): Entity {
  if (state.entity === undefined) throw new Error(`The map ${state.id} has no entity to draw`);
  return state.entity;
}

/** The content {@link mapLeafContent} put on a `'map'` node. */
function mapContentOf(node: StateNodeGeo): MapLeafContent {
  if (node.mapContent === undefined) throw new Error(`The map ${node.id} was laid out without its image`);
  return node.mapContent;
}

/** A `'map'` record's image and its ink. */
export function mapLeafContent(state: State, theme: Theme, measurer: StringMeasurer): MapLeafContent {
  const image = mapImageOf(mapEntityOf(state), theme);
  const ink = runInkWalk((ug) => image.drawU(ug), driverBounderFor(measurer), measurer);
  return {
    image,
    ink: { minX: ink.getMinX(), minY: ink.getMinY(), maxX: ink.getMaxX(), maxY: ink.getMaxY() },
  };
}

/** The image's ink where the node stands: what `SvekResult#calculateDimension` walks for it (`SvekResult.java:126-135`). */
export function addMapInk(box: InkBox, node: StateNodeGeo): void {
  const { ink } = mapContentOf(node);
  addPoint(box, node.x + ink.minX, node.y + ink.minY);
  addPoint(box, node.x + ink.maxX, node.y + ink.maxY);
}

/** `calculateDimensionSlow` and `getShapeType`. @see EntityImageMap.java:123-134, :249-251 */
export function measureMapState(
  state: State,
  theme: Theme,
  measurer: StringMeasurer,
): { width: number; height: number; shapeType: ShapeType } {
  const image = mapImageOf(mapEntityOf(state), theme);
  const dim = image.calculateDimension(new MeasurerStringBounder(measurer));
  return { width: dim.getWidth(), height: dim.getHeight(), shapeType: image.getShapeType() };
}

/**
 * `drawU` at the node's corner. The url opens before the image's own group (`EntityImageMap.java:188-197`), so the SVG
 * driver writes the link inside it. Without one, the enclosing entity's open link is written there. Nothing is drawn
 * for a geometry without a measurer, as for its lines (`renderer.ts#renderSvekResult`).
 */
export function renderMap(node: StateNodeGeo, url: StateUrl | undefined, paint: FragmentPaint | undefined): string {
  if (paint === undefined) return '';
  const { image } = mapContentOf(node);
  const drawable = {
    drawU: (ug: UGraphic): void => {
      const withUrl = ug as UGraphicWithUrl<StateUrl>;
      if (url !== undefined) withUrl.startUrl?.(url);
      image.drawU(ug.apply(new UTranslate(node.x, node.y)));
      if (url !== undefined) withUrl.closeUrl?.();
    },
  };
  return passFragmentMarkup(drawable, paint);
}
