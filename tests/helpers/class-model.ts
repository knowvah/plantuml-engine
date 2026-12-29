/**
 * cmc T8: the core model behind a hand-built `ClassDiagramAST` (cmde `description-model.ts` precedent). Layout asks
 * each record's entity for its hidden, removed and portion answers, so a hand-built AST, which
 * has none, needs the diagram the parser would have built: one leaf per classifier with its body lines on the bodier,
 * then `lines` run as the class hide/show and remove/restore commands (`class-hide-commands.ts`).
 *
 * Mutates and returns `ast` (each classifier gains `entity`), as the parser's projection does.
 */
import type { Entity } from '../../src/core/abel/Entity.js';
import type { UmlSource } from '../../src/core/block-extractor.js';
import { Display } from '../../src/core/klimt/creole/Display.js';
import { PreprocessingArtifact } from '../../src/core/tim/PreprocessingArtifact.js';
import { EntityPortion } from '../../src/core/abel/EntityPortion.js';
import type { ClassDiagramAST, Classifier, Member } from '../../src/diagrams/class/ast.js';
import { createClassDiagram } from '../../src/diagrams/class/ClassDiagram.js';
import { beginPage, pageDiagramFactory, type UnboundAST } from '../../src/diagrams/class/class-page-finish.js';
import { runHideShowCommand, runRemoveRestoreCommand } from '../../src/diagrams/class/class-hide-commands.js';
import { leafTypeOf, newClassifierRecord } from '../../src/diagrams/class/class-parse-entities.js';
import type { ParseState } from '../../src/diagrams/class/class-parse-state.js';
import { isMethodMember } from '../../src/diagrams/class/class-member-rows.js';
import { VISIBILITY_PROBE_SUFFIX } from '../../src/diagrams/class/class-entity-attributes.js';
import { LeafType, isLikeClass } from '../../src/core/abel/LeafType.js';
import { VisibilityModifier } from '../../src/core/skin/VisibilityModifier.js';

const EMPTY_SOURCE: UmlSource = { lines: [], type: 'class' };

/** The body line a member was parsed from, close enough for `isMethod` and the visibility character. */
function bodyLine(member: Member): string {
  const visibility = member.visibilityExplicit === true ? member.visibility : '';
  const params = member.params === undefined ? '' : `(${member.params.join(', ')})`;
  const type = member.type === undefined ? '' : ` : ${member.type}`;
  return `${visibility}${member.name}${params}${type}`;
}

/** Builds the core model for `ast`, runs `lines` on it and binds it; see the module comment. */
export function withClassModel(ast: UnboundAST, lines: readonly string[] = []): ClassDiagramAST {
  const d = createClassDiagram(EMPTY_SOURCE, new PreprocessingArtifact());
  for (const c of ast.classifiers) {
    const quark = d.quarkInContext(true, c.id);
    const display = Display.getWithNewlines(d.getPragma(), c.display);
    const entity = d.reallyCreateLeaf(undefined, quark, display, leafTypeOf(c), undefined);
    for (const member of c.members) entity.getBodier().addFieldOrMethod(bodyLine(member));
    c.entity = entity;
  }
  const state = { diagram: d } as unknown as ParseState;
  for (const line of lines) if (!runHideShowCommand(state, line)) runRemoveRestoreCommand(state, line);
  return { ...ast, diagram: d };
}

/** What a classifier draws of its portions, from core: each compartment's member names, `null` when suppressed. */
export interface DrawnPortions {
  readonly circle: boolean;
  readonly stereotype: boolean;
  readonly fields: readonly string[] | null;
  readonly methods: readonly string[] | null;
}

/** Whether `c`'s entity has the member compartments `hide members` and a hidden visibility act on. */
function hasMemberBodier(c: Classifier): boolean {
  const type = c.entity?.getLeafType();
  return type !== undefined && (isLikeClass(type) || type === LeafType.OBJECT);
}

