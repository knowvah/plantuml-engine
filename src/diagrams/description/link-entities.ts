/**
 * Description links as core `Link`s (cmde T5): `CommandLinkElement#executeArg`'s endpoints, link type, label and
 * inversion, then `CucaDiagram#addLink` (its `single` dedup). The `DescriptiveLink` record is bound to the link it
 * was kept with (`link`, and the link's uid tick as `creationIndex`); layout and drawing read the core link, whose
 * direction `Link#getInv` already set for a left or up line. The record keeps the parse's written form for the
 * `remove <<stereotype>>` match and the hand-built test ASTs.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandLinkElement.java:150-176,314-465
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/objectdiagram/command/CommandCreateMap.java:181-197
 */
import { ColorType } from '../../core/abel/ColorType.js';
import type { Entity } from '../../core/abel/Entity.js';
import { Link } from '../../core/abel/Link.js';
import { LinkArg } from '../../core/abel/LinkArg.js';
import { LinkDecor, lookupDecors1, lookupDecors2 } from '../../core/decoration/LinkDecor.js';
import { LinkType } from '../../core/decoration/LinkType.js';
import { Display } from '../../core/klimt/creole/Display.js';
import { Stereotype } from '../../core/stereo/Stereotype.js';
import type { DescriptiveLink } from './ast-link.js';
import { commandColors } from './description-entity-attributes.js';
import { createLabelNode, isNodeStyleLink, nodeLinkRecord, nodeLinks } from './description-node-style.js';
import type { ParsedLink } from './link-grammar.js';
import { SCOPE_KEY_SEP } from './namespace-groups.js';
import type { ParseState } from './parse-state.js';
import { getDummy, type ResolvedEndpoint, tickOf } from './parse-state-entities.js';

/** `cl1` and `cl2`, in written order. */
type LinkEnds = readonly [Entity, Entity];

/** The link-line regex groups `getLinkType` reads. */
interface LinkTypeGroups {
  readonly head1?: string;
  readonly head2?: string;
  readonly body1?: string;
  readonly body2?: string;
  readonly inside?: string;
  readonly style1?: string;
  readonly style2?: string;
  readonly color?: string;
}

/** @see CommandLinkElement.java:144-148 (`getHead`, with `trimAndLowerCase` :178-183) */
function getHead(raw: string | undefined): string {
  return (raw ?? '').trim().toLowerCase().replaceAll('_', '');
}

/** @see CommandLinkElement.java:150-176 */
function getLinkType(g: LinkTypeGroups): LinkType {
  let result = new LinkType(lookupDecors2(getHead(g.head2)), lookupDecors1(getHead(g.head1)));
  const queue = (g.body1 ?? '') + (g.body2 ?? '');
  if (queue.includes('.')) result = result.goDashed();
  else if (queue.includes('~')) result = result.goDotted();
  else if (queue.includes('=')) result = result.goBold();

  const middle = g.inside;
  if (middle === '0') result = result.withMiddleCircle();
  else if (middle === '0)') result = result.withMiddleCircleCircled1();
  else if (middle === '(0') result = result.withMiddleCircleCircled2();
  else if (middle === '(0)') result = result.withMiddleCircleCircled();
  return result;
}

/**
 * The two ends in written order: both groups by name when both names are groups (`:334-336`), else `getDummy` for
 * each (`:338-339`). Undefined (with the refusal set) when an end's name is refused.
 */
function linkEnds(state: ParseState, w1: ResolvedEndpoint, w2: ResolvedEndpoint): LinkEnds | undefined {
  const d = state.diagram;
  const unscoped = !w1.id.includes(SCOPE_KEY_SEP) && !w2.id.includes(SCOPE_KEY_SEP);
  if (unscoped && d.isGroup(w1.id) && d.isGroup(w2.id))
    return [d.getGroup(w1.id) as Entity, d.getGroup(w2.id) as Entity];
  const cl1 = getDummy(state, w1);
  if (cl1 === undefined) return undefined;
  const cl2 = getDummy(state, w2);
  return cl2 === undefined ? undefined : [cl1, cl2];
}

/**
 * The core link a parsed link line builds: type, label, quantifiers, label distance/angle, `getInv()` for left/up,
 * the label's arrow, colours, arrow style, stereotype (`:341-363`). Undefined, with the refusal set, for a colour no
 * colour set knows. `STEREOTYPE` is the run written before the colon; one written as the label stays in the label.
 */
function newLink(
  state: ParseState,
  g: LinkTypeGroups,
  parsed: ParsedLink,
  ends: LinkEnds,
  labelLink: Display,
): Link | undefined {
  const d = state.diagram;
  const { link: record, labels } = parsed;
  const linkArg = LinkArg.build(labelLink, record.length, d.getSkinParam().classAttributeIconSize() > 0)
    .withQuantifier(labels.getFirstLabel(), labels.getSecondLabel())
    .withDistanceAngle(d.getLabeldistance(), d.getLabelangle());
  let link = new Link(
    undefined,
    d,
    d.getSkinParam().getCurrentStyleBuilder(),
    ends[0],
    ends[1],
    getLinkType(g),
    linkArg,
  );
  if (parsed.inverted) link = link.getInv();
  return applyLooks(state, g, parsed, link) ? link : undefined;
}

