/**
 * cmc T8: the hidden, removed and portion answers class layout, ELK and the member rows read, from core through the
 * projection's back-pointers (cmde `description-visibility.ts` precedent): `Entity#isHidden`/`isRemoved` (the parent
 * chain, `CucaDiagram#isHidden`/`isRemoved` with the single-link note delegation, the `@unlinked` rule through
 * `Entity#isAloneAndUnlinked`), `Link#isRemoved`, `CucaDiagram#showPortion` and the hidden visibility modifiers the
 * bodier filters a member by.
 *
 * A record with no entity takes its parent's answer: a classifier or note its namespace's, a namespace its parent's,
 * a tip after the first on its (host, side) the `TIPS` leaf's (`ClassNote.tipsEntity`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/Entity.java:434-476
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/abel/Link.java:492-498
 * @see ~/git/plantuml/src/main/java/net/atmp/CucaDiagram.java:585-595
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/cucadiagram/BodierLikeClassOrObject.java:156-206
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { Link } from '../../core/abel/Link.js';
import type { CucaDiagram } from '../../core/cucadiagram/CucaDiagram.js';
import { EntityPortion } from '../../core/abel/EntityPortion.js';
import { LeafType, isLikeClass } from '../../core/abel/LeafType.js';
import { VisibilityModifier } from '../../core/skin/VisibilityModifier.js';
import { GroupType } from '../../core/abel/GroupType.js';
import type { ClassDiagramAST, ClassNote, Classifier, Member, Relationship } from './ast.js';
import { isMethodMember } from './class-member-rows.js';
import { parseMemberLine } from './class-member-parser.js';
import { VISIBILITY_PROBE_SUFFIX } from './class-entity-attributes.js';

type Answer = (entity: Entity) => boolean;

/** The ids `answer` holds for, each record without an entity inheriting its parent's answer. */
function collect(ast: ClassDiagramAST, answer: Answer): Set<string> {
  const out = new Set<string>();
  const inherited = (parent: string | undefined): boolean => parent !== undefined && out.has(parent);
  const own = (entity: Entity | undefined, parent: string | undefined): boolean =>
    entity === undefined ? inherited(parent) : answer(entity);
  // Quark registration order puts a parent namespace before its children.
  for (const ns of ast.namespaces) if (own(ns.entity, ns.parentId)) out.add(ns.id);
  for (const c of ast.classifiers) if (own(c.entity, c.namespace)) out.add(c.id);
  for (const n of ast.notes) if (own(n.entity ?? n.tipsEntity, n.namespace)) out.add(n.id);
  return out;
}

/** Ids of the classifiers, namespaces and notes core hides. */
export function hiddenClassIds(ast: ClassDiagramAST): Set<string> {
  return collect(ast, (e) => e.isHidden());
}

/** Ids of the classifiers, namespaces and notes core removes. */
export function removedClassIds(ast: ClassDiagramAST): Set<string> {
  return collect(ast, (e) => e.isRemoved());
}

/** `Link#isRemoved`: removed by its own stereotype or with either end; a record without a link, by its ends. */
export function isRelationshipRemoved(rel: Relationship, removed: ReadonlySet<string>): boolean {
  const link: Link | undefined = rel.link;
  if (link !== undefined) return link.isRemoved();
  return removed.has(rel.from) || removed.has(rel.to);
}

/**
 * The page without the records core removes, the port's form of the export-time `isRemoved()` skips
 * (`GraphvizImageBuilder.java:230,350,413`); the same object when nothing is removed. A surviving group's member list
 * drops its removed members.
 */
export function withoutRemoved(ast: ClassDiagramAST, removed: ReadonlySet<string>): ClassDiagramAST {
  const relationships = ast.relationships.filter((r) => !isRelationshipRemoved(r, removed));
  if (removed.size === 0 && relationships.length === ast.relationships.length) return ast;
  return {
    ...ast,
    classifiers: ast.classifiers.filter((c) => !removed.has(c.id)),
    notes: ast.notes.filter((n) => !removed.has(n.id)),
    relationships,
    namespaces: ast.namespaces
      .filter((ns) => !removed.has(ns.id))
      .map((ns) => ({ ...ns, classifiers: ns.classifiers.filter((id) => !removed.has(id)) })),
  };
}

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

function pushRank(ranks: number[], n: number | undefined): void {
  if (n !== undefined) ranks.push(n);
}

/** A removed note's own creation-index burn, plus its `GMN`/connector
 *  phantom slots (`phantomSlot`) and member-tip group phantom pair
 *  (`tipGroupPhantomIndex`) -- see {@link computeRemovedRanks}'s doc. */
