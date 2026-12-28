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
import type { LeafImageSkinParam } from '../../core/svek/image/AbstractEntityImage.js';
import { EntityImageTransitionLabel } from '../../core/svek/image/EntityImageTransitionLabel.js';
import type { DescriptionDiagramAST, DescriptiveNode } from './ast.js';
import { DescriptionDiagram } from './DescriptionDiagram.js';
import { visibleStereotypeLabels } from './element-grammar.js';
import type { Bbox, DescriptionNodeGeo } from './layout-helpers-types.js';
import { UrlBuilder } from '../../core/url/UrlBuilder.js';
import { UrlMode } from '../../core/url/UrlMode.js';

/** What a geo node is built from besides its entity and box. */
export interface NodeGeoContext {
  /** Each entity's AST record. A phantom group of `set separator` has none. */
  readonly records: ReadonlyMap<Entity, DescriptiveNode>;
  /** The written ids more than one entity carries: those are keyed by their qualified name. */
  readonly sharedIds: ReadonlySet<string>;
  readonly stereotypeRules: NonNullable<DescriptionDiagramAST['stereotypeVisibilityRules']>;
  readonly topurl: string | undefined;
}

/** Every AST node by the core entity it stands for. */
function nodesByEntity(nodes: readonly DescriptiveNode[]): Map<Entity, DescriptiveNode> {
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
export function nodeGeoContext(ast: DescriptionDiagramAST, topurl: string | undefined): NodeGeoContext {
  const records = nodesByEntity(ast.nodes);
  const seen = new Set<string>();
  const sharedIds = new Set<string>();
  for (const { id } of records.values()) {
    if (seen.has(id)) sharedIds.add(id);
    seen.add(id);
  }
  return { records, sharedIds, stereotypeRules: ast.stereotypeVisibilityRules ?? [], topurl };
}

/** The key a geo node goes by: the written id, or the qualified name of a phantom group or a shared id. */
function geoIdOf(entity: Entity, record: DescriptiveNode | undefined, ctx: NodeGeoContext): string {
  if (record === undefined || ctx.sharedIds.has(record.id)) return entity.getQuark().getQualifiedName();
  return record.id;
}

/**
 * The geo's resolved url (`Entity#getUrl99`) from the AST's raw `[[...]]` token. The parser has no theme, so
 * resolution happens here (flagged deviation: `CommandCreateElementFull.java:340-345` resolves at parse time with
 * `new UrlBuilder(skinParam.getValue("topurl"), UrlMode.STRICT).getUrl(urlString)`). `Url` keeps private fields, so
 * the result is copied to a plain object (`EntityUrl`).
 */
function resolveNodeUrl(token: string | undefined, topurl: string | undefined): DescriptionNodeGeo['url'] {
  if (token === undefined) return undefined;
  const url = new UrlBuilder(topurl ?? null, UrlMode.STRICT).getUrl(token);
  return url === null ? undefined : { url: url.getUrl(), tooltip: url.getTooltip() };
}

/** The printed stereotypes, and the full list when `hide stereotype` printed fewer (`styleStereotype`). */
function stereotypeFields(record: DescriptiveNode, ctx: NodeGeoContext): Partial<DescriptionNodeGeo> {
  const visible = visibleStereotypeLabels(record.stereotype, ctx.stereotypeRules) ?? [];
  const all = record.stereotype ?? [];
  return {
    ...(visible.length > 0 ? { stereotype: visible } : {}),
    ...(all.length > visible.length ? { styleStereotype: all } : {}),
    ...(record.stereotypeSprite === undefined ? {} : { stereotypeSprite: record.stereotypeSprite }),
  };
}

/** What a leaf and a group both copy from their record. */
function lookFields(record: DescriptiveNode, ctx: NodeGeoContext): Partial<DescriptionNodeGeo> {
  const url = resolveNodeUrl(record.url, ctx.topurl);
  return {
    ...stereotypeFields(record, ctx),
    ...(url === undefined ? {} : { url }),
    ...(record.color === undefined ? {} : { color: record.color }),
    ...(record.entityStyle === undefined ? {} : { entityStyle: record.entityStyle }),
    ...(record.naturalAlignment === undefined ? {} : { naturalAlignment: record.naturalAlignment }),
    ...(record.entitySizing === undefined ? {} : { entitySizing: record.entitySizing }),
  };
}

/** The `leafType` payload of a map, json or Problem Frames leaf. */
function leafFields(record: DescriptiveNode): Partial<DescriptionNodeGeo> {
  return {
    ...(record.leafType === undefined ? {} : { leafType: record.leafType }),
    ...(record.jsonValue === undefined ? {} : { jsonValue: record.jsonValue }),
    ...(record.mapBodier === undefined ? {} : { mapBodier: record.mapBodier }),
  };
}

/** The skin param core's leaf images read for `entity`, which a description entity's diagram always has (dsd T8). */
export function descriptionSkinParamOf(entity: Entity): LeafImageSkinParam {
  const diagram = entity.getDiagram();
  if (!(diagram instanceof DescriptionDiagram))
    throw new IllegalStateException(`entity ${entity.getName()} is not in a description diagram`);
  return diagram.getSkinParam();
}

/** A node-style link's label is core's own image (`GeneralImageBuilder.java:218-219`). */
export function transitionLabelImageOf(entity: Entity): EntityImageTransitionLabel {
  return new EntityImageTransitionLabel(entity, descriptionSkinParamOf(entity));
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
    name: entity.getName(),
    qualifiedName: entity.getQuark().getQualifiedName(),
    path: entity.getQuark().toStringPoint(),
    symbol: record?.symbol ?? 'package',
    display: record?.display ?? entity.getName(),
    ...box,
    children: children ?? [],
    ...(record === undefined ? {} : lookFields(record, ctx)),
    ...(entity.isHidden() ? { hidden: true as const } : {}),
  };
  if (record === undefined) return geo;
  if (children === undefined) Object.assign(geo, leafFields(record));
  if (record.leafType === 'transitionLabel') geo.image = transitionLabelImageOf(entity);
  if (record.declaredAsGroup === true) geo.declaredAsGroup = true;
  if (children !== undefined && record.groupType !== undefined) geo.groupType = record.groupType;
  return geo;
}
