/**
 * Class links as core `Link`s (cmc T5, D6): `CommandLinkClass#executeArg` builds the link in its argument order, then
 * `CucaDiagram#addLink` keeps it or drops a `single` duplicate. The `Relationship` record keeps what layout reads; a
 * kept record is bound to its link and carries it, and its `creationIndex` is the link uid's tick (the second one for
 * a left/up link, whose `getInv()` draws a new uid; the first is the record's `phantomSlot`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandLinkClass.java:343-391
 */
import type { Entity } from '../../core/abel/Entity.js';
import { Position } from '../../core/abel/Position.js';
import { Link } from '../../core/abel/Link.js';
import { LinkArg } from '../../core/abel/LinkArg.js';
import { LinkArrow } from '../../core/abel/LinkArrow.js';
import { parseMagicArrowLabel } from '../../core/edge-label-box.js';
import { LinkDecor } from '../../core/decoration/LinkDecor.js';
import { LinkType } from '../../core/decoration/LinkType.js';
import { Display } from '../../core/klimt/creole/Display.js';
import { Stereotype } from '../../core/stereo/Stereotype.js';
import { ColorParser } from '../../core/klimt/color/ColorParser.js';
import { ColorType } from '../../core/abel/ColorType.js';
import type { LineLocation } from '../../core/tim/LineLocation.js';
import { UrlBuilder } from '../../core/url/UrlBuilder.js';
import { UrlMode } from '../../core/url/UrlMode.js';
import type { Relationship } from './ast.js';
import type { WrittenLinkArgs } from './class-relationship-parser.js';
import type { ClassDiagram } from './ClassDiagram.js';
import type { ParseState } from './class-parse-state.js';
import { tickOf } from './class-parse-entities.js';
import { arrowGroupsOf, arrowStyleOf, getLinkType, getQueue, isInvertedDirection } from './class-link-type.js';

/** `CommandLinkClass#color()`: `ColorParser.simpleColor(ColorType.LINE)`. @see CommandLinkClass.java:181-183 */
const LINK_COLOR = ColorParser.simpleColor(ColorType.LINE);

/** A record's two-sided fields in written order (`FIRST_*` before `SECOND_*`), undoing the parser's swap. */
function written<T>(rel: Relationship, from: T, to: T): [T, T] {
  return rel.swapDirection === true ? [to, from] : [from, to];
}

/** The link's `LinkArg` from the record's label, queue, quantifiers, roles and qualifiers (`:356-362`). */
function linkArgOf(diagram: ClassDiagram, rel: Relationship, queue: number): LinkArg {
  const [q1, q2] = written(rel, rel.fromMultiplicity, rel.toMultiplicity);
  const [r1, r2] = written(rel, rel.fromRole, rel.toRole);
  const [k1, k2] = written(rel, rel.fromQualifier, rel.toQualifier);
  const label = Display.getWithNewlines(diagram.getPragma(), rel.label ?? null);
  return LinkArg.build(label, queue, diagram.getSkinParam().classAttributeIconSize() > 0)
    .withQuantifier(q1, q2)
    .withRole(r1, r2)
    .withDistanceAngle(diagram.getLabeldistance(), diagram.getLabelangle())
    .withKal(k1, k2);
}

/**
 * `new Labels(arg).getLinkArrow()`: `StringWithArrow`'s arrow of the link label. A label of several guide lines
 * carries none (its lines carry their own); otherwise a leading/trailing `<`/`>` token names it.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/StringWithArrow.java:56-91
 */
function labelLinkArrow(label: string | undefined): LinkArrow {
  if (label === undefined || Display.hasSeveralGuideLines(label)) return LinkArrow.NONE_OR_SEVERAL;
  const magic = parseMagicArrowLabel(label);
  if (magic === undefined) return LinkArrow.NONE_OR_SEVERAL;
  return magic.direction === 'backward' ? LinkArrow.BACKWARD : LinkArrow.DIRECT_NORMAL;
}

