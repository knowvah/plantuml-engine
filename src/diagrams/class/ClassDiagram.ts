/**
 * `ClassDiagram`: the class diagram (class, object, map, json, and descriptive leaves under `allowmixing`), an
 * `AbstractClassOrObjectDiagram` whose commands build its model through core's quark namespace, entity factory, group
 * stack and link list (cmc D2).
 *
 * The skin param is built by the factory (the state and description precedent, `createDescriptionDiagram`); upstream
 * builds it in `TitledDiagram`'s constructor. It also answers the symbol styles and the attribute icon size the
 * commands read (D3, `class-skin-param.ts`). One diagram per page (D7): `newpage` builds a fresh one.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/ClassDiagram.java:49-101
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/ClassDiagramFactory.java:95-98
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { Link } from '../../core/abel/Link.js';
import type { Together } from '../../core/abel/Together.js';
import { createAnnotations, type DiagramAnnotations } from '../../core/annotations/index.js';
import type { Quark } from '../../core/plasma/Quark.js';
import { CommandExecutionResult } from '../../core/command/CommandExecutionResult.js';
import { AbstractClassOrObjectDiagram } from '../../core/objectdiagram/AbstractClassOrObjectDiagram.js';
import type { ScaleSpec } from '../../core/scale-command.js';
import { PragmaKey } from '../../core/skin/PragmaKey.js';
import { createSpriteRegistry, type SpriteRegistry } from '../../core/sprite-registry.js';
import { createStyleDispatch, type StyleDispatch } from '../../core/style/style-dispatch.js';
import type { Previous, UmlSource } from '../../core/TitledDiagram.js';
import { OptionKey } from '../../core/tim/EaterOption.js';
import type { PreprocessingArtifact } from '../../core/tim/PreprocessingArtifact.js';
import type { ClassDiagramAST, Namespace, Relationship } from './ast.js';
import type { Classifier, ClassifierKind } from './class-classifier-ast.js';
import type { ClassNote } from './class-note-decl-ast.js';
import { ClassSkinParam } from './class-skin-param.js';

/** `checkIfPackageHierarchyIsOk`'s error prefix. @see ClassDiagram.java:95 */
const BAD_HIERARCHY = 'Bad hierarchy for class ';

/** @see ClassDiagram.java:49 */
export class ClassDiagram extends AbstractClassOrObjectDiagram {
  private readonly skinParam: ClassSkinParam;

  /** @see ClassDiagram.java:55 */
  // Code review: ClassDiagram.allowMixing is not the live flag; the parser gates on ParseState.allowMixing
  // (class-command-directives.ts:88), so this field is always false in production. Revisit if any command starts
  // reading diagram.isAllowMixing() or the ParseState flag is retired.
  private allowMixing = false;

  /** Counted, never read upstream either. @see ClassDiagram.java:65 */
  private useLayoutExplicit = 0;

  /**
   * Transitional (cmc D6), removed with D4's projection (#301/#303): every `Classifier` record, in bind order (the
   * order the projection lists `classifiers`). `bindClassifier` is the only writer, so every record has its entity
   * (the assoc point and lollipop records included).
   */
  private readonly classifierRecords: Classifier[] = [];

  /** Transitional (cmc D6): the record each leaf (or collapsed empty group) is bound to. */
  private readonly classifierByEntity = new Map<Entity, Classifier>();

  /** Transitional (cmc D6): the first bound record of each id, so `recordById` is a lookup, not a scan. */
  private readonly classifierById = new Map<string, Classifier>();

  /** Transitional (cmc D6): how many bound records of each kind, the `__assocN`/`__lolN` id counters. */
  private readonly classifierCountByKind = new Map<ClassifierKind, number>();

  /** Transitional (cmc D6): the record each group is bound to. */
  private readonly namespaceByEntity = new Map<Entity, Namespace>();

