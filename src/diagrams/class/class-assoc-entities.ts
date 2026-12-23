/**
 * Association classes through `ClassDiagram` (cmc T5, D6): `(A,B) .. C`, `C .. (A,B)` and `(A,B) .. (C,D)` resolve
 * their entities as `CommandLinkClass#executeArgSpecial1-3` do and call core `associationClass`, which creates the
 * association points and rewires the links (`insertPointBetween`, `Association#createNew`/`createInSecond`). The
 * records are projected from what that call changed in `getLinks()`: a removed link's record leaves the
 * list, each added link gets a record in `getLinks()` order, and each new point gets its circle record.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandLinkClass.java:396-497
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/objectdiagram/AbstractClassOrObjectDiagram.java:114-350
 */
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { Link } from '../../core/abel/Link.js';
import type { LinkType } from '../../core/decoration/LinkType.js';
import { Display } from '../../core/klimt/creole/Display.js';
import { eventuallyRemoveStartingAndEndingDoubleQuote } from '../../core/url/Url.js';
import type { Classifier, Relationship, RelationshipType } from './ast.js';
import { parentOf, type ClassDiagram } from './ClassDiagram.js';
import { resolveArrow } from './class-arrow-grammar.js';
import { boundEntityOf, classifierAt } from './class-ensure-classifier.js';
import { keepRelationship, NO_CLASS } from './class-link-entities.js';
import { arrowGroupsOf, getLinkType } from './class-link-type.js';
import { newClassifierRecord, recordIdOf, tickOf } from './class-parse-entities.js';
import { commandLocation, refuseExecution, refuseSyntax, type ParseState } from './class-parse-state.js';

/** `COUPLE`, `(A, B)`: its two members captured. @see CommandLinkClass.java:102 */
const COUPLE = String.raw`\(\s*([^(),]+?)\s*,\s*([^(),]+?)\s*\)`;
/** The arrow token between the ends, captured. */
const COUPLE_ARROW = String.raw`\s*([-.=<>|*ox]+)\s*`;
/** A single entity end (`ENT1`/`ENT2`), quoted or bare, captured. */
const COUPLE_ENTITY = String.raw`("[^"]*"|[^\s()]+)`;
/** The optional `: LABEL_LINK` tail, captured, to the end of the line. @see CommandLinkClass.java:165-170 */
const COUPLE_LABEL = String.raw`(?:\s*:\s*(.+?))?\s*$`;

/**
 * `(A, B) <arrow> C` (groups 1-2 couple, 3 arrow, 4 associated, 5 label) or `C <arrow> (A, B)` (6 associated,
 * 7 arrow, 8-9 couple, 10 label): `CommandLinkClass`'s `COUPLE1`/`ENT2` and `ENT1`/`COUPLE2` forms.
 * @see CommandLinkClass.java:104-109,118-178
 */
export const ASSOC_COUPLE_RE = new RegExp(
  `^${COUPLE}${COUPLE_ARROW}${COUPLE_ENTITY}${COUPLE_LABEL}|^${COUPLE_ENTITY}${COUPLE_ARROW}${COUPLE}${COUPLE_LABEL}`,
);

/** `(A,B) <arrow> (C,D)`: groups 1-2 and 4-5 the members, 3 the arrow, 6 the optional label. */
export const ASSOC_DOUBLE_COUPLE_RE = new RegExp(`^${COUPLE}${COUPLE_ARROW}${COUPLE}${COUPLE_LABEL}`);

/** What one couple command changed in `getLinks()`, and the records it touches. */
interface LinkDelta {
  readonly removed: readonly Link[];
  readonly added: readonly Link[];
}

function linkDelta(before: readonly Link[], after: readonly Link[]): LinkDelta {
  const kept = new Set(after);
  const had = new Set(before);
  return {
    removed: before.filter((l) => !kept.has(l)),
    added: after.filter((l) => !had.has(l)),
  };
}