/** `CucaDiagram#showPortion` for `c`'s entity (`EntityImageClass.java:107-116`, `EntityImageClassHeader.java:104-108`). */
function portionShown(c: Classifier, portion: EntityPortion): boolean {
  const entity = c.entity;
  const memberPortion = portion === EntityPortion.FIELD || portion === EntityPortion.METHOD;
  if (entity === undefined || (memberPortion && !hasMemberBodier(c))) return true;
  return entity.getDiagram().showPortion(portion, entity);
}

/** The members `hide <visibility> members` leaves (`BodierLikeClassOrObject#getMethodsToDisplay`, `isHidden`). */
export function shownMembers(c: Classifier): Member[] {
  const hidden = hasMemberBodier(c)
    ? c.entity!.getDiagram().getHidesVisibilityModifier()
    : new Set<VisibilityModifier>();
  return c.members.filter((m) => {
    if (m.visibilityExplicit !== true) return true;
    const probe = `${m.visibility}${VISIBILITY_PROBE_SUFFIX}`;
    const modifier = VisibilityModifier.getVisibilityModifier(probe, !isMethodMember(m));
    return modifier === null || !hidden.has(modifier);
  });
}

/** {@link DrawnPortions} of `c` from its core entity (object leaves put every member in the fields). */
export function drawnOf(c: Classifier): DrawnPortions {
  const shown = shownMembers(c);
  const objectLike = c.kind === 'object';
  const rows = (methods: boolean): string[] =>
    shown.filter((m) => (objectLike ? !methods : isMethodMember(m) === methods)).map((m) => m.name);
  return {
    circle: portionShown(c, EntityPortion.CIRCLED_CHARACTER),
    stereotype: portionShown(c, EntityPortion.STEREOTYPE),
    fields: portionShown(c, EntityPortion.FIELD) ? rows(false) : null,
    methods: objectLike || !portionShown(c, EntityPortion.METHOD) ? null : rows(true),
  };
}

/**
 * A bare parse state over one fresh page diagram, as `parseClass` builds it before the first line: the diagram, an
 * empty AST sharing the diagram's record lists, no refusal. Commands under test run on it directly.
 */
export function newClassState(): ParseState {
  const newPage = pageDiagramFactory(EMPTY_SOURCE);
  const { diagram, styleDispatch } = newPage();
  const ast = beginPage(diagram, { classifiers: [], relationships: [], namespaces: [], notes: [] });
  return { ast, diagram, newPage, styleDispatch, pages: [] } as unknown as ParseState;
}

/** A `class` leaf named `name` in the current group, bound to its classifier record (the entity is `record.entity`). */
export function addClassLeaf(state: ParseState, name: string): Entity {
  const d = state.diagram;
  const quark = d.quarkInContext(true, name);
  const entity = d.reallyCreateLeaf(
    undefined,
    quark,
    Display.getWithNewlines(d.getPragma(), name),
    LeafType.CLASS,
    undefined,
  );
  d.bindClassifier(entity, newClassifierRecord(quark, 'class', name));
  return entity;
}

type Answer = (entity: Entity) => boolean;

/** The ids of `ast`'s records whose entity answers `answer`. */
function idsAnswering(ast: ClassDiagramAST, answer: Answer): Set<string> {
  const records = [
    ...ast.namespaces.map((ns) => [ns.id, ns.entity] as const),
    ...ast.classifiers.map((c) => [c.id, c.entity] as const),
    ...ast.notes.map((n) => [n.id, n.entity ?? n.tipsEntity] as const),
  ];
  return new Set(records.filter(([, e]) => e !== undefined && answer(e)).map(([id]) => id));
}

/** The records core hides (`Entity#isHidden`). */
export function hiddenClassIds(ast: ClassDiagramAST): Set<string> {
  return idsAnswering(ast, (e) => e.isHidden());
}

/** The records core removes (`Entity#isRemoved`). */
export function removedClassIds(ast: ClassDiagramAST): Set<string> {
  return idsAnswering(ast, (e) => e.isRemoved());
}
