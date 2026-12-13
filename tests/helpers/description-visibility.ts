/** Which nodes of a description AST core hides or removes (`net/atmp/CucaDiagram.java:778-812`). */
import type { Entity } from '../../src/core/abel/Entity.js';
import type { DescriptiveNode } from '../../src/diagrams/description/ast.js';

function idsWhere(
  nodes: readonly DescriptiveNode[],
  test: (entity: Entity) => boolean,
  out = new Set<string>(),
): Set<string> {
  for (const node of nodes) {
    if (node.entity !== undefined && test(node.entity)) out.add(node.id);
    idsWhere(node.children, test, out);
  }
  return out;
}

/** The ids of the nodes whose entity is hidden, at any depth. */
export function hiddenNodeIds(nodes: readonly DescriptiveNode[]): Set<string> {
  return idsWhere(nodes, (entity) => entity.isHidden());
}

/** The ids of the nodes whose entity is removed, at any depth. */
export function removedNodeIds(nodes: readonly DescriptiveNode[]): Set<string> {
  return idsWhere(nodes, (entity) => entity.isRemoved());
}
