/**
 * What the core model holds behind a class record. A record keeps the ids the commands read back; the stereotype,
 * colours, symbol, generic and container of a declaration live on its core entity, a member's visibility and modifiers
 * on the bodier's `Member`, a note's text and host on its entity and link. Tests assert on those through here.
 */
import { ColorType } from '../../src/core/abel/ColorType.js';
import type { Entity } from '../../src/core/abel/Entity.js';
import { LeafType } from '../../src/core/abel/LeafType.js';
import type { Link } from '../../src/core/abel/Link.js';
import type { USymbol } from '../../src/core/decoration/symbol/USymbol.js';
import { USymbols } from '../../src/core/decoration/symbol/USymbols.js';
import { MAGIC_SEPARATOR } from '../../src/core/plasma/Plasma.js';
import { BodierMap } from '../../src/core/cucadiagram/BodierMap.js';
import { Member as CoreMember } from '../../src/core/cucadiagram/Member.js';
import type { VisibilityModifier } from '../../src/core/skin/VisibilityModifier.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../../src/core/stereo/StereotypeDecoration.js';
import type { Classifier, ClassNote, Member, Namespace } from '../../src/diagrams/class/ast.js';
import type { ClassDiagram } from '../../src/diagrams/class/ClassDiagram.js';
import type { ClassLeafGeo } from './class-layout.js';
import { isMethodMember } from '../../src/diagrams/class/class-member-rows.js';
import { groupIdOfQuark, recordIdOf } from '../../src/diagrams/class/class-parse-entities.js';
import { hexOf } from './colour-hex.js';

function entityOf(record: { id: string; entity?: Entity }): Entity {
  if (record.entity === undefined) throw new Error(`no core entity behind ${record.id}`);
  return record.entity;
}

const diagramOf = (entity: Entity): ClassDiagram => entity.getDiagram() as ClassDiagram;

function symbolName(symbol: USymbol | undefined): string | undefined {
  const entry = Object.entries(USymbols).find(([, value]) => value === symbol);
  return entry?.[0].toLowerCase();
}

/** `<<a>><<b>>` without its outer guillemets, as the declaration wrote it. */
function stereotypeText(entity: Entity): string | undefined {
  const label = entity.getStereotype()?.getLabel(GUILLEMET_DOUBLE_COMPARATOR);
  return label === undefined ? undefined : label.replace(/^<</, '').replace(/>>$/, '');
}

/** The record id of the group holding `entity`, `undefined` at the root. */
function containerId(entity: Entity): string | undefined {
  const parent = entity.getParentContainer();
  return parent === undefined || parent.isRoot() ? undefined : recordIdOf(diagramOf(entity), parent);
}

export interface EntityView {
  readonly stereotype: string | undefined;
  /** The back colour, as `#RRGGBB`. */
  readonly color: string | undefined;
  /** The `USymbols` constant the entity answers `getUSymbol()` with, in lower case (`node`, `component2`). */
  readonly usymbol: string | undefined;
  /** The record id of the group that holds it. */
  readonly namespace: string | undefined;
  /** `Entity#getGeneric`, cut at its commas. */
  readonly typeParams: readonly string[];
  readonly typeParamsRawText: string | undefined;
  readonly tags: readonly string[];
  readonly url: string | undefined;
  /** `Entity#getVisibilityModifier`: the `+`/`-`/`#`/`~` written before the keyword. */
  readonly visibilityModifier: VisibilityModifier | undefined;
}

/** What the tests read of a core entity: a leaf's, a group's, or a group core muted to a leaf. */
export function viewOfEntity(entity: Entity): EntityView {
  const generic = entity.isGroup() ? undefined : entity.getGeneric();
  return {
    stereotype: stereotypeText(entity),
    color: hexOf(entity.getColors().getColor(ColorType.BACK)),
    usymbol: symbolName(entity.getUSymbol()),
    namespace: containerId(entity),
    typeParams: generic === undefined ? [] : generic.split(',').map((part) => part.trim()),
    typeParamsRawText: generic,
    tags: entity.stereotags().map((tag) => tag.getName()),
    url: entity.getUrl99()?.getUrl(),
    visibilityModifier: entity.getVisibilityModifier(),
  };
}

/** The core entity of a declaration or a group; `undefined` for no record. */
export function entityView(record: Classifier | Namespace): EntityView;
export function entityView(record: Classifier | Namespace | undefined): EntityView | undefined;
export function entityView(record: Classifier | Namespace | undefined): EntityView | undefined {
  return record === undefined ? undefined : viewOfEntity(entityOf(record));
}

export interface NoteView extends EntityView {
  /** One display line per `\n`. */
  readonly text: string;
  /** The record id of the entity the note's link reaches. */
  readonly target: string | undefined;
  /**
   * The side the note's link puts it on: host first is right (length 1) or bottom (length 2), note first is left or
   * top (`CommandFactoryNoteOnEntity.java:357-372`); a `TIPS` leaf names its side in its quark.
   */
  readonly position: 'left' | 'right' | 'top' | 'bottom' | undefined;
  /** The members a `TIPS` leaf holds a tip for, in the order written. */
  readonly ports: readonly string[];
}

