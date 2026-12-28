/**
 * A link label drawn as a node (#236): `skinparam componentDiagramEdgeLabelStyle node` and the `node` / `nonode`
 * arrow-style keywords. `CommandLinkElement#executeArg` replaces the one labelled link by a `STATE_TRANSITION_LABEL`
 * leaf between two links (`CommandLinkElement.java:345-347`, `:411-464`), which the svek driver then lays out as any
 * leaf. The state diagram's version (`CommandLinkStateCommon.ts`) differs: its leaf name, its link length and which decors
 * stay are its own command's.
 *
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/descdiagram/command/CommandLinkElement.java
 */
import type { Entity } from '../../core/abel/Entity.js';
import { Link } from '../../core/abel/Link.js';
import { LinkArg } from '../../core/abel/LinkArg.js';
import type { LinkType } from '../../core/decoration/LinkType.js';
import { Display } from '../../core/klimt/creole/Display.js';
import { trin } from '../../core/string-utils-trim.js';
import type { DescriptiveLink } from './ast-link.js';
import type { DescriptionDiagram } from './DescriptionDiagram.js';
import type { ParsedLink } from './link-grammar.js';
import { makeNode } from './parse-helpers.js';
import { createLeafEntity } from './parse-state-entities.js';
import type { ParseState } from './parse-state.js';

/** The skinparam the diagram-wide setting reads, and its one value (`CommandLinkElement.java:389`). */
const EDGE_LABEL_STYLE_KEY = 'componentdiagramedgelabelstyle';
const NODE = 'node';
const NONODE = 'nonode';
const HIDDEN = 'hidden';
/** The label entity's name is this and the next uid (`CommandLinkElement.java:459`). */
const LABEL_NAME_PREFIX = 'edge_label_';
/** `link.setWeight(10.0)` (`CommandLinkElement.java:443`). */
const NODE_LINK_WEIGHT = 10;

/** @see CommandLinkElement.java:396-405 */
function containsKeyword(arrowStyle: string | undefined, keyword: string): boolean {
  if (arrowStyle === undefined) return false;
  return arrowStyle.split(/[,;]/).some((part) => trin(part).toLowerCase() === keyword);
}

/**
 * A hidden link leaves no label behind, `nonode` beats `node`, and either beats the diagram's skinparam.
 * @see CommandLinkElement.java:372-390
 */
export function shouldUseNodeStyle(arrowStyle: string | undefined, edgeLabelStyle: string | undefined): boolean {
  if (containsKeyword(arrowStyle, HIDDEN)) return false;
  if (containsKeyword(arrowStyle, NONODE)) return false;
  if (containsKeyword(arrowStyle, NODE)) return true;
  return edgeLabelStyle?.toLowerCase() === NODE;
}

/** `isLabelDrawnAsNode(labelLink) && shouldUseNodeStyle(diagram, arg)`. @see CommandLinkElement.java:345, 368-370 */
export function isNodeStyleLink(diagram: DescriptionDiagram, label: Display, arrowStyle: string | undefined): boolean {
  if (Display.isNull(label) || label.toString().trim() === '') return false;
  return shouldUseNodeStyle(arrowStyle, diagram.getSkinParam().getValue(EDGE_LABEL_STYLE_KEY) ?? undefined);
}

/**
 * The leaf that holds the label, in the current group, under a name no entity has.
 * @see CommandLinkElement.java:455-464
 */
export function createLabelNode(state: ParseState, rawLabel: string): Entity {
  const d = state.diagram;
  for (;;) {
    const uid = d.getUniqueSequence(LABEL_NAME_PREFIX);
    const name = d.cleanId(uid) ?? uid;
    const quark = d.quarkInContext(true, name);
    if (quark.getData() !== undefined) continue;
    const node = makeNode(quark.getName(), rawLabel, 'rectangle');
    node.leafType = 'transitionLabel';
    // The label is the `Display` `executeArg` built from the string as written (`CommandLinkElement.java:341`).
    const leafDisplay = Display.getWithNewlines(d.getPragma(), rawLabel);
    const leaf = createLeafEntity(state, node, { quark, leafDisplay });
    if (leaf === undefined) throw new Error('IllegalStateException: the label node was refused');
    return leaf;
  }
}

/** `cl1`, the label entity, `cl2`. */
type NodeEnds = readonly [Entity, Entity, Entity];

/** The two links of a node-style line, in the order upstream adds them. */
export interface NodeLinks {
  readonly first: Link;
  readonly second: Link;
}

/**
 * `cl1 -- label` and `label -- cl2`. `getDecor1` is the `cl2` side's decor, so each half keeps the decor and the
 * quantifier of the end it still touches; a left or up line inverts both, after both constructors.
 * @see CommandLinkElement.java:428-449
 */
export function nodeLinks(
  diagram: DescriptionDiagram,
  ends: NodeEnds,
  linkType: LinkType,
  parsed: ParsedLink,
): NodeLinks {
  const { labels } = parsed;
  const skinParam = diagram.getSkinParam();
  const argOf = (quantifier1: string | undefined, quantifier2: string | undefined) =>
    LinkArg.build(Display.NULL, parsed.link.length, skinParam.classAttributeIconSize() > 0)
      .withQuantifier(quantifier1, quantifier2)
      .withDistanceAngle(diagram.getLabeldistance(), diagram.getLabelangle());
  const linkOf = (cl1: Entity, cl2: Entity, type: LinkType, arg: LinkArg) =>
    new Link(undefined, diagram, skinParam.getCurrentStyleBuilder(), cl1, cl2, type, arg);

  const [cl1, labelNode, cl2] = ends;
  let first = linkOf(cl1, labelNode, linkType.withoutDecors1(), argOf(labels.getFirstLabel(), undefined));
  let second = linkOf(labelNode, cl2, linkType.withoutDecors2(), argOf(undefined, labels.getSecondLabel()));
  if (parsed.inverted) {
    first = first.getInv();
    second = second.getInv();
  }
  first.setWeight(NODE_LINK_WEIGHT);
  second.setWeight(NODE_LINK_WEIGHT);
  return { first, second };
}

/**
 * The record of one half, whose `labelEnd` is the end at the label: the line's own, with no label, the half's
 * quantifiers, and no decor at that end.
 */
export function nodeLinkRecord(
  record: DescriptiveLink,
  link: Link,
  labelId: string,
  labelEnd: 'from' | 'to',
): DescriptiveLink {
  const half: DescriptiveLink = { ...record, [labelEnd]: labelId };
  delete half.label;
  delete half.stereotypeIsLinkLabel;
  delete half.firstLabel;
  delete half.secondLabel;
  delete half[labelEnd === 'from' ? 'tailDecor' : 'headDecor'];
  const [firstLabel, secondLabel] = [link.getQuantifier1(), link.getQuantifier2()];
  if (firstLabel !== undefined) half.firstLabel = firstLabel;
  if (secondLabel !== undefined) half.secondLabel = secondLabel;
  return half;
}