/** What `executeArg` reads off the arrow: its `LinkType`, queue, inversion and style group. */
export interface ClassLinkShape {
  readonly type: LinkType;
  readonly queue: number;
  readonly inverted: boolean;
  readonly style?: string | undefined;
}

/**
 * The shape `executeArg` reads off an arrow token the relationship grammar matched, or undefined for a token outside
 * `CommandLinkClass`'s ARROW ({@link arrowGroupsOf}): the port's tokenizer is wider, and upstream's regex rejects
 * such a line outright.
 */
export function classLinkShapeOf(arrow: string): ClassLinkShape | undefined {
  const g = arrowGroupsOf(arrow);
  if (g === undefined) return undefined;
  return { type: getLinkType(g), queue: getQueue(g), inverted: isInvertedDirection(g), style: arrowStyleOf(g) };
}

/** {@link newClassLink}'s inputs beyond the record: the arrow's shape, the written groups and the command's line. */
export interface ClassLinkArgs extends ClassLinkShape, WrittenLinkArgs {
  readonly location?: LineLocation | undefined;
}

/** The link's `URL`: `new UrlBuilder(getValue("topurl"), STRICT).getUrl(...)`, set when present (`:365-369`). */
function setWrittenUrl(diagram: ClassDiagram, link: Link, url: string | undefined): void {
  if (url === undefined) return;
  const built = new UrlBuilder(diagram.getSkinParam().getValue('topurl') ?? null, UrlMode.STRICT).getUrl(url);
  if (built !== null) link.setUrl(built);
}

/**
 * The link `executeArg` builds for `rel` between the written ends: `new Link`, the url, the port members, `getInv()`
 * for a left/up arrow, the colours, the arrow style, the stereotype and the code line (`:364-381`). Throws
 * `NoSuchColorException` on a colour the set does not know (`:376`).
 */
export function newClassLink(
  diagram: ClassDiagram,
  rel: Relationship,
  ends: [Entity, Entity],
  args: ClassLinkArgs,
): Link {
  const [port1, port2] = written(rel, rel.fromPort, rel.toPort);
  const linkArg = linkArgOf(diagram, rel, args.queue);
  const builder = diagram.getSkinParam().getCurrentStyleBuilder();
  let link = new Link(args.location, diagram, builder, ends[0], ends[1], args.type, linkArg);
  setWrittenUrl(diagram, link, args.url);
  link.setPortMembers(port1, port2);
  if (args.inverted) link = link.getInv();
  link.setLinkArrow(labelLinkArrow(rel.label)); // :375
  link.setColors(LINK_COLOR.getColor(args.color, diagram.getSkinParam().getIHtmlColorSet()));
  link.applyStyle(args.style);
  // Code review: the link stereotype is rebuilt from parsed tags, not the written text Java passes to Stereotype.build.
  // Revisit if link stereotype spacing or form starts to affect style matching or hide/show.
  const tags = rel.stereotypeTags;
  if (tags !== undefined && tags.length > 0) link.setStereotype(Stereotype.build(tags.map((t) => `<<${t}>>`).join('')));
  if (args.location !== undefined) link.setCodeLine(args.location);
  return link;
}

/**
 * `diagram.addLink(link)` then the weight (`:385-391`): a kept record is bound, stamped from the link's uid and
 * returned true; a dropped `single` duplicate keeps its ticks burnt and returns false.
 */
export function addClassLink(diagram: ClassDiagram, rel: Relationship, link: Link, inverted: boolean): boolean {
  rel.creationIndex = tickOf(link);
  if (inverted) rel.phantomSlot = true;
  if (!addLinkKept(diagram, link)) return false;
  if (rel.weight !== undefined) link.setWeight(rel.weight);
  rel.link = link;
  diagram.bindRelationship(link, rel);
  return true;
}

