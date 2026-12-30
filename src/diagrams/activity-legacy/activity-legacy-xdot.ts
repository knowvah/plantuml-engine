/**
 * What a legacy activity diagram says of its elements to the xdot export (ADR-004, decision 5; #443): the author's
 * word for each kind. The picture itself is core's, drawn as the SVG is (`core/xdot-export/titled-xdot-picture.ts`).
 *
 * Upstream PlantUML has no such output.
 */
import type { Entity } from '../../core/abel/Entity.js';
import { GroupType } from '../../core/abel/GroupType.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { Theme } from '../../core/theme.js';
import { titledXdotPicture, type ElementFactsOf } from '../../core/xdot-export/titled-xdot-picture.js';
import type { XdotPicture } from '../../core/xdot-export/xdot-picture.js';
import type { ActivityLegacyLayout } from './index.js';

const ACTIVITY = 'activity';

/**
 * The author's word for a leaf, in lower case: `(*)` at the tail of an arrow is the start and at its head the end,
 * `if` makes a branch (`ActivityDiagram#startIf`) and `===code===` a synchronisation bar. A leaf type that is
 * not here is written as upstream names it.
 */
const TYPE_OF_LEAF: ReadonlyMap<string, string> = new Map<string, string>([
  [LeafType.ACTIVITY, ACTIVITY],
  [LeafType.BRANCH, 'branch'],
  [LeafType.SYNCHRO_BAR, 'bar'],
  [LeafType.CIRCLE_START, 'start'],
  [LeafType.CIRCLE_END, 'end'],
  [LeafType.NOTE, 'note'],
]);

/**
 * A group is a `partition`, or the inner activity that `{` opens at the end of an arrow
 * (`ActivityDiagram#createInnerActivity`).
 */
const TYPE_OF_GROUP: ReadonlyMap<string, string> = new Map<string, string>([
  [GroupType.PACKAGE, 'partition'],
  [GroupType.INNER_ACTIVITY, ACTIVITY],
]);

function typeOf(entity: Entity): string {
  const kind = entity.isGroup() ? entity.getGroupType() : entity.getLeafType();
  // An entity is a group with a group type or a leaf with a leaf type (`Entity.java:383-396`).
  const name = String(kind);
  return (entity.isGroup() ? TYPE_OF_GROUP : TYPE_OF_LEAF).get(name) ?? name.toLowerCase();
}

const activityLegacyFactsOf: ElementFactsOf = (entity) => ({ type: typeOf(entity) });

/** The xdot picture of a laid-out legacy activity diagram. */
export function activityLegacyXdotPicture(
  layout: ActivityLegacyLayout,
  _theme: Theme,
  _measurer: StringMeasurer,
): XdotPicture {
  return titledXdotPicture(layout, activityLegacyFactsOf);
}
