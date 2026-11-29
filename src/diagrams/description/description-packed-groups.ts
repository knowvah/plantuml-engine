/**
 * cmde D4: the projection of the groups `AbstractEntityDiagram#packSomePackage` packed (`!pragma
 * useIntermediatePackages false`, run by `DescriptionDiagram#checkFinalError`).
 *
 * Upstream keeps a packed group as an entity that emits no DOT subgraph (`svek/ClusterDotString.java:83-88`) and is
 * never drawn (`svek/SvekResult.java:72-74`, `svek/DotStringFactory.java:432-434`); its child's display already starts
 * with the group's first line and the separator (core `packSomePackage`). The AST layout reads has no "packed" flag, so
 * the projection hoists the child into the packed group's slot, its record display taking the same prefix, and drops
 * the packed group's segment from every scoped link endpoint that runs through it. The packed group's uid stays burned:
 * the gap in `creationIndex` is all that remains of it.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/classdiagram/AbstractEntityDiagram.java:85-106
 */
import { splitDisplayLines } from '../../core/klimt/creole/DisplayNewlines.js';
import type { DescriptiveLink } from './ast-link.js';
import type { DescriptiveNode } from './ast.js';
import { SCOPE_KEY_SEP, scopedKey } from './namespace-groups.js';

/** `packSomePackage`'s separator when the diagram has none. @see AbstractEntityDiagram.java:87-88 */
const DEFAULT_SEPARATOR = '.';

/** `Display#get(0)` re-escaped so prepending it to another raw display re-parses to the same text. */
function firstDisplayLine(display: string): string {
  return (splitDisplayLines(display).lines[0] ?? '').replace(/\\/g, '\\\\');
}

/** Drops `removedKey`'s last segment from a scoped link endpoint that runs through the packed group. */
function rewriteEnd(end: string, removedKey: string): string {
  const prefix = removedKey + SCOPE_KEY_SEP;
  if (!end.startsWith(prefix)) return end;
  const parent = removedKey.slice(0, Math.max(0, removedKey.lastIndexOf(SCOPE_KEY_SEP)));
  const rest = end.slice(prefix.length);
  return parent === '' ? rest : parent + SCOPE_KEY_SEP + rest;
}

interface HoistContext {
  readonly links: readonly DescriptiveLink[];
  readonly separator: string;
}

/** The node that takes `node`'s slot: itself with its children hoisted, or, packed, its single child group's. */
function hoistNode(node: DescriptiveNode, ancestors: readonly string[], ctx: HoistContext): DescriptiveNode {
  const child = node.entity?.isPacked() === true ? node.children[0] : undefined;
  if (child === undefined) {
    node.children = node.children.map((c) => hoistNode(c, [...ancestors, node.id], ctx));
    return node;
  }
  child.display = firstDisplayLine(node.display) + ctx.separator + child.display;
  const removedKey = scopedKey([...ancestors, node.id]);
  for (const link of ctx.links) {
    link.from = rewriteEnd(link.from, removedKey);
    link.to = rewriteEnd(link.to, removedKey);
  }
  return hoistNode(child, ancestors, ctx);
}

/** Hoists every packed group out of `nodes`, mutating the records and `links`' scoped endpoints in place. */
export function hoistPackedGroups(
  nodes: readonly DescriptiveNode[],
  links: readonly DescriptiveLink[],
  separator: string | undefined,
): DescriptiveNode[] {
  const ctx: HoistContext = { links, separator: separator ?? DEFAULT_SEPARATOR };
  return nodes.map((n) => hoistNode(n, [], ctx));
}
