/**
 * cmc T8: the portion answers class's sizers and member rows read, from core through the record's entity:
 * `CucaDiagram#showPortion` and the hidden visibility modifiers the bodier filters a member by.
 *
 * @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:585-595
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/cucadiagram/BodierLikeClassOrObject.java:156-206
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { CucaDiagram } from '../../core/cucadiagram/CucaDiagram.js';
import { EntityPortion } from '../../core/abel/EntityPortion.js';
import { LeafType, isLikeClass } from '../../core/abel/LeafType.js';
import { VisibilityModifier } from '../../core/skin/VisibilityModifier.js';
import type { Classifier, Member } from './ast.js';
import { isMethodMember } from './class-member-rows.js';
import { parseMemberLine } from './class-member-parser.js';
import { VISIBILITY_PROBE_SUFFIX } from './class-entity-attributes.js';

/** The member portions, which only `EntityImageClass` and `EntityImageObject` ask about (`:90-91`, `:109`). */
const MEMBER_PORTIONS: ReadonlySet<EntityPortion> = new Set([EntityPortion.FIELD, EntityPortion.METHOD]);

/** Whether the entity has a `BodierLikeClassOrObject` (`BodyFactory.java:58-63`): a class-like or object leaf. */
function hasMemberBodier(entity: Entity): boolean {
  const type = entity.getLeafType();
  return type !== undefined && (isLikeClass(type) || type === LeafType.OBJECT);
}

/** Whether the entity's image asks `showPortion` about `portion`: a member portion only on a class-like or object leaf. */
function asksPortion(entity: Entity, portion: EntityPortion): boolean {
  return !MEMBER_PORTIONS.has(portion) || hasMemberBodier(entity);
}

/**
 * `CucaDiagram#showPortion` for the classifier's entity. A record without one, or one whose image never asks about
 * the portion (a member portion on a leaf with a `BodierSimple`, where core's empty-fields gender would throw as the
 * Java does), shows it.
 */
export function portionShown(c: Classifier, portion: EntityPortion): boolean {
  const entity = c.entity;
  if (entity === undefined || !asksPortion(entity, portion)) return true;
  const diagram: CucaDiagram = entity.getDiagram();
  return diagram.showPortion(portion, entity);
}

/** `showPortion(CIRCLED_CHARACTER, entity)`: the header draws the circled character (`EntityImageClassHeader.java:159`). */
export function circleShown(c: Classifier): boolean {
  return portionShown(c, EntityPortion.CIRCLED_CHARACTER);
}

/** `showPortion(STEREOTYPE, entity)`: an object, map or json draws its stereotype (`EntityImageObject.java:102`). */
export function stereotypeShown(c: Classifier): boolean {
  return portionShown(c, EntityPortion.STEREOTYPE);
}

/**
 * `VisibilityModifier.getVisibilityModifier` of the member's written character (null when none was written).
 * `Member.java:134` passes the whole cleaned display; the answer reads only its first two characters
 * (`VisibilityModifier.java:254-260`), and `visibilityExplicit` is set only past `isVisibilityCharacter`, which already
 * refused a doubled first character, so the character plus the class commands' probe tail answers the same.
 */
function visibilityModifierOf(member: Member): VisibilityModifier | null {
  if (member.visibilityExplicit !== true) return null;
  return VisibilityModifier.getVisibilityModifier(
    `${member.visibility}${VISIBILITY_PROBE_SUFFIX}`,
    !isMethodMember(member),
  );
}

/** The visibility modifiers the bodier drops, or undefined when the entity's bodier filters nothing. */
function hiddenModifiers(c: Classifier): ReadonlySet<VisibilityModifier> | undefined {
  const entity = c.entity;
  if (entity === undefined || !hasMemberBodier(entity)) return undefined;
  const hidden = entity.getDiagram().getHidesVisibilityModifier();
  return hidden.size === 0 ? undefined : hidden;
}

function keeps(hidden: ReadonlySet<VisibilityModifier> | undefined, member: Member): boolean {
  if (hidden === undefined) return true;
  const modifier = visibilityModifierOf(member);
  return modifier === null || !hidden.has(modifier);
}

/**
 * Whether the bodier keeps the member: `hideVisibilityModifier.contains(m.getVisibilityModifier())` drops it
 * (`BodierLikeClassOrObject.java:150-168`); a member with no written character, or on a leaf without that bodier, stays.
 */
export function memberShown(c: Classifier, member: Member): boolean {
  return keeps(hiddenModifiers(c), member);
}

/** The members the bodier keeps, in written order. */
export function shownMembers(c: Classifier): Member[] {
  const hidden = hiddenModifiers(c);
  return c.members.filter((m) => keeps(hidden, m));
}

/**
 * The enhanced body's raw lines without those the bodier drops: `rawBodyWithoutHidden` builds a `Member` per line,
 * method or field by `isMethod`, and drops it by its visibility (`BodierLikeClassOrObject.java:192-206`). A line that
 * parses to no member (a separator, a tree line) has no written visibility and stays.
 */
export function shownRawBodyLines(c: Classifier): string[] | undefined {
  const raw = c.rawBodyLines;
  const hidden = hiddenModifiers(c);
  if (raw === undefined || hidden === undefined) return raw;
  return raw.filter((line) => {
    const member = parseMemberLine(line);
    return member === null || keeps(hidden, member);
  });
}
