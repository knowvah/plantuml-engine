/**
 * cmde D4: the `DescriptionDiagramAST` layout, ELK and render read, projected from the page's `DescriptionDiagram`.
 *
 * Each bound entity contributes its record (D6) with `entity` and `creationIndex` (its uid's `cpt1` tick) set from
 * the diagram, filed under the group it was declared in, in creation order. The record keeps the written id: a dotted
 * id's quark name is its last segment and layout rebuilds the phantom groups from the dotted id
 * (`namespace-groups.ts#buildNamespaceGroups`), so the quark path is not projected until the svek umbrellas (#301,
 * #303) retire the projection. `base` carries what the diagram does not model yet (annotations, sprites, links,
 * directives).
 *
 * The root group and `gotoGroup` are core's, reached through `DescriptionDiagram` (`net/atmp/CucaDiagram.java:151-158`,
 * `:344-365`).
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { DescriptionDiagramAST, DescriptiveNode } from './ast.js';
import type { DescriptionDiagram } from './DescriptionDiagram.js';
import { hoistPackedGroups } from './description-packed-groups.js';
import { tickOf } from './parse-state-entities.js';

/** Each group's declared records, in creation order, with `entity`/`creationIndex` set on every record. */
function declaredChildren(diagram: DescriptionDiagram): Map<Entity, DescriptiveNode[]> {
  const result = new Map<Entity, DescriptiveNode[]>();
  for (const entity of diagram.boundEntities()) {
    const node = diagram.getNode(entity) as DescriptiveNode;
    node.entity = entity;
    node.creationIndex = tickOf(entity);
    const scope = diagram.getScope(entity) as Entity;
    const list = result.get(scope);
    if (list === undefined) result.set(scope, [node]);
    else list.push(node);
  }
  return result;
}

/** Fills `base.nodes` from `diagram`, which the layout then runs on. */
export function descriptionAstFromDiagram(
  diagram: DescriptionDiagram,
  base: DescriptionDiagramAST,
): DescriptionDiagramAST {
  const children = declaredChildren(diagram);
  for (const entity of diagram.boundEntities()) {
    const node = diagram.getNode(entity) as DescriptiveNode;
    node.children = [...diagram.getInlineChildren(entity), ...(children.get(entity) ?? [])];
  }
  base.nodes = hoistPackedGroups(
    children.get(diagram.getRootGroup()) ?? [],
    base.links,
    diagram.getNamespaceSeparator(),
  );
  base.diagram = diagram;
  return base;
}
