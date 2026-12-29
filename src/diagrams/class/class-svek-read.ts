/**
 * The solved svek pass read back as the geometry class's renderer draws (csd T12, D3): a leaf for every node, in
 * `Bibliotekon#allNodes` order, each where core holds it when this is called. Core draws the clusters itself (#302). `SvekResult#calculateDimension` moves the pass between its ink walk and the draw
 * (`SvekResult.java:69-135`), so the layout reads twice.
 */
import type { Entity } from '../../core/abel/Entity.js';
import { LeafType } from '../../core/abel/LeafType.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { Bibliotekon } from '../../core/svek/Bibliotekon.js';
import { EntityImageProtected } from '../../core/svek/EntityImageProtected.js';
import { type SolvedSvekPass } from '../../core/svek/solved-svek-pass.js';
import type { SvekNode } from '../../core/svek/SvekNode.js';
import type { Theme } from '../../core/theme.js';
import type { ClassDiagramAST, Classifier } from './ast.js';
import type { ClassDiagram } from './ClassDiagram.js';
import { classifierGeoAt, noteGeoAt } from './class-geo-builders.js';
import type { ClassifierGeo, ClassLeafGeo, NoteGeo } from './class-geo-types.js';
import type { ClassLeafImages } from './class-leaf-image.js';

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
}

function classifierGeoOf(node: SvekNode, entity: Entity, classifier: Classifier, read: LeafRead): ClassifierGeo {
  const { ctx } = read;
  const box = { x: node.getMinX(), y: node.getMinY(), width: node.getWidth(), height: node.getHeight() };
  return classifierGeoAt(classifier, box, {
    uid: entity.getUid(),
    hidden: node.isHidden(),
    protectedLeaf: node.getImage() instanceof EntityImageProtected,
    theme: ctx.theme,
    coreLeaf: ctx.images.coreLeafOf(entity, node.getImage()),
  });
}

/** The geo of a note or tips node: core's image on the node's box. */
function noteGeoOf(node: SvekNode, entity: Entity, read: LeafRead): NoteGeo {
  const { images } = read.ctx;
  const box = { x: node.getMinX(), y: node.getMinY(), width: node.getWidth(), height: node.getHeight() };
  return noteGeoAt(box, {
    // `indexPass` refused a node with no record (`solved-svek-pass.ts`).
    id: images.noteOf(entity)!.id,
    kind: entity.getLeafType() === LeafType.TIPS ? 'tips' : 'note',
    uid: entity.getUid(),
    hidden: node.isHidden(),
    coreLeaf: images.coreLeafOf(entity, node.getImage()),
  });
}

/** The geo of one node. */
function leafOf(node: SvekNode, entity: Entity, read: LeafRead): ClassLeafGeo {
  const classifier = read.ctx.images.classifierOf(entity);
  return classifier === undefined ? noteGeoOf(node, entity, read) : classifierGeoOf(node, entity, classifier, read);
}

export function readLeaves(pass: ReadPass, ctx: ClassReadContext): ClassLeafGeo[] {
  const read = { ctx, bibliotekon: pass.bibliotekon };
  // `indexPass` refused a node with no entity (`solved-svek-pass.ts`).
  return pass.bibliotekon.allNodes().map((node) => leafOf(node, pass.entityOf.get(node)!, read));
}
