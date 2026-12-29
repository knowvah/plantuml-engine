/**
 * One drawn entity of a description layout as the `DescriptionNodeGeo` description's renderer draws (dsd D3): the
 * identity core gave it (uid, name, qualified name), its box, and what the parse recorded about its looks. Read for a
 * solved svek pass (`description-svek-read.ts`) and for the ELK maker (`description-elk-adapter.ts`).
 *
 * Port-only: upstream draws the `IEntityImage` and the `Cluster` the driver built. Retired with the renderer it feeds
 * (#302, #303).
 */
import type { Entity } from '../../core/abel/Entity.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import type { DescriptionDiagramAST, DescriptiveNode } from './ast.js';
import type { Bbox, DescriptionNodeGeo } from './layout-helpers-types.js';

/** What a geo node is built from besides its entity and box. */
export interface NodeGeoContext {
  /** Each entity's AST record. A phantom group of `set separator` has none. */
  readonly records: ReadonlyMap<Entity, DescriptiveNode>;
  /** The written ids more than one entity carries: those are keyed by their qualified name. */
  readonly sharedIds: ReadonlySet<string>;
}

/** Every AST node by the core entity it stands for. */
export function nodesByEntity(nodes: readonly DescriptiveNode[]): Map<Entity, DescriptiveNode> {
  const out = new Map<Entity, DescriptiveNode>();
  const walk = (list: readonly DescriptiveNode[]): void => {
    for (const n of list) {
      if (n.entity !== undefined) out.set(n.entity, n);
      walk(n.children);
    }
  };
  walk(nodes);
  return out;
}

/** The {@link NodeGeoContext} of one layout. */
export function nodeGeoContext(ast: DescriptionDiagramAST): NodeGeoContext {
  const records = nodesByEntity(ast.nodes);
  const seen = new Set<string>();
  const sharedIds = new Set<string>();
  for (const { id } of records.values()) {
    if (seen.has(id)) sharedIds.add(id);
    seen.add(id);
  }
  return { records, sharedIds };
}

/** The key a geo node goes by: the written id, or the qualified name of a phantom group or a shared id. */
function geoIdOf(entity: Entity, record: DescriptiveNode | undefined, ctx: NodeGeoContext): string {
  if (record === undefined || ctx.sharedIds.has(record.id)) return entity.getQuark().getQualifiedName();
  return record.id;
}

/** `entity` drawn in `box`: a group when `children` is given, a leaf otherwise. */
export function nodeGeoOf(
  entity: Entity,
  box: Bbox,
  ctx: NodeGeoContext,
  children?: DescriptionNodeGeo[],
): DescriptionNodeGeo {
  const record = ctx.records.get(entity);
  // Only the phantom group `set separator` builds has no record, and it draws as a package.
  if (record === undefined && children === undefined)
    throw new IllegalStateException(`description leaf ${entity.getName()} has no AST record`);
  const geo: DescriptionNodeGeo = {
    id: geoIdOf(entity, record, ctx),
    uid: entity.getUid(),
    path: entity.getQuark().toStringPoint(),
    symbol: record?.symbol ?? 'package',
    display: record?.display ?? entity.getName(),
    ...box,
    children: children ?? [],
    ...(entity.isHidden() ? { hidden: true as const } : {}),
  };
  if (record === undefined) return geo;
  if (children === undefined && record.leafType !== undefined) geo.leafType = record.leafType;
  return geo;
}
