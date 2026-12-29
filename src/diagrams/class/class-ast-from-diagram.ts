/**
 * cmc D4: the `ClassDiagramAST` layout, ELK and render read, projected from the page's `ClassDiagram`.
 *
 * Classifiers are the bound records in bind order (creation order, the order `classifierIndex` kept); namespaces are
 * the group quarks in quark registration order (`Plasma#quarks`), each with `parentId` from its quark parent; notes are the note records in bind order; togethers come from the diagram's
 * together blocks; relationships are the link records in `getLinks()` order. `base` carries what the diagram does not
 * model yet (directives, annotations, sprites). Each record's `entity` is set where it has one.
 *
 * `ClassDiagram#checkFinalError` runs on the model before the projection (T7, D9; `class-final-error.ts` copies its
 * effects onto the records), then `getTextBlock`'s closing sweep: {@link sweepPhantomGroups} binds what it built.
 *
 * Upstream (core, reached through `ClassDiagram`): ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:461-464
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { Quark } from '../../core/plasma/Quark.js';
import type { ClassDiagramAST, Namespace, Relationship } from './ast.js';
import type { ClassDiagram } from './ClassDiagram.js';
import { groupIdOfQuark, namespaceRecordOf, parentIdOfQuark } from './class-parse-entities.js';

/** The record of a group quark: its group's, or a phantom's still waiting for its group. */
function groupRecord(diagram: ClassDiagram, quark: Quark<Entity>): Namespace | undefined {
  const data = quark.getData();
  if (data !== undefined) {
    if (!data.isGroup() || diagram.classifierOf(data) !== undefined) return undefined;
    return namespaceRecordOf(diagram, data);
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
  base.notes = [...diagram.getNoteRecords()];
  const engine = layoutEngineOf(diagram);
  if (engine !== undefined) base.layoutEngine = engine;
  return base;
}

/**
 * `getTextBlock`'s closing sweep (`CucaDiagram.java:464`), then each group it built bound to the phantom record of its
 * quark, so `Namespace.entity` is set before the empty groups collapse.
 */
export function sweepPhantomGroups(diagram: ClassDiagram): void {
  diagram.eventuallyBuildPhantomGroups(undefined);
  for (const group of diagram.groups()) diagram.namespaceOrClaimPhantom(group);
}
