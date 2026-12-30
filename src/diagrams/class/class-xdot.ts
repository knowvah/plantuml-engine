/**
 * What a class or an object diagram says of its elements to the xdot export (ADR-004, decision 5; #428): the
 * author's word for each kind. The picture itself is core's, drawn as the SVG is
 * (`core/xdot-export/titled-xdot-picture.ts`).
 *
 * Upstream PlantUML has no such output.
 */
import type { Entity } from '../../core/abel/Entity.js';
import { EntityPortion } from '../../core/abel/EntityPortion.js';
import { LeafType } from '../../core/abel/LeafType.js';
import { BodierLikeClassOrObject } from '../../core/cucadiagram/BodierLikeClassOrObject.js';
import type { JsonNode } from '../../core/command/JsonNode.js';
import { BodierJSon } from '../../core/cucadiagram/BodierJSon.js';
import { BodierMap } from '../../core/cucadiagram/BodierMap.js';
import { BodyEnhancedAbstract } from '../../core/cucadiagram/BodyEnhancedAbstract.js';
import { Member } from '../../core/cucadiagram/Member.js';
import type { PortionShower } from '../../core/cucadiagram/PortionShower.js';
import type { Display } from '../../core/klimt/creole/Display.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { Theme } from '../../core/theme.js';
import { titledXdotPicture, type ElementFactsOf } from '../../core/xdot-export/titled-xdot-picture.js';
import type { MemberLine } from '../../core/xdot-export/xdot-attributes.js';
import type { XdotPicture } from '../../core/xdot-export/xdot-picture.js';
import { pageOf, type ClassLayout } from './class-text-block.js';

/** What `package` and `namespace` make, and what an empty one is muted to (`svek/GraphvizImageBuilder.java:468-470`). */
const PACKAGE = 'package';
const NOTE = 'note';
/** `diamond` and `<>` (`abel/LeafType.java:77-78`, `classdiagram/command/CommandDiamondAssociation.java:91`). */
const DIAMOND = 'diamond';
/** `-()` and `-(`: the leaf type says which, and the drawing shows it. */
const LOLLIPOP = 'lollipop';

/**
 * The author's keyword for a leaf, in lower case. A leaf type that is not here is written as upstream names it,
 * which is the keyword for every other classifier (`abel/LeafType.java:72-84`).
 */
const TYPE_OF_LEAF: ReadonlyMap<string, string> = new Map<string, string>([
  [LeafType.ABSTRACT_CLASS, 'abstract class'],
  [LeafType.EMPTY_PACKAGE, PACKAGE],
  [LeafType.NOTE, NOTE],
  // The note of a member (`note left of A::f`).
  [LeafType.TIPS, NOTE],
  [LeafType.STATE_CHOICE, DIAMOND],
  [LeafType.ASSOCIATION, DIAMOND],
  [LeafType.LOLLIPOP_FULL, LOLLIPOP],
  [LeafType.LOLLIPOP_HALF, LOLLIPOP],
]);

/** The symbol an element is drawn as, where it has one: `database`, `frame`, or `component` under `allowmixing`. */
function symbolOf(entity: Entity): string | undefined {
  return entity.getUSymbol()?.getSNames()[0];
}

function typeOf(entity: Entity): string {
  if (entity.isGroup()) return symbolOf(entity) ?? PACKAGE;
  // An entity that is no group is a leaf, and a leaf has a type (`Entity.java:383-396`).
  const leafType = entity.getLeafType()!;
  if (leafType === LeafType.DESCRIPTION) return symbolOf(entity) ?? leafType.toLowerCase();
  return TYPE_OF_LEAF.get(leafType) ?? leafType.toLowerCase();
}

const STATIC = '{static} ';
const ABSTRACT = '{abstract} ';

/** A member as the author wrote it: its modifiers and its visibility character stand before the text. */
function memberLine(member: Member): MemberLine {
  const text = member.getDisplay(false);
  const withVisibility = member.getDisplay(true);
  const visibility = withVisibility.slice(0, withVisibility.length - text.length);
  return { prefix: `${member.isStatic() ? STATIC : ''}${member.isAbstract() ? ABSTRACT : ''}${visibility}`, text };
}

