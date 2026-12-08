/**
 * The state engine's link-add chokepoint (cms T4): every parsed transition becomes a core `Link` built the way
 * `CommandLinkStateCommon#executeArg` builds it, inverted with `Link#getInv` for `left`/`up`, styled with
 * `applyStyle`, and handed to `CucaDiagram#addLink`, whose `-[single]->` dedup (`CucaDiagram.java:896-901`) drops a
 * duplicate after its constructor ticks (`Link.java:135`). The `Transition` record keeps the attributes the layout
 * reads (`ParseState.transitionOf`, transitional until the svek umbrellas, cms D3).
 * A `note as N` end is the note's own NOTE leaf (cms T8).
 */
import type { Entity } from '../../core/abel/Entity.js';
import { Link } from '../../core/abel/Link.js';
import { LinkArg } from '../../core/abel/LinkArg.js';
import { LinkDecor } from '../../core/decoration/LinkDecor.js';
import { LinkType } from '../../core/decoration/LinkType.js';
import { Stereotype } from '../../core/stereo/Stereotype.js';
import { Display } from '../../core/klimt/creole/Display.js';
import type { ParseState } from './state-parse-state.js';
import type { Transition } from './ast.js';

/** A transition's two ends. */
export type LinkEnds = readonly [Entity, Entity];

/** `new LinkType(circleEnd ? ARROW_AND_CIRCLE : ARROW, crossStart ? CIRCLE_CROSS : NONE)`, or NONE/NONE for the first
 *  link of a node-style transition (`CommandLinkStateCommon.java:344`). */
export function linkTypeOf(t: Transition): LinkType {
  if (t.decorsNone === true) return new LinkType(LinkDecor.NONE, LinkDecor.NONE);
  return new LinkType(
    t.circleEnd === true ? LinkDecor.ARROW_AND_CIRCLE : LinkDecor.ARROW,
    t.crossStart === true ? LinkDecor.CIRCLE_CROSS : LinkDecor.NONE,
  );
}

/** The number in a `lnk<N>` uid (`CucaDiagram#getUniqueSequence("lnk")`): the link's `cpt1` tick. */
function tickOf(link: Link): number {
  return Number(link.getUid().slice(3));
}

/**
 * `new Link(location, diagram, styleBuilder, cl1, cl2, linkType, linkArg)`, then `getInv()` for `left`/`up` (a
 * second constructor, a second tick: susena-02-gusa448's `lnk3, lnk5, lnk8, lnk11, lnk13`), then
 * `applyStyle(ARROW_STYLE)`. `linkArg`'s label is the raw `LABEL` group, guard and action included
 * (`Display.getWithNewlines(diagram.getPragma(), arg.get("LABEL", 0))`, `:186`); the record keeps the parsed parts
 * layout reads. An absent group is `null`; the regex's `.+` never captures an empty one.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/statediagram/command/CommandLinkStateCommon.java:178-219
 */
export function newLink(ps: ParseState, t: Transition, cl1: Entity, cl2: Entity, rawLabel: string): Link {
  const label = Display.getWithNewlines(ps.diagram.getPragma(), rawLabel === '' ? null : rawLabel);
  const length = t.length ?? 2;
  let link = new Link(
    undefined,
    ps.diagram,
    ps.diagram.getSkinParam().getCurrentStyleBuilder(),
    cl1,
    cl2,
    linkTypeOf(t),
    LinkArg.build(label, length, ps.diagram.getSkinParam().classAttributeIconSize() > 0),
  );
  if (t.direction === 'left' || t.direction === 'up') link = link.getInv();
  link.applyStyle(t.arrowStyle);
  // `link.setStereotype(Stereotype.build(arg.get("STEREOTYPE", 0)))` (`CommandLinkStateCommon.java:208-212`).
  if (t.stereotype !== undefined) link.setStereotype(Stereotype.build(`<<${t.stereotype}>>`));
  t.creationIndex = tickOf(link);
  t.link = link;
  return link;
}

/** Emit a parsed transition as its link; `rawLabel` is the command's `LABEL` group, `''` when absent. */
export function emitTransition(ps: ParseState, t: Transition, ends: LinkEnds, rawLabel: string): void {
  addLink(ps, t, newLink(ps, t, ends[0], ends[1], rawLabel));
}

/** `diagram.addLink(link)` (`CucaDiagram.java:896-901`); a kept link's record is filed for the projection. */
export function addLink(ps: ParseState, t: Transition, link: Link): void {
  const before = ps.diagram.getLinks().length;
  ps.diagram.addLink(link);
  if (ps.diagram.getLinks().length !== before) ps.transitionOf.set(link, t);
}