  /** Transitional (cmc D6): every `ClassNote` record, in bind order, and the one each NOTE leaf is bound to. */
  private readonly noteRecords: ClassNote[] = [];
  private readonly noteByEntity = new Map<Entity, ClassNote>();

  /** Transitional (cmc D6): the record each kept link was built with. */
  private readonly relationshipByLink = new Map<Link, Relationship>();

  /**
   * Transitional (cmc D6): the record ids filed under each group quark, in the order they were filed (the projected
   * `Namespace.classifiers`). Upstream's group holds its children through the quark tree only; the record order
   * survives here until the projection retires (#301/#303).
   */
  private readonly members = new Map<Quark<Entity>, string[]>();

  /** Transitional (cmc D6): every `together` block opened, in order, so the projection lists the empty ones too. */
  private readonly togetherBlocks: Together[] = [];

  /** Transitional (cmc D6): the record of a group quark that has no entity yet (a phantom the sweep has not built). */
  private readonly phantomRecords = new Map<Quark<Entity>, Namespace>();

  /**
   * `TitledDiagram`'s title, caption, legend, header, footer and mainframe (`TitledDiagram.java:91-97`). The page's
   * AST holds the same object, which the annotation commands write (`class-page-finish.ts#beginPage`).
   */
  annotations: DiagramAnnotations = createAnnotations();

  /** `AbstractDiagram#setScale` (`AbstractDiagram.java:195-197`), read by the exporter; set as the page is finished. */
  scale: ScaleSpec | undefined;

  /** @see ClassDiagram.java:51-53 */
  constructor(
    source: UmlSource,
    previous: Previous | undefined,
    preprocessing: PreprocessingArtifact,
    skinParam: ClassSkinParam,
  ) {
    super(source, 'CLASS', previous, preprocessing);
    this.skinParam = skinParam;
  }

  override getSkinParam(): ClassSkinParam {
    return this.skinParam;
  }

  /**
   * `skinParam.handwritten()`, else `!option handwritten` through the artifact.
   * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/TitledDiagram.java:113-118
   */
  isHandwritten(): boolean {
    if (this.skinParam.getValue('handwritten')?.toLowerCase() === 'true') return true;
    return this.preprocessing.getOptions().get(OptionKey.HANDWRITTEN)?.toLowerCase() === 'true';
  }

  /** @see ClassDiagram.java:57-59 */
  setAllowMixing(allowMixing: boolean): void {
    this.allowMixing = allowMixing;
  }

  /** @see ClassDiagram.java:61-63 */
  isAllowMixing(): boolean {
    return this.allowMixing;
  }

  /** @see ClassDiagram.java:67-70 */
  layoutNewLine(): void {
    this.useLayoutExplicit++;
    this.incRawLayout();
  }

  /** Binds a leaf (or an empty group drawn as a leaf) to its record, appended in bind order (D6). */
  bindClassifier(entity: Entity, record: Classifier): void {
    this.classifierByEntity.set(entity, record);
    this.classifierRecords.push(record);
    if (!this.classifierById.has(record.id)) this.classifierById.set(record.id, record);
    this.classifierCountByKind.set(record.kind, this.countClassifiers(record.kind) + 1);
    record.entity = entity;
  }

  /** Drops the leaf record of an entity `gotoGroup` muted to a group (D6). */
  unbindClassifier(entity: Entity): void {
    const record = this.classifierByEntity.get(entity);
    if (record === undefined) return;
    this.classifierByEntity.delete(entity);
    removeRecord(this.classifierRecords, record);
    this.classifierCountByKind.set(record.kind, this.countClassifiers(record.kind) - 1);
    if (this.classifierById.get(record.id) !== record) return;
    this.classifierById.delete(record.id);
    const next = this.classifierRecords.find((c) => c.id === record.id);
    if (next !== undefined) this.classifierById.set(record.id, next);
  }

