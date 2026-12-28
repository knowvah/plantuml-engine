/**
 * What the map and json images' constructors read off their `Entity`, shared by both: the group `drawU` opens, the
 * stereotype's lines and the declaration's own colours.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageMap.java:88-113
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageJson.java:88-113
 */
import type { ColorType } from '../../abel/ColorType.js';
import type { Entity } from '../../abel/Entity.js';
import { EntityPortion } from '../../abel/EntityPortion.js';
import type { PortionShower } from '../../cucadiagram/PortionShower.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../../stereo/StereotypeDecoration.js';
import type { EntityDecorationInfo } from '../DecorateEntityImage.js';
import type { LeafImageSkinParam } from './AbstractEntityImage.js';
import { asPaintColor, type PaintColor } from './leaf-image-support.js';

/** The group's reads: name, uid, qualified name and location. @see EntityImageMap.java:190-195 */
export function entityDecorationOf(entity: Entity): EntityDecorationInfo {
  const location = entity.getLocation();
  return {
    name: entity.getName(),
    qualifiedName: entity.getQuark().getQualifiedName(),
    uid: entity.getUid(),
    location: location === undefined ? null : { position: location.getPosition() },
  };
}

/**
 * `stereotype.getLabels(getSkinParam().guillemet())`, or undefined where the constructor leaves `stereo` null: no
 * stereotype, no label, or the portion hidden. @see EntityImageMap.java:99-106, EntityImageJson.java:99-105
 */
export function stereoLabelsOf(
  entity: Entity,
  skinParam: LeafImageSkinParam,
  portionShower: PortionShower,
): readonly string[] | undefined {
  const stereotype = entity.getStereotype();
  if (stereotype?.getLabel(GUILLEMET_DOUBLE_COMPARATOR) === undefined) return undefined;
  if (!portionShower.showPortion(EntityPortion.STEREOTYPE, entity)) return undefined;
  return stereotype.getLabels(skinParam.guillemet());
}

/** `getEntity().getColors().getColor(type)`, or undefined when the declaration wrote none. */
export function ownColorOf(entity: Entity, type: ColorType): PaintColor | undefined {
  const color = entity.getColors().getColor(type);
  return color === undefined ? undefined : asPaintColor(color);
}
