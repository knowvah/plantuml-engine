/**
 * The solved svek pass read back as the geometry class's renderer draws (csd T12, D3): a leaf for every node, in
 * `Bibliotekon#allNodes` order, and a namespace for every drawn cluster, in `allCluster` order, each where core holds
 * it when this is called. `SvekResult#calculateDimension` moves the pass between its ink walk and the draw
 * (`SvekResult.java:69-135`), so the layout reads twice.
 */
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { StringBounder } from '../../core/klimt/font/StringBounder.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { IllegalStateException } from '../../core/real/AbstractReal.js';
import type { Bibliotekon } from '../../core/svek/Bibliotekon.js';
import { EntityImageProtected } from '../../core/svek/EntityImageProtected.js';
import { opalesOf, type NoteOpale } from '../../core/svek/solved-opales.js';
import { clusterBox, drawnClusters, type ClusterBox, type SolvedSvekPass } from '../../core/svek/solved-svek-pass.js';
import type { SvekNode } from '../../core/svek/SvekNode.js';
import type { Theme } from '../../core/theme.js';
import type { ClassDiagramAST, Classifier } from './ast.js';
import type { ClassDiagram } from './ClassDiagram.js';
import { classifierGeoAt, namespaceGeoAt } from './class-geo-builders.js';
import { stampEntityPort } from './class-geo-builders-port.js';
import type { ClassifierGeo, ClassLeafGeo, NamespaceGeo } from './class-geo-types.js';
import { stampHexagonInk } from './class-hexagon-leaf.js';
import type { ClassLeafImages } from './class-leaf-image.js';
import { scaleClassTheme } from './class-scale-geo.js';
import { isClassEntityPort } from './renderer-entity-port.js';
import { noteGeoAt, tipGeosAt, tipMetricsOf } from './note-geo.js';

/** What a page is read back with. */
export interface ClassReadContext {
  /** The page, its empty groups collapsed to leaf records. */
  readonly ast: ClassDiagramAST;
  readonly diagram: ClassDiagram;
  readonly images: ClassLeafImages;
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
}

/** The solved pass, moved or not. */
type ReadPass = Pick<SolvedSvekPass, 'bibliotekon' | 'entityOf'>;

interface LeafRead {
  readonly bibliotekon: Bibliotekon;
  readonly ctx: ClassReadContext;
  readonly opales: ReadonlyMap<Entity, NoteOpale>;
}

/** The box of the cluster `entity` is in, none at the root (`GeneralImageBuilder.java:126`). */
function parentBox(entity: Entity, bibliotekon: Bibliotekon): ClusterBox | undefined {
  const cluster = bibliotekon.getCluster(entity.getParentContainer()!); // only the root has none
  return cluster === undefined ? undefined : clusterBox(cluster);
}

/** What the renderer needs of a leaf that only the solved node knows. */
function stampSolved(geo: ClassifierGeo, node: SvekNode, entity: Entity, { ctx, bibliotekon }: LeafRead): void {
  const { theme, measurer, ast, images } = ctx;
  const impact = images.impactOf(entity);
  if (impact !== undefined) geo.lollipopImpact = impact;
  if (isClassEntityPort(geo)) stampEntityPort(geo, parentBox(entity, bibliotekon), { theme, measurer });
  // Smetana never calls `SvekNode#setPolygon`, so its hexagon draws no outline.
  const polygon = ast.layoutEngine === 'smetana' ? undefined : node.getPolygon();
  if (polygon !== undefined) stampHexagonInk(geo, polygon, scaleClassTheme(theme, 1), measurer, ast.sprites);
}

function classifierGeoOf(node: SvekNode, entity: Entity, classifier: Classifier, read: LeafRead): ClassifierGeo {
  const { ctx } = read;
  const box = { x: node.getMinX(), y: node.getMinY(), width: node.getWidth(), height: node.getHeight() };
  const geo = classifierGeoAt(classifier, ctx.images.measuredOf(classifier), box, {
    uid: entity.getUid(),
    hidden: node.isHidden(),
    protectedLeaf: node.getImage() instanceof EntityImageProtected,
    theme: ctx.theme,
  });
  stampSolved(geo, node, entity, read);
  return geo;
}

/** The geos of one node: one, or one per tip. */
function leavesOf(node: SvekNode, entity: Entity, read: LeafRead): ClassLeafGeo[] {
  const { ctx, opales } = read;
  const { images, theme, measurer } = ctx;
  const classifier = images.classifierOf(entity);
  if (classifier !== undefined) return [classifierGeoOf(node, entity, classifier, read)];
  const notes = images.notesOf(entity);
  const placement = { uid: entity.getUid(), hidden: node.isHidden(), opale: opales.get(entity) };
  if (entity.getLeafType() !== LeafType.TIPS)
    return notes.map((note) => noteGeoAt(note, images.noteMeasure(note), node.getPosition(), placement));
  const tips = notes.map((note) => ({ note, measure: images.noteMeasure(note) }));
  return tipGeosAt(tips, node.getPosition(), placement, tipMetricsOf(theme, measurer));
}

export function readLeaves(pass: ReadPass, ctx: ClassReadContext, stringBounder: StringBounder): ClassLeafGeo[] {
  const read = { ctx, bibliotekon: pass.bibliotekon, opales: opalesOf(pass.bibliotekon, stringBounder) };
  // `indexPass` refused a node with no entity (`solved-svek-pass.ts`).
  return pass.bibliotekon.allNodes().flatMap((node) => leavesOf(node, pass.entityOf.get(node)!, read));
}

export function readNamespaces({ bibliotekon }: ReadPass, ctx: ClassReadContext): NamespaceGeo[] {
  return drawnClusters(bibliotekon).map((cluster) => {
    const group = cluster.getGroup();
    const record = ctx.diagram.namespaceOrClaimPhantom(group);
    if (record === undefined) throw new IllegalStateException(`the cluster ${group.getName()} has no AST record`);
    return namespaceGeoAt(record, clusterBox(cluster), ctx, { uid: group.getUid(), hidden: group.isHidden() });
  });
}
