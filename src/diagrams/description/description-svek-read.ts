/**
 * The solved svek pass read back as the tree description's renderer draws (dsd D3): every opened cluster and every node
 * of the `Bibliotekon`, each where core holds it when this is called. `SvekResult#calculateDimension` moves the pass
 * between its ink walk and the draw (`SvekResult.java:69-135`), so the layout reads twice.
 */
import type { Entity } from '../../core/abel/Entity.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import { nodeGeoOf, type NodeGeoContext } from './description-node-geo.js';
import type { DescriptionNodeGeo } from './layout-helpers-types.js';
import { tickOf } from './parse-state-entities.js';
import { opalesOf } from '../../core/svek/solved-opales.js';
import { clusterBox, drawnClusters, type SolvedSvekPass } from '../../core/svek/solved-svek-pass.js';

/** One entity the pass draws. */
interface Placed {
  readonly entity: Entity;
  readonly geo: DescriptionNodeGeo;
}

/** The nearest ancestor the pass drew as a cluster: a packed group's children hang on the group above it. */
function parentOf(entity: Entity, clusters: ReadonlyMap<Entity, DescriptionNodeGeo>): DescriptionNodeGeo | undefined {
  let parent = entity.getParentContainer();
  while (parent !== undefined && !parent.isRoot()) {
    const geo = clusters.get(parent);
    if (geo !== undefined) return geo;
    parent = parent.getParentContainer();
  }
  return undefined;
}

/**
 * `EntityImagePort#upPosition`: the port's top edge above its cluster's centre puts its label above.
 * @see ~/git/knowvah/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImagePort.java:76-82
 */
function placePortLabel(port: DescriptionNodeGeo, cluster: DescriptionNodeGeo): void {
  port.portLabelAbove = port.y < cluster.y + cluster.height / 2;
}

/** Every node of the pass as a geo leaf. */
function placedNodes(pass: ReadPass, ctx: NodeGeoContext, sb: StringBounder): Placed[] {
  const { bibliotekon, entityOf } = pass;
  const opales = opalesOf(bibliotekon, sb);
  return bibliotekon.allNodes().map((node) => {
    const entity = entityOf.get(node)!;
    const box = { x: node.getMinX(), y: node.getMinY(), width: node.getWidth(), height: node.getHeight() };
    const geo = nodeGeoOf(entity, box, ctx);
    const opale = opales.get(entity);
    return { entity, geo: opale === undefined ? geo : { ...geo, opale } };
  });
}

/** The solved pass and its {@link indexPass} maps. */
type ReadPass = Pick<SolvedSvekPass, 'bibliotekon' | 'entityOf'>;

/** The pass as the renderer's tree, siblings in creation order. */
export function readNodes(pass: ReadPass, ctx: NodeGeoContext, stringBounder: StringBounder): DescriptionNodeGeo[] {
  const { bibliotekon } = pass;
  const clusters = drawnClusters(bibliotekon).map((cluster): Placed => {
    const entity = cluster.getGroup();
    return { entity, geo: nodeGeoOf(entity, clusterBox(cluster), ctx, []) };
  });
  const clusterOf = new Map(clusters.map((p) => [p.entity, p.geo]));
  const roots: DescriptionNodeGeo[] = [];
  const placed = [...clusters, ...placedNodes(pass, ctx, stringBounder)];
  for (const { entity, geo } of placed.sort((a, b) => tickOf(a.entity) - tickOf(b.entity))) {
    const parent = parentOf(entity, clusterOf);
    if (parent === undefined) {
      roots.push(geo);
      continue;
    }
    parent.children.push(geo);
    if (geo.symbol === 'port') placePortLabel(geo, parent);
  }
  return roots;
}
