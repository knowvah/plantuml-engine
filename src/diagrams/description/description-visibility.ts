/**
 * cmde T8: the hidden and removed answers layout, ELK and the DOT tree read, from core through the projection's
 * back-pointers: `Entity#isHidden`/`isRemoved` (the parent chain, `CucaDiagram#isHidden`/`isRemoved` with the
 * single-link note delegation, the `@unlinked` rule through `Entity#isAloneAndUnlinked`) and, for a link, the
 * stereotype half of `Link#isRemoved` (its endpoints' removal is filtered separately, as the DOT emission does).
 *
 * A node with no entity (a one-line container's inline child, a hand-built test AST) takes its parent's answer.
 *
 * Upstream: `abel/Entity.java:434-459` (`isHidden`, `isRemoved`), `abel/Link.java:492-498` (`isRemoved`).
 */
import type { DescriptiveLink } from './ast-link.js';
import type { DescriptiveNode } from './ast.js';

function collect(
  nodes: readonly DescriptiveNode[],
  own: (node: DescriptiveNode) => boolean,
  inherited: boolean,
  out: Set<string>,
): void {
  for (const node of nodes) {
    const answer = inherited || own(node);
    if (answer) out.add(node.id);
    collect(node.children, own, answer, out);
  }
}

/** Ids of the nodes core hides. */
export function hiddenNodeIds(nodes: readonly DescriptiveNode[]): Set<string> {
  const out = new Set<string>();
  collect(nodes, (n) => n.entity?.isHidden() === true, false, out);
  return out;
}

/** Ids of the nodes core removes. */
export function removedNodeIds(nodes: readonly DescriptiveNode[]): Set<string> {
  const out = new Set<string>();
  collect(nodes, (n) => n.entity?.isRemoved() === true, false, out);
  return out;
}

/** A link a `remove <<stereo>>` rule removes by its own stereotype (`Link#isRemoved`'s first test). */
export function isLinkStereotypeRemoved(record: DescriptiveLink): boolean {
  const link = record.link;
  const stereotype = link?.getStereotype();
  if (link === undefined || stereotype === undefined) return false;
  return link.getEntity1().getDiagram().isStereotypeRemoved(stereotype);
}