  /** The first bound record whose id is `id` (D6). */
  classifierWithId(id: string): Classifier | undefined {
    return this.classifierById.get(id);
  }

  /** How many records of `kind` are bound (D6). */
  countClassifiers(kind: ClassifierKind): number {
    return this.classifierCountByKind.get(kind) ?? 0;
  }

  /** The record bound to a leaf (D6). */
  classifierOf(entity: Entity): Classifier | undefined {
    return this.classifierByEntity.get(entity);
  }

  /** Binds a kept link's record (D6). */
  bindRelationship(link: Link, record: Relationship): void {
    this.relationshipByLink.set(link, record);
  }

  /** The record a link was kept with. */
  relationshipOf(link: Link): Relationship | undefined {
    return this.relationshipByLink.get(link);
  }

  /**
   * Transitional (cmc D6): points the parse-time AST's `classifiers` and `notes` at the record lists, so the commands
   * that still read them mid-parse (a closed note block's `$tag`s) see the bound records.
   */
  shareRecordsWith(ast: ClassDiagramAST): void {
    ast.classifiers = this.classifierRecords;
    ast.notes = this.noteRecords;
  }

  /** Every classifier record, in bind order (D6). */
  getClassifierRecords(): readonly Classifier[] {
    return this.classifierRecords;
  }

  /** Binds a group to its record (D6). */
  bindNamespace(entity: Entity, record: Namespace): void {
    this.namespaceByEntity.set(entity, record);
    record.entity = entity;
  }

  /**
   * The record bound to a group, or the one its quark held before the group existed (D6). Not a pure query: a phantom
   * record found this way is bound to the group on the spot, which appends the group to `boundGroups`.
   */
  namespaceOrClaimPhantom(entity: Entity): Namespace | undefined {
    const bound = this.namespaceByEntity.get(entity);
    if (bound !== undefined) return bound;
    const phantom = this.phantomRecords.get(entity.getQuark());
    if (phantom !== undefined) this.bindNamespace(entity, phantom);
    return phantom;
  }

  /** Every group bound to a record, in bind order (D6). */
  boundGroups(): readonly Entity[] {
    return [...this.namespaceByEntity.keys()];
  }

  /** The record of a data-less group quark, made on first request (D6). */
  phantomRecordOf(quark: Quark<Entity>, make: () => Namespace): Namespace {
    let record = this.phantomRecords.get(quark);
    if (record === undefined) {
      record = make();
      this.phantomRecords.set(quark, record);
    }
    return record;
  }

  /** Binds a NOTE (or TIPS) leaf to its record, appended in bind order (D6). */
  bindNote(entity: Entity | undefined, record: ClassNote): void {
    if (entity !== undefined) {
      this.noteByEntity.set(entity, record);
      record.entity = entity;
    }
    this.noteRecords.push(record);
  }

  /** Drops the record of a NOTE leaf `gotoGroup` muted to a group (D6): the group keeps the note's display. */
  unbindNote(entity: Entity): void {
    const record = this.noteByEntity.get(entity);
    if (record === undefined) return;
    this.noteByEntity.delete(entity);
    removeRecord(this.noteRecords, record);
  }

  /** The record bound to a NOTE leaf (D6). */
  noteOf(entity: Entity): ClassNote | undefined {
    return this.noteByEntity.get(entity);
  }

  /** Records that a later tip was put on the `TIPS` leaf `tips` (`putTip`, D6). */
  bindTipMember(record: ClassNote, tips: Entity): void {
    record.tipsEntity = tips;
  }

  /** Every note record, in bind order (D6). */
  getNoteRecords(): readonly ClassNote[] {
    return this.noteRecords;
  }

  /** Files record `id` under group quark `group` (D6); the root files nothing, as the AST has no root record. */
  fileMember(group: Quark<Entity>, id: string): void {
    if (group.isRoot()) return;
    const list = this.members.get(group);
    if (list === undefined) this.members.set(group, [id]);
    else list.push(id);
  }

