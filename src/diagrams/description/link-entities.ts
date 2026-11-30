/**
 * Description links as core `Link`s (cmde T5): `CommandLinkElement#executeArg`'s endpoints, link type, label and
 * inversion, then `CucaDiagram#addLink` (its `single` dedup). The `DescriptiveLink` record keeps what layout reads
 * (D6); it is bound to the link it was kept with and carries `link` and the link uid's tick.
 *
 * Layout still reads the record's direction fields: `from`/`to` are already in drawn order and `inverted` marks a
 * left/up link, which `Link#isInverted` now answers too (T10 switches the readers).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandLinkElement.java:150-176,314-366
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/objectdiagram/command/CommandCreateMap.java:181-197
 */
import type { Entity } from '../../core/abel/Entity.js';
import { Link } from '../../core/abel/Link.js';
import { LinkArg } from '../../core/abel/LinkArg.js';
import { LinkDecor, lookupDecors1, lookupDecors2 } from '../../core/decoration/LinkDecor.js';
import { LinkType } from '../../core/decoration/LinkType.js';
import { Display } from '../../core/klimt/creole/Display.js';
import { Stereotype } from '../../core/stereo/Stereotype.js';
import type { DescriptiveLink } from './ast-link.js';
import type { ParsedLink } from './link-grammar.js';
import { SCOPE_KEY_SEP } from './namespace-groups.js';
import type { ParseState } from './parse-state.js';
import { getDummy, type ResolvedEndpoint, tickOf } from './parse-state-entities.js';

/** The link-line regex groups `getLinkType` reads. */
interface LinkTypeGroups {
  readonly head1?: string;
  readonly head2?: string;
  readonly body1?: string;
  readonly body2?: string;
  readonly inside?: string;
  readonly style1?: string;
  readonly style2?: string;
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
function linkEnds(state: ParseState, w1: ResolvedEndpoint, w2: ResolvedEndpoint): [Entity, Entity] | undefined {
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
 * arrow style, stereotype (`:341-363`).
 */
function newLink(state: ParseState, g: LinkTypeGroups, parsed: ParsedLink, ends: [Entity, Entity]): Link {
  const d = state.diagram;
  const record = parsed.link;
  const [first, second] = parsed.inverted
    ? [record.secondLabel, record.firstLabel]
    : [record.firstLabel, record.secondLabel];
  const linkArg = LinkArg.build(Display.getWithNewlines(d.getPragma(), record.label ?? null), record.length)
    .withQuantifier(first, second)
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
  link.applyStyle(g.style1 ?? g.style2);
  if (record.stereotype !== undefined) link.setStereotype(Stereotype.build(`<<${record.stereotype}>>`));
  return link;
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
  addDescriptionLink(state, parsed.link, newLink(state, g, parsed, ends));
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
