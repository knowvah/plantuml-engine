/**
 * `ensureClassifier` — the class parser's leaf-reference chokepoint, through `ClassDiagram` (cmc T4a): resolve the
 * reference to a quark with core `quarkInContext` (`quarkInContextSafe` at the two sites upstream keeps it), reuse
 * `quark.getData()` when it already holds an entity, and only call core `reallyCreateLeaf` (the `cpt1` tick, `lastEntity`, the like-class phantom sweep) when it does not.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateClass.java:190-205
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandLinkClass.java:326-343
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { Quark } from '../../core/plasma/Quark.js';
import type { Classifier, ClassifierKind } from './ast.js';
import {
  createLeafRecord,
  idOfQuark,
  newClassifierRecord,
  quarkOf,
  recordIdOf,
  type LeafCreation,
} from './class-parse-entities.js';
import { stripQuotes } from './class-relationship-parser.js';
import type { ParseState } from './class-parse-state.js';

/**
 * The display a command passes, or undefined for the quark's own name: the written name passed again as its display
 * is the default (`CommandCreateClass.java:199-201`, `CommandLinkClass.java:333-339`).
 */
function explicitDisplay(display: string | undefined, name: string): string | undefined {
  return display === undefined || display === name ? undefined : display;
}

/**
 * The record of the entity `quark` holds, else a detached record for the caller to read and discard: a group or a
 * note named where a leaf was expected keeps its own entity (`quark.getData() != null` creates nothing, so no `cpt1`
 * tick), and the caller still gets the resolved id.
 */
function recordAt(state: ParseState, quark: Quark<Entity>, existing: Entity, kind: ClassifierKind): Classifier {
  // Code review: ensureClassifier reports a non-leaf quark by returning a detached record the caller must
  // discard; callers read a bound record's entity through boundEntityOf, which throws on a detached one. Revisit if a new caller reads `record.entity` without an
  // earlier refusal check, or if group/note stereotype and colour start to be drawn.
  const bound = state.diagram.classifierOf(existing);
  if (bound !== undefined) return bound;
  const detached = newClassifierRecord(quark, kind, quark.getName());
  detached.id = recordIdOf(state.diagram, existing) ?? idOfQuark(quark);
  return detached;
}

/** The leaf at `quark`: its existing record, else a freshly created one. */
export function classifierAt(state: ParseState, quark: Quark<Entity>, creation: LeafCreation): Classifier {
  const existing = quark.getData();
  if (existing === undefined) return createLeafRecord(state, quark, creation);
  return recordAt(state, quark, existing, creation.kind);
}

/**
 * Ensure a leaf exists for the raw reference; create it if the quark holds no entity. The returned record's `id` is
 * the quark's qualified id, which may differ from `rawName`: callers storing the reference elsewhere (relationships,
 * the body opener) use the returned `id`.
 *
 * `reuseExistingChild` is `quarkInContext`'s flag: true at relation-endpoint sites (a bare name may resolve to a
 * unique entity declared elsewhere), false at declaration sites. Every caller's upstream command uses the throwing
 * lookup, so a bad name throws (`CommandAddMethod.java:96`, `CommandCreateElementMultilines.java:211`,
 * `CommandCreateEntityObjectMultilines.java:160`).
 */
export function ensureClassifier(
  state: ParseState,
  rawName: string,
  kind: ClassifierKind = 'class',
  display?: string,
  reuseExistingChild = false,
): Classifier {
  return leafAt(state, quarkAt(state, rawName, reuseExistingChild), rawName, { kind, display });
}

/**
 * `diagram.quarkInContext(reuse, cleanId(rawName))`, upstream's throwing lookup: a bad name fails `Failable.get()`
 * with `IllegalStateException`, which the jar draws as its crash page. Every command uses it except the four
 * `quarkInContextSafe` sites ({@link quarkFor}). It calls core's own `quarkInContext`, the port of
 * `net/atmp/CucaDiagram.java:246-248`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/gantt/Failable.java:68-73
 */
