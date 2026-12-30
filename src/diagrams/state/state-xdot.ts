/**
 * What state says of its elements to the xdot export (ADR-004, decision 5; #429): the author's word for each kind,
 * and the description a state shows under its name. The picture itself is core's, drawn as the SVG is
 * (`core/xdot-export/titled-xdot-picture.ts`).
 *
 * Upstream PlantUML has no such output.
 */
import type { Entity } from '../../core/abel/Entity.js';
import { EntityPosition } from '../../core/abel/EntityPosition.js';
import { LeafType } from '../../core/abel/LeafType.js';
import { Display } from '../../core/klimt/creole/Display.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { Theme } from '../../core/theme.js';
import { titledXdotPicture, type ElementFactsOf } from '../../core/xdot-export/titled-xdot-picture.js';
import type { XdotPicture } from '../../core/xdot-export/xdot-picture.js';
import type { StateLayout } from './index.js';

/** A state, and a composite state, which is a group or the leaf the driver made of it. */
const STATE = 'state';
const FORK = 'fork';
const JOIN = 'join';

/**
 * The author's word for a leaf, in lower case: the stereotype that makes it (`<<choice>>`, `<<history*>>`), or the
 * bracket form (`[*]`, `[H]`). A leaf type that is not here is written as upstream names it.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/stereo/Stereogroup.java:115-139
 */
const TYPE_OF_LEAF: ReadonlyMap<string, string> = new Map<string, string>([
  [LeafType.STATE, STATE],
  [LeafType.STATE_CHOICE, 'choice'],
  [LeafType.CIRCLE_START, 'start'],
  [LeafType.CIRCLE_END, 'end'],
  [LeafType.PSEUDO_STATE, 'history'],
  [LeafType.DEEP_HISTORY, 'history*'],
  [LeafType.JUNCTION, 'junction'],
  [LeafType.NOTE, 'note'],
  [LeafType.JSON, 'json'],
  [LeafType.MAP, 'map'],
  // A region of a composite state, which `--` or `||` starts: the author has no word for it.
  [LeafType.STATE_CONCURRENT, 'concurrent'],
]);

/** The stereotype that puts a state on the border of its composite, in lower case. @see EntityPosition.java:153-176 */
const TYPE_OF_POSITION: ReadonlyMap<EntityPosition, string> = new Map<EntityPosition, string>([
  [EntityPosition.ENTRY_POINT, 'entrypoint'],
  [EntityPosition.EXIT_POINT, 'exitpoint'],
  [EntityPosition.INPUT_PIN, 'inputpin'],
  [EntityPosition.OUTPUT_PIN, 'outputpin'],
  [EntityPosition.EXPANSION_INPUT, 'expansioninput'],
  [EntityPosition.EXPANSION_OUTPUT, 'expansionoutput'],
]);

/** `<<fork>>` and `<<join>>` make one leaf type; the stereotype keeps the word that was written. */
function forkOrJoin(entity: Entity): string {
  const written = entity.getStereotype()?.getMultipleLabels()[0]?.toLowerCase();
  return written === JOIN ? JOIN : FORK;
}

function typeOf(entity: Entity): string {
  const onBorder = TYPE_OF_POSITION.get(entity.getEntityPosition());
  if (onBorder !== undefined) return onBorder;
  if (entity.isGroup()) return STATE;
  // An entity that is no group is a leaf, and a leaf has a type (`Entity.java:383-396`).
  const leafType = entity.getLeafType()!;
  if (leafType === LeafType.STATE_FORK_JOIN) return forkOrJoin(entity);
  return TYPE_OF_LEAF.get(leafType) ?? leafType.toLowerCase();
}

/** The lines `state A : text` adds to a state, which it shows under its name; undefined for a state with none. */
function descriptionOf(entity: Entity): Display | undefined {
  if (!entity.isGroup() && entity.getLeafType() !== LeafType.STATE) return undefined;
  const lines = entity.getBodier().getRawBody();
  return lines.length === 0 ? undefined : Display.create(lines);
}

const stateFactsOf: ElementFactsOf = (entity) => {
  const description = descriptionOf(entity);
  return { type: typeOf(entity), ...(description === undefined ? {} : { description }) };
};

/** The xdot picture of a laid-out state diagram. */
export function stateXdotPicture(layout: StateLayout, _theme: Theme, _measurer: StringMeasurer): XdotPicture {
  return titledXdotPicture(layout, stateFactsOf);
}