/** The circle records of the points the call created, in creation order (D6, the old `__assocN` ids). */
function bindNewPoints(state: ParseState, added: readonly Link[]): Map<Entity, Classifier> {
  const d = state.diagram;
  const points = new Map<Entity, Classifier>();
  const fresh = added
    .flatMap((l) => [l.getEntity1(), l.getEntity2()])
    .filter((e) => e.getLeafType() === LeafType.POINT_FOR_ASSOCIATION && d.classifierOf(e) === undefined);
  for (const point of [...new Set(fresh)].sort((a, b) => tickOf(a) - tickOf(b))) {
    const quark = point.getQuark();
    const record = newClassifierRecord(quark, 'assoc-circle', '');
    record.id = `__assoc${d.countClassifiers('assoc-circle')}`;
    delete record.quarkName; // a point writes no entity comment; its links name it by `getName()` (`apointN`)
    d.bindClassifier(point, record);
    d.fileMember(parentOf(quark), record.id);
    points.set(point, record);
  }
  return points;
}

/** A link end's record id: a point's circle record, else the entity's own record. */
function endId(d: ClassDiagram, entity: Entity): string {
  return recordIdOf(d, entity) ?? entity.getQuark().getName();
}

/** The record of a link between an entity and a point, or two points. */
function pointLinkRecord(d: ClassDiagram, link: Link): Relationship {
  return {
    from: endId(d, link.getEntity1()),
    to: endId(d, link.getEntity2()),
    type: 'association',
    length: link.getLength(),
  };
}

/** Drops a removed link's record from the list; returns it (the subsumed association, or a re-inverted link). */
function dropRecord(state: ParseState, link: Link): Relationship | undefined {
  const rel = state.diagram.relationshipOf(link);
  if (rel === undefined) return undefined;
  const idx = state.ast.relationships.indexOf(rel);
  if (idx >= 0) state.ast.relationships.splice(idx, 1);
  return rel;
}

/**
 * `Entity#addPortShortName` for the subsumed link's ports: the halves rebuilt through the point carry no port
 * (`AbstractClassOrObjectDiagram.java:154-172,259-273`), but the entity keeps it (B2/SI17).
 */
function keepPorts(state: ParseState, removed: Link): void {
  const register = (entity: Entity, port: string | undefined): void => {
    const record = state.diagram.classifierOf(entity);
    if (port !== undefined && record !== undefined) (record.portShortNames ??= new Set()).add(port);
  };
  register(removed.getEntity1(), removed.getPortName1());
  register(removed.getEntity2(), removed.getPortName2());
}

/** The records of one `insertPointBetween`/`createNew`/`createInSecond` split; the subsumed link's ports stay registered. */
function projectHalves(state: ParseState, halves: readonly [Link, Link], subsumed: Link | undefined): void {
  if (subsumed !== undefined) keepPorts(state, subsumed);
  for (const half of halves) keepRelationship(state, half, pointLinkRecord(state.diagram, half));
}

/**
 * `createInSecond`'s re-inversion of the first association's associated link (`:326-330`): its record follows the
 * new link, its ends swapped.
 */
function reinvert(state: ParseState, old: Relationship, link: Link): void {
  [old.from, old.to] = [old.to, old.from];
  keepRelationship(state, link, old);
}

/** The couple's arrow: the core `LinkType` and the record's own type. */
interface CoupleArrow {
  readonly type: LinkType;
  readonly recordType: RelationshipType;
}

/** @see CommandLinkClass.java:499-518. Undefined for a token outside `CommandLinkClass`'s ARROW (the port's couple
 *  grammar is wider; upstream's regex rejects the line). */
export function coupleArrowOf(token: string): CoupleArrow | undefined {
  const g = arrowGroupsOf(token);
  if (g === undefined) return undefined;
  return { type: getLinkType(g), recordType: resolveArrow(token)?.type ?? 'association' };
}

/** The entity a couple member names: `quarkInContext(true, name).getData()`, or the "No class" refusal. */
function coupleMember(state: ParseState, raw: string): Entity | string {
  const name = eventuallyRemoveStartingAndEndingDoubleQuote(raw);
  const quark = state.diagram.quarkInContext(true, name);
  return quark.getData() ?? NO_CLASS + name;
}

/** The associated entity: its existing data, else a new `CLASS` leaf (`:410-414`, `:440-444`). */
function associedEntity(state: ParseState, raw: string): Entity {
  const quark = state.diagram.quarkInContext(true, eventuallyRemoveStartingAndEndingDoubleQuote(raw, '"'));
  const existing = quark.getData();
  if (existing !== undefined) return existing;
  return boundEntityOf(classifierAt(state, quark, { kind: 'class' }));
}

