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
import type { Together } from '../../core/abel/Together.js';
import type { DescriptionDiagramAST, DescriptiveNode } from './ast.js';
import type { DescriptionDiagram } from './DescriptionDiagram.js';
import { hoistPackedGroups } from './description-packed-groups.js';
import { tickOf } from './parse-state-entities.js';
import { TOGETHER_FRAME_PREFIX, type DescriptionTogether } from './together.js';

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

/** The `together` blocks, in opening order; members are the entities each block was current for at creation. */
function togethersOf(diagram: DescriptionDiagram): DescriptionTogether[] {
  const blocks = diagram.getTogetherBlocks();
  const idOf = (t: Together): string => `${TOGETHER_FRAME_PREFIX}${blocks.indexOf(t)}`;
  const result = blocks.map((t): DescriptionTogether => {
    const parent = t.getParent();
    return { id: idOf(t), members: [], ...(parent !== undefined ? { parentId: idOf(parent) } : {}) };
  });
  for (const entity of diagram.boundEntities()) {
    const together = entity.getTogether();
    if (together !== undefined)
      result[blocks.indexOf(together)]?.members.push(diagram.getNode(entity) as DescriptiveNode);
  }
  return result;
}

/** Fills `base.nodes` (and `base.togethers` when a block was opened) from `diagram`. */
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
  if (diagram.getTogetherBlocks().length > 0) base.togethers = togethersOf(diagram);
  return base;
}
