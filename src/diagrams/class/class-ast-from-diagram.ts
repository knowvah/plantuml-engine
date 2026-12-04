/**
 * cmc D4: the `ClassDiagramAST` layout, ELK and render read, projected from the page's `ClassDiagram`.
 *
 * Classifiers are the bound records in bind order (creation order, the order `classifierIndex` kept); namespaces are
 * the group quarks in quark registration order (`Plasma#quarks`), each with `parentId` from its quark parent and
 * `creationIndex` from its uid tick; notes are the note records in bind order; togethers come from the diagram's
 * together blocks; relationships are the link records in `getLinks()` order. `base` carries what the diagram does not
 * model yet (directives, annotations, sprites). Each record's `entity` is set where it has one.
 *
 * `ClassDiagram#checkFinalError` runs on the model before the projection (T7, D9; `class-final-error.ts` copies its
 * effects onto the records), then `getTextBlock`'s closing sweep: {@link stampPhantomGroups} numbers what it built.
 *
 * Upstream (core, reached through `ClassDiagram`): ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:461-464
 */
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { Together } from '../../core/abel/Together.js';
import type { Quark } from '../../core/plasma/Quark.js';
import type { ClassDiagramAST, ClassNote, ClassTogether, Namespace, Relationship } from './ast.js';
import type { ClassDiagram } from './ClassDiagram.js';
import { groupIdOfQuark, namespaceRecordOf, parentIdOfQuark, tickOf } from './class-parse-entities.js';

/** The record of a group quark: its group's (with the uid tick), or a phantom's still waiting for its group. */
function groupRecord(diagram: ClassDiagram, quark: Quark<Entity>): Namespace | undefined {
  const data = quark.getData();
  if (data !== undefined) {
    if (!data.isGroup() || diagram.classifierOf(data) !== undefined) return undefined;
    const record = namespaceRecordOf(diagram, data);
    record.creationIndex = tickOf(data);
    return record;
  }
  if (quark.countChildren() === 0) return undefined;
  return diagram.phantomRecordOf(quark, () => ({
    id: groupIdOfQuark(quark),
    display: quark.getName(),
    quarkName: quark.getName(),
    classifiers: [],
  }));
}

/** Every group (and data-less parent) quark's record, in quark registration order. */
function namespacesOf(diagram: ClassDiagram): Namespace[] {
  const result: Namespace[] = [];
  for (const quark of diagram.quarks()) {
    if (quark.isRoot()) continue;
    const record = groupRecord(diagram, quark);
    if (record === undefined) continue;
    const parentId = parentIdOfQuark(quark);
    if (parentId !== null) record.parentId = parentId;
    record.classifiers = [...diagram.membersOf(quark)];
    result.push(record);
  }
  return result;
}

/** Adds `id` to `together`'s block once. */
function join(blocks: readonly Together[], result: ClassTogether[], together: Together | undefined, id: string): void {
  if (together === undefined) return;
  const block = result[blocks.indexOf(together)];
  if (block !== undefined && !block.members.includes(id)) block.members.push(id);
}

/**
 * The `together` blocks, in opening order. Members are the groups opened under a block, then the leaves, then the
 * notes, each in bind order: the entity's `getTogether()` (core sets it at creation), or for a synthetic record the
 * block current when it was added.
 */
function togethersOf(diagram: ClassDiagram): ClassTogether[] {
  const blocks = diagram.getTogetherBlocks();
  const idOf = (t: Together): string => `t${blocks.indexOf(t)}`;
  const result = blocks.map((t): ClassTogether => {
    const parent = t.getParent();
    return { id: idOf(t), members: [], ...(parent !== undefined ? { parentId: idOf(parent) } : {}) };
  });
  for (const group of diagram.boundGroups())
    join(blocks, result, group.getTogether(), groupIdOfQuark(group.getQuark()));
  for (const record of diagram.getClassifierRecords()) {
    const together = record.entity?.getTogether();
    join(blocks, result, together, record.id);
  }
  for (const note of diagram.getNoteRecords()) join(blocks, result, note.entity?.getTogether(), note.id);
  return result;
}

/**
 * A note record with its entity's uid tick (cmc T7): a tip group leader's `tipGroupPhantomIndex` is its `TIPS` leaf's
 * tick, any other note's `creationIndex` its `NOTE` leaf's (`abel/Entity.java:173`). A later tip of a group has no
 * entity of its own and keeps neither.
 */
function withEntityTick(note: ClassNote): ClassNote {
  const entity = note.entity;
  if (entity === undefined) return note;
  if (entity.getLeafType() === LeafType.TIPS) note.tipGroupPhantomIndex = tickOf(entity);
  else note.creationIndex = tickOf(entity);
  return note;
}

/**
 * The relationship records in `getLinks()` order: each link's bound record; a link with none (a note's, a tip's, a
 * magma link) projects nothing (cmc T7; on every snapshot input this equals the parse-time list).
 */
function relationshipsOf(diagram: ClassDiagram): Relationship[] {
  const result: Relationship[] = [];
  for (const link of diagram.getLinks()) {
    const record = diagram.relationshipOf(link);
    if (record !== undefined) result.push(record);
  }
  return result;
}

/**
 * The layout engine the page's pragmas chose (cmc T10): upstream sets two independent flags and tests `isUseElk()`
 * first (`CucaDiagram.java:478-481`), so a prior `layout elk` survives a later `layout smetana`.
 */
function layoutEngineOf(diagram: ClassDiagram): ClassDiagramAST['layoutEngine'] {
  if (diagram.isUseElk()) return 'elk';
  return diagram.isUseSmetana() ? 'smetana' : undefined;
}

/** Fills `base.classifiers`, `namespaces`, `relationships`, `notes`, `layoutEngine` (and `togethers`). */
export function classAstFromDiagram(diagram: ClassDiagram, base: ClassDiagramAST): ClassDiagramAST {
  base.classifiers = [...diagram.getClassifierRecords()];
  base.namespaces = namespacesOf(diagram);
  base.relationships = relationshipsOf(diagram);
  base.notes = diagram.getNoteRecords().map(withEntityTick);
  const engine = layoutEngineOf(diagram);
  if (engine !== undefined) base.layoutEngine = engine;
  if (diagram.getTogetherBlocks().length > 0) base.togethers = togethersOf(diagram);
  return base;
}

/**
 * `getTextBlock`'s closing sweep (`CucaDiagram.java:464`), then each phantom record numbered with the group the
 * sweep built for its quark.
 */
export function stampPhantomGroups(diagram: ClassDiagram, ast: ClassDiagramAST): void {
  diagram.eventuallyBuildPhantomGroups(undefined);
  for (const record of ast.namespaces) {
    if (record.creationIndex !== undefined) continue;
    const group = groupOfRecord(diagram, record);
    if (group !== undefined) record.creationIndex = tickOf(group);
  }
}

/** The group entity a phantom record's quark now holds (`namespaceOf` binds it to the record on the way). */
function groupOfRecord(diagram: ClassDiagram, record: Namespace): Entity | undefined {
  for (const quark of diagram.quarks()) {
    const data = quark.getData();
    if (data !== undefined && !quark.isRoot() && data.isGroup() && diagram.namespaceOrClaimPhantom(data) === record)
      return data;
  }
  return undefined;
}