  /** Removes `id` from every group it was filed under (D6; a leaf `gotoGroup` mutes). */
  unfileMember(id: string): void {
    for (const list of this.members.values()) {
      const pos = list.indexOf(id);
      if (pos !== -1) list.splice(pos, 1);
    }
  }

  /** The record ids filed under `group`, in filing order (D6). */
  membersOf(group: Quark<Entity>): readonly string[] {
    return this.members.get(group) ?? [];
  }

  /** Every `together` block opened, in order (D6). */
  getTogetherBlocks(): readonly Together[] {
    return this.togetherBlocks;
  }

  /** Core `gotoTogether`, then the D6 record of the block. @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:339-342 */
  override gotoTogether(): CommandExecutionResult {
    const result = super.gotoTogether();
    const together = this.currentTogether();
    if (together !== undefined) this.togetherBlocks.push(together);
    return result;
  }

  /**
   * Every link sharing its ends with a length-1 link becomes length 1 (`Link#setLength`, in place); packs the packages
   * when `!pragma useIntermediatePackages false`; applies the single strategy. `super.checkFinalError()` is
   * `AbstractDiagram`'s `null` (`AbstractDiagram.java:162-164`).
   * @see ClassDiagram.java:73-89
   */
  checkFinalError(): string | undefined {
    for (const link of this.getLinks()) {
      const len = link.getLength();
      if (len === 1)
        for (const link2 of this.getLinks())
          if (link2.sameConnections(link) && link2.getLength() !== 1) link2.setLength(1);
    }

    if (this.getPragma().isFalse(PragmaKey.USE_INTERMEDIATE_PACKAGES)) this.packSomePackage();

    this.applySingleStrategy();
    return undefined;
  }

  /**
   * Refuses a class whose quark path runs through a leaf.
   * @see ClassDiagram.java:91-99
   */
  checkIfPackageHierarchyIsOk(entity: Entity): CommandExecutionResult {
    let current = parentOf(entity.getQuark());
    while (!current.isRoot()) {
      const data = current.getData();
      if (data !== undefined && !data.isGroup())
        return CommandExecutionResult.error(BAD_HIERARCHY + entity.getQuark().getQualifiedName());
      current = parentOf(current);
    }
    return CommandExecutionResult.ok();
  }
}

/**
 * A non-root quark's parent. Java's `Quark#getParent` returns null only on the root (`plasma/Quark.java:68-70`, `isRoot` at `:92-94`), which
 * no caller passes: entities never sit on the root, and the loops above stop at it.
 */
export function parentOf(quark: Quark<Entity>): Quark<Entity> {
  const parent = quark.getParent();
  if (parent === undefined) throw new Error('IllegalStateException: the root quark has no parent');
  return parent;
}

/**
 * The factory's `createEmptyDiagram`: a fresh diagram with the block's skin param. `sprites` is the registry the parse
 * fills, which `skinParam.getSprite` reads (`SkinParam.java:819-836`).
 * @see ClassDiagramFactory.java:95-98
 */
export function createClassDiagram(
  source: UmlSource,
  preprocessing: PreprocessingArtifact,
  previous?: Previous,
  dispatch: StyleDispatch = createStyleDispatch({}),
  sprites: SpriteRegistry = createSpriteRegistry(),
): ClassDiagram {
  const skinParam = new ClassSkinParam({
    style: dispatch.style,
    skinparam: dispatch.skinparam,
    sprites,
    options: preprocessing.getOptions(),
  });
  return new ClassDiagram(source, previous, preprocessing, skinParam);
}

/** Removes `record` from a bound-record list; the map and the list are written together, so a miss is a broken bind. */
function removeRecord<T>(records: T[], record: T): void {
  const at = records.indexOf(record);
  if (at < 0) throw new Error('IllegalStateException: a bound record is missing from its record list');
  records.splice(at, 1);
}