/**
 * What the line gives a link it built: the label's arrow, the colours, the arrow style and the stereotype. False, with
 * the refusal set, for a colour no colour set knows. @see CommandLinkElement.java:357-363, 444-448
 */
function applyLooks(state: ParseState, g: LinkTypeGroups, parsed: ParsedLink, link: Link): boolean {
  link.setLinkArrow(parsed.labels.getLinkArrow());
  const colors = commandColors(state, g.color, ColorType.LINE);
  if (colors === undefined) return false;

  link.setColors(colors);
  link.applyStyle(g.style1 ?? g.style2);
  const { stereotypeRun } = parsed.link;
  if (stereotypeRun !== undefined) link.setStereotype(Stereotype.build(stereotypeRun));
  return true;
}

/**
 * The label as an entity between two links. The `cl1` half is at the label by its second end, the `cl2` half by its
 * first, and a left or up line swaps both. @see CommandLinkElement.java:428-434
 */
function createLinkWithLabelNode(
  state: ParseState,
  g: LinkTypeGroups,
  parsed: ParsedLink,
  ends: LinkEnds,
  labelLink: string,
): void {
  const { link: record, inverted } = parsed;
  const labelNode = createLabelNode(state, labelLink);
  const { first, second } = nodeLinks(state.diagram, [ends[0], labelNode, ends[1]], getLinkType(g), parsed);
  const halves = [
    { link: first, labelEnd: inverted ? 'from' : 'to' },
    { link: second, labelEnd: inverted ? 'to' : 'from' },
  ] as const;
  for (const { link, labelEnd } of halves) {
    if (!applyLooks(state, g, parsed, link)) return;
    addDescriptionLink(state, nodeLinkRecord(record, link, labelNode.getName(), labelEnd), link);
  }
}

/**
 * `diagram.addLink(link)` (`CucaDiagram.java:896-901`): a kept link's record is bound, ticked and listed; a `single`
 * duplicate is dropped with its record.
 */
export function addDescriptionLink(state: ParseState, record: DescriptiveLink, link: Link, styled = true): void {
  const d = state.diagram;
  const before = d.getLinks().length;
  d.addLink(link);
  if (d.getLinks().length === before) return;
  record.link = link;
  record.creationIndex = tickOf(link);
  record.line = state.line;
  if (styled) record.styleGeneration = state.styleGeneration;
  d.bindLink(link, record);
  state.ast.links.push(record);
}

/** A parsed link line, through the diagram. @see CommandLinkElement.java:314-366 */
export function executeLinkLine(
  state: ParseState,
  g: LinkTypeGroups,
  parsed: ParsedLink,
  from: ResolvedEndpoint,
  to: ResolvedEndpoint,
): void {
  const ends = parsed.inverted ? linkEnds(state, to, from) : linkEnds(state, from, to);
  if (ends === undefined) return;
  parsed.link.from = from.id;
  parsed.link.to = to.id;
  if (parsed.inverted) parsed.link.inverted = true;
  const labelText = parsed.labels.getLabelLink();
  const labelLink = Display.getWithNewlines(state.diagram.getPragma(), labelText ?? null);
  if (labelText !== undefined && isNodeStyleLink(state.diagram, labelLink, g.style1 ?? g.style2)) {
    createLinkWithLabelNode(state, g, parsed, ends, labelText);
    return;
  }
  const link = newLink(state, g, parsed, ends, labelLink);
  if (link !== undefined) addDescriptionLink(state, parsed.link, link);
}

/** A map row `key => target`'s link from the map entity. @see CommandCreateMap.java:191-197 */
export function newMapLink(state: ParseState, map: Entity, target: Entity, key: string, length: number): Link {
  const d = state.diagram;
  const link = new Link(
    undefined,
    d,
    d.getSkinParam().getCurrentStyleBuilder(),
    map,
    target,
    new LinkType(LinkDecor.ARROW, LinkDecor.NONE),
    LinkArg.noDisplay(length),
  );
  link.setPortMembers(key, undefined);
  return link;
}

/**
 * A note's dashed link to its host: RIGHT/BOTTOM host -> note, LEFT/TOP note -> host (the caller orders the ends),
 * length 1 beside (horizontally solitary) or 2 above/below.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/note/CommandFactoryNoteOnEntity.java:342-362
 */
export function newNoteLink(state: ParseState, e1: Entity, e2: Entity, length: 1 | 2): Link {
  const d = state.diagram;
  const type = new LinkType(LinkDecor.NONE, LinkDecor.NONE).goDashed();
  const link = new Link(
    undefined,
    d,
    d.getSkinParam().getCurrentStyleBuilder(),
    e1,
    e2,
    type,
    LinkArg.noDisplay(length),
  );
  if (length === 1) link.setHorizontalSolitary(true);
  return link;
}