/** The members of a compartment, without the lines that divide it (`--`, `..`, `==`, `__`). */
function memberLines(members: Display): MemberLine[] {
  return members
    .asList()
    .filter((line): line is Member => line instanceof Member)
    .filter((member) => !BodyEnhancedAbstract.isBlockSeparator(member.toString()))
    .map(memberLine);
}

/** `key => value`, or the key alone where the entry has no value or a link starts at it (`BodierMap.java:72-84`). */
function entryLines(map: ReadonlyMap<string, string>): MemberLine[] {
  return [...map].map(([key, value]) => ({
    prefix: '',
    text: value === '' || value === LINKED_ENTRY ? key : `${key} => ${value}`,
  }));
}

/** What `BodierMap#addFieldOrMethod` keeps as the value of an entry that a link starts at. */
const LINKED_ENTRY = String.fromCharCode(0);

/**
 * One line for each value a JSON entity draws in a cell of its own, with its place before it: `b.c: text`,
 * `a[0]: 1`. A string is drawn as creole and the other scalars as JSON writes them
 * (`cucadiagram/TextBlockCucaJSon.java:88-92`); an array and an object are tables of such cells (`:93-96`).
 */
function jsonLines(node: JsonNode, place = ''): MemberLine[] {
  if (node.kind === 'array') return node.items.flatMap((item, index) => jsonLines(item, `${place}[${index}]`));
  if (node.kind === 'object')
    return node.entries.flatMap(({ key, value }) => jsonLines(value, place === '' ? key : `${place}.${key}`));
  return [{ prefix: place === '' ? '' : `${place}: `, text: String(node.value) }];
}

type Compartments = Pick<ReturnType<ElementFactsOf>, 'fields' | 'methods'>;

/**
 * What a leaf shows under its name. A class shows the fields and the methods that the diagram does not hide
 * (`EntityImageClass.java:90-91` and `EntityImageObject.java:109` ask the portion shower; the bodier leaves out a
 * hidden visibility, `BodierLikeClassOrObject.java:119-167`). An object shows every line as a field (`:154`).
 */
function compartmentsOf(entity: Entity, shower: PortionShower): Compartments {
  const bodier = entity.getBodier();
  if (bodier instanceof BodierMap) return { fields: entryLines(bodier.getMap()) };
  if (bodier instanceof BodierJSon) return jsonFields(bodier.getJson());
  if (!(bodier instanceof BodierLikeClassOrObject)) return {};
  const fields = shower.showPortion(EntityPortion.FIELD, entity) ? memberLines(bodier.getFieldsToDisplay()) : [];
  const isObject = entity.getLeafType() === LeafType.OBJECT;
  const showsMethods = !isObject && shower.showPortion(EntityPortion.METHOD, entity);
  return { fields, methods: showsMethods ? memberLines(bodier.getMethodsToDisplay()) : [] };
}

/** What only a leaf has: a group has no generic parameter and no body (`Entity.java:323-326`). */
function leafFactsOf(entity: Entity, shower: PortionShower): Omit<ReturnType<ElementFactsOf>, 'type'> {
  return { generic: entity.getGeneric(), ...compartmentsOf(entity, shower) };
}

/** A JSON entity has a value once its body was read. */
function jsonFields(json: JsonNode | undefined): Compartments {
  return json === undefined ? {} : { fields: jsonLines(json) };
}

function classFactsOf(shower: PortionShower): ElementFactsOf {
  return (entity) => ({ type: typeOf(entity), ...(entity.isGroup() ? {} : leafFactsOf(entity, shower)) });
}

/** The xdot picture of page `pageIndex` of a laid-out class document. */
export function classXdotPicture(
  layout: ClassLayout,
  _theme: Theme,
  _measurer: StringMeasurer,
  pageIndex = 0,
): XdotPicture {
  const page = pageOf(layout, pageIndex);
  return titledXdotPicture(page, classFactsOf(page.diagram), page.diagram.getCutLinks());
}