/** A couple line's parts: the couple's two names, the associated name, the arrow, the label, and the mode. */
export interface CoupleLine {
  readonly a: string;
  readonly b: string;
  readonly associed: string;
  readonly arrow: string;
  readonly label: string | undefined;
  readonly mode: 1 | 2;
}

/**
 * `executeArgSpecial1` (mode 1, `(A,B) .. C`) / `executeArgSpecial2` (mode 2, `C .. (A,B)`): both members must exist,
 * the associated entity is created when absent, then `associationClass(mode, ...)`; a third association on the same
 * couple is refused.
 */
export function executeCouple(state: ParseState, line: CoupleLine): void {
  const d = state.diagram;
  const arrow = coupleArrowOf(line.arrow);
  if (arrow === undefined) return refuseSyntax(state);
  const a = coupleMember(state, line.a);
  const b = coupleMember(state, line.b);
  if (typeof a === 'string') return refuseExecution(state, a);
  if (typeof b === 'string') return refuseExecution(state, b);
  const associed = associedEntity(state, line.associed);
  const label = Display.getWithNewlines(d.getPragma(), line.label ?? null);
  const before = [...d.getLinks()];
  if (!d.associationClass(commandLocation(state), line.mode, a, b, associed, arrow.type, label))
    return refuseExecution(state, 'Cannot have more than 2 assocications');
  projectAssociation(state, linkDelta(before, d.getLinks()));
}

/** A link the couple command removed, with the record it carried. */
interface RemovedLink {
  readonly link: Link;
  readonly rel: Relationship | undefined;
}

/** What one association's links after its two halves are projected against. */
interface CoupleProjection {
  readonly point: Entity;
  readonly circle: Classifier;
  readonly reinverted: RemovedLink | undefined;
}

/**
 * One `Association`'s delta, in `getLinks()` order: `createNew` adds the two halves and the associated link;
 * `createInSecond` adds the two halves, the re-inverted first associated link (when it started at its point), its own
 * associated link, then the invisible point-to-point link.
 */
function projectAssociation(state: ParseState, delta: LinkDelta): void {
  const first = [...bindNewPoints(state, delta.added)][0];
  const [entity1ToPoint, pointToEntity2, ...rest] = delta.added;
  if (first === undefined || entity1ToPoint === undefined || pointToEntity2 === undefined)
    throw new Error('IllegalStateException: an association adds its point, then its two halves first (:250-308)');
  const [point, circle] = first;
  const removedRecords = delta.removed.map((l) => ({ link: l, rel: dropRecord(state, l) }));
  const reinverted = removedRecords.find((r) => r.link.containsType(LeafType.POINT_FOR_ASSOCIATION));
  const subsumed = removedRecords.find((r) => r !== reinverted);
  projectHalves(state, [entity1ToPoint, pointToEntity2], subsumed?.link);
  for (const link of rest) projectRestLink(state, { point, circle, reinverted }, link);
  resyncLengths(state);
}

/**
 * One link after the halves: the invisible point-to-point link, the re-inverted first associated link, or this
 * association's own associated link.
 */
function projectRestLink(state: ParseState, c: CoupleProjection, link: Link): void {
  const d = state.diagram;
  if (link.isInvis()) {
    const other = link.getEntity1() === c.point ? link.getEntity2() : link.getEntity1();
    keepRelationship(state, link, { from: endId(d, other), to: c.circle.id, type: 'association', length: 1 });
  } else if (c.reinverted?.rel !== undefined && !link.contains(c.point)) {
    reinvert(state, c.reinverted.rel, link);
  } else {
    keepRelationship(state, link, pointLinkRecord(d, link));
  }
}

/**
 * `createSecondAssociation` shortens or lengthens the first association's links in place (`Link#setLength`,
 * `:242-246`); their records follow.
 */
function resyncLengths(state: ParseState): void {
  for (const link of state.diagram.getLinks()) {
    if (!link.containsType(LeafType.POINT_FOR_ASSOCIATION)) continue;
    const rel = state.diagram.relationshipOf(link);
    if (rel !== undefined) rel.length = link.getLength();
  }
}