export function quarkAt(state: ParseState, rawName: string, reuse: boolean): Quark<Entity> {
  return state.diagram.quarkInContext(reuse, stripQuotes(rawName));
}

/**
 * `diagram.quarkInContextSafe(reuse, idShort)`, or undefined with the command's refusal set: upstream keeps the safe
 * lookup only in `CommandCreateClass` (`:193`), `CommandCreateClassMultilines` (`:241`) and `CommandLinkClass`'s
 * endpoint pair (`:328,331`, {@link resolveEndpointPair}); every other command uses {@link quarkAt}.
 */
export function quarkFor(state: ParseState, rawName: string, reuse: boolean): Quark<Entity> | undefined {
  return quarkOf(state, reuse, stripQuotes(rawName));
}

/**
 * The entity a classifier record is bound to (`ClassDiagram#bindClassifier`): a record read as bound with none is a
 * detached record ({@link recordAt}) reaching a caller that never checked for one.
 */
export function boundEntityOf(record: Classifier): Entity {
  if (record.entity === undefined)
    throw new Error(`IllegalStateException: classifier ${record.id} has no bound entity`);
  return record.entity;
}

/** The entity `quark` holds once {@link leafAt} or {@link classifierAt} has run: it creates one when absent. */
export function entityAt(quark: Quark<Entity>): Entity {
  const entity = quark.getData();
  if (entity === undefined) throw new Error(`IllegalStateException: quark ${quark.getName()} holds no entity`);
  return entity;
}

/** The leaf at a quark {@link quarkFor} resolved from `rawName`: existing, else created with `creation`. */
export function leafAt(state: ParseState, quark: Quark<Entity>, rawName: string, creation: LeafCreation): Classifier {
  return classifierAt(state, quark, { ...creation, display: explicitDisplay(creation.display, stripQuotes(rawName)) });
}

/** An endpoint pair: the two record ids and the two entities, in the order given. */
export interface EndpointPair {
  readonly ids: [string, string];
  readonly entities: [Entity, Entity];
}

/**
 * `CommandLinkClass#executeArg`'s endpoint pair: both quarks resolve first (`quarkInContextSafe(true, ...)`,
 * `:326-331`, registering any new quark), then each data-less one gets its `CLASS` leaf in source order
 * (`reallyCreateLeaf`, `:333-341`), so the first leaf's sweep already numbers the second endpoint's fresh package
 * chain. An endpoint naming a group or a note is that entity. Undefined with `state.executionRefusal` set when a
 * name is refused (the error drops the score, `:327-331`).
 */
export function resolveEndpointPair(state: ParseState, first: string, second: string): EndpointPair | undefined {
  const quark1 = quarkOf(state, true, stripQuotes(first), false);
  if (quark1 === undefined) return undefined;
  const quark2 = quarkOf(state, true, stripQuotes(second), false);
  if (quark2 === undefined) return undefined;
  const cl1 = endpointOf(state, quark1);
  const cl2 = endpointOf(state, quark2);
  return { ids: [cl1.id, cl2.id], entities: [cl1.entity, cl2.entity] };
}

/** One endpoint: the entity the quark holds, else a new `CLASS` leaf. @see CommandLinkClass.java:333-341 */
function endpointOf(state: ParseState, quark: Quark<Entity>): { id: string; entity: Entity } {
  const existing = quark.getData();
  if (existing === undefined) {
    const record = createLeafRecord(state, quark, { kind: 'class' });
    return { id: record.id, entity: boundEntityOf(record) };
  }
  return { id: recordIdOf(state.diagram, existing) ?? idOfQuark(quark), entity: existing };
}

/**
 * Whether `rawName` names an entity, without creating anything: `quarkInContext(true, name).getData() != null`. A bad
 * name throws, and the quark core registered on the way stays registered, as upstream's does.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java:319-322
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryTipOnEntity.java:216
 */
export function existingEntityOf(state: ParseState, rawName: string): Entity | undefined {
  return quarkAt(state, rawName, true).getData();
}
