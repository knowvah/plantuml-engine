/**
 * The class commands' entity creation through `ClassDiagram` (cmc T4a/T4b, D4/D6): every leaf and group a command
 * names resolves its quark with core `quarkInContextSafe` and is created with `reallyCreateLeaf` or `gotoGroup`, in
 * the order the Java does. The `Classifier`/`Namespace` record the command fills is bound to the entity
 * (`ClassDiagram#bindClassifier`/`bindNamespace`) for the fields layout reads that the entity does not hold yet.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateClass.java:179-213
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandLinkClass.java:318-343
 * Upstream (core, reached through `ClassDiagram`): ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:218-286
 */
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { USymbol } from '../../core/decoration/symbol/USymbol.js';
import { fromString } from '../../core/decoration/symbol/USymbols.js';
import { Display } from '../../core/klimt/creole/Display.js';
import { MAGIC_SEPARATOR } from '../../core/plasma/Plasma.js';
import type { Quark } from '../../core/plasma/Quark.js';
import type { ClassNote, Classifier, ClassifierKind, Namespace } from './ast.js';
import { parentOf, type ClassDiagram } from './ClassDiagram.js';
import { BRANCH_KEYWORD } from './class-like-kinds.js';
import { commandLocation, refuseExecution, type ParseState } from './class-parse-state.js';

/** The uid prefix, three letters in both forms: `"ent"` (`abel/Entity.java:173`) and `"lnk"` (`abel/Link.java:135`). */
const UID_PREFIX_LENGTH = 3;

/** An entity's or link's `cpt1` tick: `ent0012` is 12 (the uid its constructor drew). @see abel/Entity.java:171 */
export function tickOf(element: { getUid(): string }): number {
  return Number(element.getUid().slice(UID_PREFIX_LENGTH));
}

/**
 * A quark's record id: its qualified name, joined with the separator in force when each segment was created. A
 * segment created under `set separator none` joins with `Plasma.MAGIC_SEPARATOR`, which a record id never carries:
 * the id starts after the last one, as `set separator none` ids have always been the bare name.
 */
export function idOfQuark(quark: Quark<Entity>): string {
  const qualified = quark.getQualifiedName();
  return qualified.slice(qualified.lastIndexOf(MAGIC_SEPARATOR) + 1);
}

/**
 * A group quark's record id: its qualified name with each `Plasma.MAGIC_SEPARATOR` read as `.`, the name the jar
 * writes as the cluster's `data-qualified-name` (`Cluster.java:338`) for a group nested under `set separator none`
 * (`namespace f1 { namespace f2 {` is `f1.f2`, cilibi-66-tasa181), and the id such a namespace always had here.
 */
export function groupIdOfQuark(quark: Quark<Entity>): string {
  return quark.getQualifiedName().split(MAGIC_SEPARATOR).join('.');
}

/** The record id of the group quark holding `quark`, or null at the root. */
export function parentIdOfQuark(quark: Quark<Entity>): string | null {
  const parent = quark.getParent();
  return parent === undefined || parent.isRoot() ? null : groupIdOfQuark(parent);
}

/**
 * The quark `full` names in the current group, or undefined with the command's execution error set: a `Failable`
 * refusal (`Bad name since . is a separator`, `Not a package: x`). `keepScore` is false where the Java drops the
 * score (`CommandLinkClass.java:326-331`).
 * Upstream (core, reached through `ClassDiagram`): ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:249-286
 */
export function quarkOf(state: ParseState, reuse: boolean, full: string, keepScore = true): Quark<Entity> | undefined {
  const safe = state.diagram.quarkInContextSafe(reuse, full);
  if (!safe.isFail()) return safe.get();
  refuseExecution(state, safe.getError(), keepScore ? safe.getScore() : 0);
  return undefined;
}

/** A record kind's upstream `LeafType` (the `TYPE` keyword each creating command passes). @see abel/LeafType.java */
const LEAF_TYPE_OF_KIND: Readonly<Record<ClassifierKind, LeafType>> = {
  class: LeafType.CLASS,
  abstract: LeafType.ABSTRACT_CLASS,
  interface: LeafType.INTERFACE,
  enum: LeafType.ENUM,
  annotation: LeafType.ANNOTATION,
  object: LeafType.OBJECT,
  map: LeafType.MAP,
  json: LeafType.JSON,
  entity: LeafType.ENTITY,
  protocol: LeafType.PROTOCOL,
  struct: LeafType.STRUCT,
  exception: LeafType.EXCEPTION,
  metaclass: LeafType.METACLASS,
  stereotype: LeafType.STEREOTYPE,
  dataclass: LeafType.DATACLASS,
  record: LeafType.RECORD,
  circle: LeafType.CIRCLE,
  descriptive: LeafType.DESCRIPTION,
  usecase: LeafType.USECASE,
  state: LeafType.STATE,
  association: LeafType.ASSOCIATION,
  'assoc-circle': LeafType.POINT_FOR_ASSOCIATION,
  lollipop: LeafType.LOLLIPOP_FULL,
};