/** A double couple line: both couples' names, the arrow and the label. */
export interface DoubleCoupleLine {
  readonly names: readonly [string, string, string, string];
  readonly arrow: string;
  readonly label: string | undefined;
}

/**
 * `executeArgSpecial3`: all four members must exist, then the four-entity `associationClass` (`:114-141`): two points
 * named first, both created, each couple split through its point, then the point-to-point link. A couple already
 * associated is refused ("Cannot link two associations points").
 */
export function executeDoubleCouple(state: ParseState, line: DoubleCoupleLine): void {
  const d = state.diagram;
  const arrow = coupleArrowOf(line.arrow);
  if (arrow === undefined) return refuseSyntax(state);
  const couples = doubleCoupleMembers(state, line.names);
  if (typeof couples === 'string') return refuseExecution(state, couples);
  const [[a1, b1], [a2, b2]] = couples;
  const label = Display.getWithNewlines(d.getPragma(), line.label ?? null);
  const before = [...d.getLinks()];
  const result = d.associationClass(commandLocation(state), a1, b1, a2, b2, arrow.type, label);
  if (!result.isOk()) return refuseExecution(state, result.getError());
  projectDoubleCouple(state, linkDelta(before, d.getLinks()), arrow, couples);
}

/** Both couples' four members, looked up in order, or the first "No class" refusal (`:480-486`). */
function doubleCoupleMembers(state: ParseState, names: DoubleCoupleLine['names']): Couples | string {
  const [a1, b1, a2, b2] = [
    coupleMember(state, names[0]),
    coupleMember(state, names[1]),
    coupleMember(state, names[2]),
    coupleMember(state, names[3]),
  ];
  if (typeof a1 === 'string') return a1;
  if (typeof b1 === 'string') return b1;
  if (typeof a2 === 'string') return a2;
  if (typeof b2 === 'string') return b2;
  return [
    [a1, b1],
    [a2, b2],
  ];
}

type Couples = readonly [readonly [Entity, Entity], readonly [Entity, Entity]];

/** The five links the four-entity `associationClass` adds: each couple's two halves, then the join (`:114-141`). */
type DoubleCoupleLinks = readonly [Link, Link, Link, Link, Link];

function isDoubleCoupleDelta(added: readonly Link[]): added is DoubleCoupleLinks {
  return added.length === 5;
}

/** One couple of a double couple: the two halves `insertPointBetween` added, and its members. */
interface CoupleSplit {
  readonly first: Link;
  readonly second: Link;
  readonly couple: readonly [Entity, Entity];
}

/** The double couple's delta: two splits (each subsuming its couple's last link, if any), then the join link. */
function projectDoubleCouple(state: ParseState, delta: LinkDelta, arrow: CoupleArrow, couples: Couples): void {
  const pointMap = bindNewPoints(state, delta.added);
  const [p1, p2] = [...pointMap.values()];
  const added = delta.added;
  if (p1 === undefined || p2 === undefined || !isDoubleCoupleDelta(added))
    throw new Error('IllegalStateException: associationClass4 adds two points and five links (:114-141)');
  const removed = [...delta.removed];
  for (const link of removed) dropRecord(state, link);
  const [h1a, h1b, h2a, h2b, join] = added;
  splitCouple(state, removed, { first: h1a, second: h1b, couple: couples[0] });
  splitCouple(state, removed, { first: h2a, second: h2b, couple: couples[1] });
  keepRelationship(state, join, { from: p1.id, to: p2.id, type: arrow.recordType, length: 1 });
}

/**
 * Projects one `insertPointBetween` (`:143-176`). Each removes the link it finds (`removeFoundOrNewLink`), so the
 * second split never sees the first one's: `removed` is mutated, a removed link consumed once.
 */
function splitCouple(state: ParseState, removed: Link[], s: CoupleSplit): void {
  const [ea, eb] = s.couple;
  const at = removed.findIndex((link) => link.isBetween(ea, eb));
  const subsumed = at < 0 ? undefined : removed.splice(at, 1)[0];
  projectHalves(state, [s.first, s.second], subsumed);
}
