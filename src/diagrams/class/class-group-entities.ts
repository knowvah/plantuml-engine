/**
 * The class commands' groups through `ClassDiagram` (cmc T4b): a `package`/`namespace`/container opener resolves its
 * quark with `quarkInContext(false, ...)` and calls core `gotoGroup`, which creates the group, re-enters an existing
 * one, or mutes an existing leaf in place (`ent.muteToGroupType`, keeping its uid); `}` calls `endGroup`. The
 * `Namespace` record the commands decorate is bound to the group (D6).
 *
 * An empty descriptive container (and the one-line `{}` forms) is drawn as a leaf from its `}` on: transitional, the
 * parse-time stand-in for svek's `printGroups` muting an empty `PACKAGE` to `EMPTY_PACKAGE` at DOT export
 * (`svek/GraphvizImageBuilder.java:417-426`), which belongs to the svek umbrellas (#301, #303). The group stays a
 * group in the diagram; only the projection draws it as a leaf (`class-ast-from-diagram.ts`).
 *
 * Upstream (core, reached through `ClassDiagram`): ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:344-374
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandPackage.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandEndPackage.java
 */
import type { Entity } from '../../core/abel/Entity.js';
import { GroupType } from '../../core/abel/GroupType.js';
import { fromString } from '../../core/decoration/symbol/USymbols.js';
import { Display } from '../../core/klimt/creole/Display.js';
import type { Quark } from '../../core/plasma/Quark.js';
import { parentOf } from './ClassDiagram.js';
import type { Classifier, Namespace } from './ast.js';
import { groupIdOfQuark, namespaceRecordOf, newClassifierRecord, tickOf } from './class-parse-entities.js';
import type { ParseState } from './class-parse-state.js';

/** The one-line empty forms: `package X {}` keeps its display, `namespace X {}` shows its qualified name. */
export type EmptyBlockForm = 'package' | 'namespace';

/**
 * Whether a group has nothing filed under it and no group (or data-less parent) quark below it: the projection draws
 * such a group as a leaf once its `}` asked for it.
 */
export function isEmptyGroup(state: ParseState, group: Entity): boolean {
  const quark = group.getQuark();
  if (state.diagram.membersOf(quark).length > 0) return false;
  return !quark.getChildren().some(isGroupQuark);
}

function isGroupQuark(quark: Quark<Entity>): boolean {
  const data = quark.getData();
  return data === undefined ? quark.countChildren() > 0 : data.isGroup();
}

/** `gotoGroup` mutes a leaf in place: its leaf record leaves the classifiers and every group's member list (D6). */
function muteLeafRecord(state: ParseState, leaf: Entity): void {
  const record = state.diagram.classifierOf(leaf) ?? state.diagram.noteOf(leaf);
  state.diagram.unbindClassifier(leaf);
  state.diagram.unbindNote(leaf);
  if (record !== undefined) state.diagram.unfileMember(record.id);
}

/**
 * The display a new group's record starts with: the qualified name for `namespace X {}`
 * (`CommandNamespaceEmpty.java:83`), the given display, else the quark's name (`CommandPackage.java:110`).
 */
function recordDisplay(quark: Quark<Entity>, id: string, display: string, emptyForm: EmptyBlockForm | undefined) {
  if (emptyForm === 'namespace') return groupIdOfQuark(quark);
  return display === id && emptyForm === undefined ? quark.getName() : display;
}

/**
 * A group opener: `quarkInContext(false, id)` then `gotoGroup`. Returns the group's record, or undefined with
 * `state.executionRefusal` set. A re-entered group keeps its record; a fresh or muted one gets a new record whose
 * display follows {@link recordDisplay}, while a group built on a data-less parent quark keeps its name.
 */
export function openNamespaceBlock(
  state: ParseState,
  id: string,
  display: string,
  emptyForm?: EmptyBlockForm,
): Namespace | undefined {
  const d = state.diagram;
  // `CommandPackage.java:204` / `CommandNamespace.java:116`: the throwing lookup, a bad name the jar's crash page.
  const quark = d.quarkInContext(false, id);
  const existing = quark.getData();
  // A data-less quark with children is a parent an earlier name registered; one without is new (a lookup such as
  // `refuseExistingNamespace` may have registered it a moment ago).
  const fresh = existing === undefined && quark.countChildren() === 0;
  if (existing !== undefined && !existing.isGroup()) muteLeafRecord(state, existing);
  d.gotoGroup(undefined, quark, Display.getWithNewlines(d.getPragma(), display), GroupType.PACKAGE);
  const group = d.getCurrentGroup();
  if (existing?.isGroup() === true) return namespaceRecordOf(d, group);
  const shown = fresh || existing !== undefined ? recordDisplay(quark, id, display, emptyForm) : quark.getName();
  const record: Namespace = { id: groupIdOfQuark(quark), display: shown, quarkName: quark.getName(), classifiers: [] };
  d.bindNamespace(group, record);
  return record;
}

/** The symbol an opener names, on the group it just entered: `gotoGroup(..., USymbols.fromString(...))`
 *  (`CommandPackage.java:208-212`, `CommandPackageWithUSymbol.java:202`, `CucaDiagram.java:358-359`). */
export function setGroupSymbol(state: ParseState, name: string): void {
  const skin = state.diagram.getSkinParam();
  const symbol = fromString(name, skin.actorStyle(), skin.componentStyle(), skin.packageStyle());
  if (symbol !== null) state.diagram.getCurrentGroup().setUSymbol(symbol);
}

/** The group fields a group drawn as a leaf keeps (`Entity#muteToType` keeps the entity). */
function copyGroupFields(ns: Namespace, classifier: Classifier): void {
  if (ns.stereotype !== undefined) classifier.stereotype = ns.stereotype;
  if (ns.colorSpec !== undefined) classifier.color = ns.colorSpec;
  else if (ns.color !== undefined) classifier.color = ns.color;
  if (ns.url !== undefined) classifier.url = ns.url;
  if (ns.legend !== undefined) classifier.legend = ns.legend;
}

/**
 * Draws an empty group as a leaf from here on: a `descriptive` record with `collapsedGroup`, bound to the group and
 * filed under its parent, in bind order. Undefined when the group is not empty.
 */
export function collapseIfEmpty(state: ParseState, group: Entity): Classifier | undefined {
  if (!isEmptyGroup(state, group) || state.diagram.classifierOf(group) !== undefined) return undefined;
  const ns = namespaceRecordOf(state.diagram, group);
  const quark = group.getQuark();
  const classifier = newClassifierRecord(quark, 'descriptive', ns.display);
  classifier.id = ns.id;
  classifier.quarkName = ns.quarkName ?? ns.id;
  classifier.collapsedGroup = true;
  classifier.creationIndex = tickOf(group);
  copyGroupFields(ns, classifier);
  state.diagram.bindClassifier(group, classifier);
  state.diagram.fileMember(parentOf(quark), ns.id);
  return classifier;
}