/**
 * The keywords whose `LeafType` is not their kind's, and that carry no `USymbol`. `diamond` is `LeafType.getLeafType`'s
 * "DIAMOND" prefix (`abel/LeafType.java:76-77`), the leaf `EntityImageBranch` draws (`GeneralImageBuilder.java:156-157`).
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateElementFull2.java:240-256
 */
const LEAF_TYPE_OF_KEYWORD: ReadonlyMap<string, LeafType> = new Map([
  [BRANCH_KEYWORD, LeafType.STATE_CHOICE],
  ['port', LeafType.PORTIN],
  ['portin', LeafType.PORTIN],
  ['portout', LeafType.PORTOUT],
  ['usecase/', LeafType.USECASE_BUSINESS],
]);

/** The `LeafType` a creating command passes: its keyword's, else its kind's. */
export function leafTypeOf(creation: Pick<LeafCreation, 'kind' | 'usymbol'>): LeafType {
  const ofKeyword = LEAF_TYPE_OF_KEYWORD.get(creation.usymbol?.toLowerCase() ?? '');
  return ofKeyword ?? LEAF_TYPE_OF_KIND[creation.kind];
}

/** A descriptive keyword's `USymbol` (`USymbols.fromString`, D3), undefined for every other kind. */
export function usymbolOf(diagram: ClassDiagram, keyword: string | undefined): USymbol | undefined {
  if (keyword === undefined || LEAF_TYPE_OF_KEYWORD.has(keyword.toLowerCase())) return undefined;
  return fromString(keyword, diagram.getSkinParam()) ?? undefined;
}

/** A fresh record for a leaf of `kind` at `quark` (the fields `makeClassifier` always set). */
export function newClassifierRecord(quark: Quark<Entity>, kind: ClassifierKind, display: string): Classifier {
  const nsId = parentIdOfQuark(quark);
  return {
    id: idOfQuark(quark),
    display,
    kind,
    quarkName: quark.getName(),
    typeParams: [],
    members: [],
    ...(nsId !== null ? { namespace: nsId } : {}),
  };
}

/** Options of {@link createLeafRecord}. */
export interface LeafCreation {
  readonly kind: ClassifierKind;
  /** The display the command passes; the quark's name when absent (`CommandCreateClass.java:199-201`). */
  readonly display?: string | undefined;
  /** A descriptive leaf's keyword, resolved to its `USymbol` (D3). */
  readonly usymbol?: string | undefined;
}

/**
 * `reallyCreateLeaf` for a data-less quark, then the record bound to the new entity and filed under its quark parent.
 * Core ticks `cpt1`, sets `lastEntity` and `together`, and runs the like-class phantom sweep.
 * Upstream (core, reached through `ClassDiagram`): ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:218-245
 */
export function createLeafRecord(state: ParseState, quark: Quark<Entity>, creation: LeafCreation): Classifier {
  const d = state.diagram;
  const record = newClassifierRecord(quark, creation.kind, creation.display ?? quark.getName());
  const display = Display.getWithNewlines(d.getPragma(), record.display);
  const usymbol = usymbolOf(d, creation.usymbol);
  const entity = d.reallyCreateLeaf(commandLocation(state), quark, display, leafTypeOf(creation), usymbol);
  d.bindClassifier(entity, record);
  d.fileMember(parentOf(quark), record.id);
  return record;
}

/** A group's record: the bound one, else a default bound now (a phantom group the like-class sweep created). */
export function namespaceRecordOf(diagram: ClassDiagram, group: Entity): Namespace {
  const bound = diagram.namespaceOrClaimPhantom(group);
  if (bound !== undefined) return bound;
  const quark = group.getQuark();
  const record: Namespace = {
    id: groupIdOfQuark(quark),
    display: quark.getName(),
    quarkName: quark.getName(),
    classifiers: [],
  };
  diagram.bindNamespace(group, record);
  return record;
}

/** The record of the entity `quark` holds: its leaf record, its group record, or undefined (a NOTE, or no data). */
export function recordIdOf(diagram: ClassDiagram, entity: Entity): string | undefined {
  if (entity.isGroup()) return groupIdOfQuark(entity.getQuark());
  return (diagram.classifierOf(entity) ?? diagram.noteOf(entity))?.id;
}

/**
 * Files record `id` under `group` (D6): the quark the note was created in, when it holds a group or is a data-less
 * parent of other quarks. The root, and a quark holding a leaf, file nothing.
 */
export function fileUnder(diagram: ClassDiagram, group: Quark<Entity>, id: string): void {
  if (group.isRoot()) return;
  const data = group.getData();
  if (data === undefined ? group.countChildren() > 0 : data.isGroup()) diagram.fileMember(group, id);
}

/** The record an entity is bound to: its leaf, note or group record (D6). */
export function recordOfEntity(diagram: ClassDiagram, entity: Entity): Classifier | ClassNote | Namespace {
  if (entity.isGroup()) return namespaceRecordOf(diagram, entity);
  const record = diagram.classifierOf(entity) ?? diagram.noteOf(entity);
  if (record === undefined) throw new Error(`IllegalStateException: no record for ${entity.getUid()}`);
  return record;
}