/**
 * The refusal when a couple or lollipop names an entity that does not exist, followed by the name.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandLinkClass.java:405,408,440,443
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandLinkLollipop.java:194,214
 */
export const NO_CLASS = 'No class ';

/**
 * `diagram.addLink(link)`, answering whether the link was kept: core drops a `single` link that has a similar one
 * (`net/atmp/CucaDiagram.java:896-901`). The one place a class command learns whether its link survived.
 */
export function addLinkKept(diagram: ClassDiagram, link: Link): boolean {
  const before = diagram.getLinks().length;
  diagram.addLink(link);
  return diagram.getLinks().length !== before;
}

/** Binds a kept link's record to it and lists the record (D6). */
export function keepRelationship(state: ParseState, link: Link, rel: Relationship): void {
  rel.link = link;
  state.diagram.bindRelationship(link, rel);
  state.ast.relationships.push(rel);
}

/**
 * `manageExtends`'s link for an inline `extends`/`implements` parent: parent to child, the triangle at the parent,
 * dashed when an interface is implemented by a non-interface, length 2, no label.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/command/CommandCreateClassMultilines.java:362-370
 */
export function newExtendsLink(diagram: ClassDiagram, parent: Entity, child: Entity, dashed: boolean): Link {
  let typeLink = new LinkType(LinkDecor.NONE, LinkDecor.EXTENDS);
  if (dashed) typeLink = typeLink.goDashed();
  const linkArg = LinkArg.noDisplay(2)
    .withQuantifier(undefined, undefined)
    .withDistanceAngle(diagram.getLabeldistance(), diagram.getLabelangle());
  return new Link(
    undefined,
    diagram,
    diagram.getSkinParam().getCurrentStyleBuilder(),
    parent,
    child,
    typeLink,
    linkArg,
  );
}

/**
 * A map row's `key => target` link from the map entity: an arrow at the target, the row's queue, the key as the first
 * port.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/objectdiagram/command/CommandCreateMap.java:191-197
 */
export function newMapLink(diagram: ClassDiagram, map: Entity, target: Entity, key: string, length: number): Link {
  const link = bareLink(diagram, map, target, new LinkType(LinkDecor.ARROW, LinkDecor.NONE), length);
  link.setPortMembers(key, undefined);
  return link;
}

/** A link with no display between two entities, in the order given. */
function bareLink(diagram: ClassDiagram, e1: Entity, e2: Entity, type: LinkType, length: number): Link {
  return new Link(
    undefined,
    diagram,
    diagram.getSkinParam().getCurrentStyleBuilder(),
    e1,
    e2,
    type,
    LinkArg.noDisplay(length),
  );
}

/**
 * A note's dashed link to its host: RIGHT and BOTTOM run host -> note, LEFT and TOP note -> host; beside the host it
 * is length 1 and horizontally solitary, above or below length 2.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java:356-374
 */
export function newNoteLink(diagram: ClassDiagram, host: Entity, note: Entity, position: Position): Link {
  const type = new LinkType(LinkDecor.NONE, LinkDecor.NONE).goDashed();
  const fromHost = position === Position.RIGHT || position === Position.BOTTOM;
  const beside = position === Position.RIGHT || position === Position.LEFT;
  const link = bareLink(diagram, fromHost ? host : note, fromHost ? note : host, type, beside ? 1 : 2);
  if (beside) link.setHorizontalSolitary(true);
  return link;
}

/**
 * A member tip's invisible length-1 link to its host, created with the TIPS leaf: RIGHT runs host -> tips, every
 * other side tips -> host.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryTipOnEntity.java:229-238
 */
export function newTipLink(diagram: ClassDiagram, host: Entity, tips: Entity, position: Position): Link {
  const type = new LinkType(LinkDecor.NONE, LinkDecor.NONE).getInvisible();
  return position === Position.RIGHT ? bareLink(diagram, host, tips, type, 1) : bareLink(diagram, tips, host, type, 1);
}