function sideOf(entity: Entity, link: Link | undefined): NoteView['position'] {
  if (entity.getLeafType() === LeafType.TIPS) {
    const name = entity.getQuark().getName();
    return name.slice(name.lastIndexOf('$') + 1).toLowerCase() as NoteView['position'];
  }
  if (link === undefined) return undefined;
  const noteFirst = link.getEntity1() === entity;
  if (link.getLength() === 1) return noteFirst ? 'left' : 'right';
  return noteFirst ? 'top' : 'bottom';
}

/** The core entity of a note, and the other end of its link. */
export function noteView(note: ClassNote): NoteView;
export function noteView(note: ClassNote | undefined): NoteView | undefined;
export function noteView(note: ClassNote | undefined): NoteView | undefined {
  if (note === undefined) return undefined;
  const entity = note.entity ?? note.tipsEntity;
  if (entity === undefined) throw new Error(`no core entity behind ${note.id}`);
  const diagram = diagramOf(entity);
  const link = diagram.getLinks().find((l) => l.contains(entity));
  return {
    ...viewOfEntity(entity),
    text: [...entity.getDisplay()].map(String).join('\n'),
    target: link === undefined ? undefined : recordIdOf(diagram, link.getOther(entity)),
    position: sideOf(entity, link),
    ports: entity.getLeafType() === LeafType.TIPS ? [...entity.getTips().keys()] : [],
  };
}

export interface MemberView {
  /** The visibility character the line starts with. */
  readonly visibility: string | undefined;
  readonly visibilityExplicit: true | undefined;
  readonly isStatic: boolean;
  readonly isAbstract: boolean;
  readonly ownUrl: string | undefined;
}

const VISIBILITY_CHAR = /^\s*(?:\{[^}]*\}\s*)*([-+#~*])/;

/**
 * The core `Member` of each member record of `c`: the bodier's raw lines in order, each record taking the next line
 * that names it (`BodierLikeClassOrObject#getFieldsToDisplay` builds its members from the same lines).
 */
export function coreMembers(c: Classifier): Map<Member, { readonly line: string; readonly member: CoreMember }> {
  const raw = entityOf(c).getBodier().getRawBody();
  const found = new Map<Member, { line: string; member: CoreMember }>();
  let at = 0;
  for (const record of c.members) {
    while (at < raw.length && !raw[at]!.includes(record.name)) at++;
    const line = raw[at++];
    if (line === undefined) throw new Error(`no body line names ${record.name}`);
    found.set(record, { line, member: isMethodMember(record) ? CoreMember.method(line) : CoreMember.field(line) });
  }
  return found;
}

/** The core member behind member record `record` of `c`. */
export function memberView(c: Classifier, record: Member): MemberView {
  const found = coreMembers(c).get(record);
  if (found === undefined) throw new Error(`${record.name} is no member of ${c.id}`);
  const explicit = found.member.getVisibilityModifier() !== null;
  return {
    visibility: explicit ? VISIBILITY_CHAR.exec(found.line)?.[1] : undefined,
    visibilityExplicit: explicit ? true : undefined,
    isStatic: found.member.isStatic(),
    isAbstract: found.member.isAbstract(),
    ownUrl: found.member.getUrl()?.getUrl(),
  };
}

/** The rows of a map's `BodierMap`, as `[key, value]`. */
export function mapEntries(c: Classifier): [string, string][] {
  const bodier = entityOf(c).getBodier();
  if (!(bodier instanceof BodierMap)) throw new Error(`${c.id} is no map`);
  return [...bodier.getMap()];
}

/** What `EntityImageDescription` keeps of its entity (`leaf-entity-params.ts`). */
interface NamedSlice {
  readonly qualifiedName: string;
}

/**
 * The record id of a placed leaf or note, from the entity its core image holds: `AbstractEntityImage#getEntity`, or
 * the `entity` field of the images that are no `AbstractEntityImage` (description, json, map). An empty package
 * drawn as a leaf has no leaf record: it answers with its group id.
 */
export function leafId(leaf: ClassLeafGeo): string {
  const image = leaf.coreLeaf.image as unknown as { getEntity?: () => Entity; entity?: Entity | NamedSlice };
  const entity = typeof image.getEntity === 'function' ? image.getEntity() : image.entity;
  if (entity === undefined) throw new Error(`the image of ${leaf.uid} names no entity`);
  if ('qualifiedName' in entity) return entity.qualifiedName.split(MAGIC_SEPARATOR).join('.');
  return recordIdOf(diagramOf(entity), entity) ?? groupIdOfQuark(entity.getQuark());
}