function pushNoteRanks(ranks: number[], n: ClassNote, removed: ReadonlySet<string>): void {
  if (!removed.has(n.id)) return;
  pushRank(ranks, n.creationIndex);
  if (n.phantomSlot === true && n.creationIndex !== undefined) {
    ranks.push(n.creationIndex - 1, n.creationIndex + 1);
  }
  if (n.tipGroupPhantomIndex !== undefined) ranks.push(n.tipGroupPhantomIndex, n.tipGroupPhantomIndex + 1);
}

/** A removed relationship's own creation-index burn, plus its discarded
 *  pre-`getInv()` `Link` phantom slot (`phantomSlot`). */
function pushRelationshipRanks(ranks: number[], r: Relationship, removed: ReadonlySet<string>): void {
  if (!isRelationshipRemoved(r, removed)) return;
  pushRank(ranks, r.creationIndex);
  if (r.phantomSlot === true && r.creationIndex !== undefined) ranks.push(r.creationIndex - 1);
}

/**
 * cdd-T3 (A1 SB5): every shared-counter rank the records {@link withoutRemoved} drops had ALREADY been burned upstream. `remove`/`restore` is
 * an EXPORT-time skip there — `Entity`'s ctor (`abel/Entity.java:171`) and
 * `Link`'s (`abel/Link.java:135`) run at PARSE time, and
 * `GraphvizImageBuilder` only consults `isRemoved()` when it walks the
 * entities to print (`printEntities:350`, `printGroups:413`, `link:230`).
 * So a removed leaf leaves a HOLE in jar's numbering; this port's dense
 * re-numbering (`renderer-uid.ts`'s module doc comment) would close it.
 *
 * Returns the ranks to re-inject as uid-less phantoms, covering every burn
 * the dropped row carried ({@link pushNoteRanks}/{@link pushRelationshipRanks}).
 * Classifier-level standalone ranks (`subsumedLinkCreationIndex` and the
 * repeat-couple pair) are NOT re-injected here: they belong to the couple
 * circle that survives, not to the removed row.
 */
export function computeRemovedRanks(ast: ClassDiagramAST, removed: ReadonlySet<string>): number[] {
  const ranks: number[] = [];
  for (const c of ast.classifiers) if (removed.has(c.id)) pushRank(ranks, c.creationIndex);
  // cdd5 close-b5 (xamive): a removed GROUP burned its rank at parse time
  // too (abel/Entity.java:171) and is only skipped at export (printGroups:413).
  for (const ns of ast.namespaces) if (removed.has(ns.id)) pushRank(ranks, ns.creationIndex);
  for (const n of ast.notes) pushNoteRanks(ranks, n, removed);
  for (const r of ast.relationships) pushRelationshipRanks(ranks, r, removed);
  return ranks;
}

/**
 * `GraphvizImageBuilder#printGroups` mutes each empty `PACKAGE` group it draws as a leaf to `EMPTY_PACKAGE`
 * (`GraphvizImageBuilder.java:425-426`, `CucaDiagramFileMakerElk.java:320-322`) after its `isRemoved()` check and
 * before anything reads `isHidden()`, so `@unlinked` asks the leaf branch of `Entity#isAloneAndUnlinked` (its links),
 * not the group branch (its children). Here: every classifier record the page draws for a group entity.
 */
function muteEmptyPackages(ast: ClassDiagramAST): void {
  for (const c of ast.classifiers) {
    const entity = c.entity;
    if (entity?.isGroup() === true && entity.getGroupType() === GroupType.PACKAGE)
      entity.muteToType(LeafType.EMPTY_PACKAGE);
  }
}

/** What the export reads of the page: the surviving records, the ranks the removed ones burned, the hidden ids. */
export interface ExportVisibility {
  readonly effAst: ClassDiagramAST;
  readonly removedRanks: number[];
  readonly hiddenIds: ReadonlySet<string>;
}

/**
 * The page's removed and hidden answers in the export's order: removal first (the `isRemoved()` skips), then the
 * empty-package mute ({@link muteEmptyPackages}), then `isHidden()`. Mutates the core model as the Java export does.
 */
export function exportVisibility(pageAst: ClassDiagramAST): ExportVisibility {
  const removed = removedClassIds(pageAst);
  const effAst = withoutRemoved(pageAst, removed);
  const removedRanks = computeRemovedRanks(pageAst, removed);
  muteEmptyPackages(effAst);
  return { effAst, removedRanks, hiddenIds: hiddenClassIds(effAst) };
}
