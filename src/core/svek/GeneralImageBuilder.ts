/**
 * `GeneralImageBuilder#createEntityImageBlockInternal`: upstream's one dispatch from a leaf to its image, in upstream's
 * order. Ported arms: `NOTE`, `ACTIVITY`, `PORTIN`/`PORTOUT`, `STATE` (border point, empty description,
 * `<<sdlreceive>>`, plain), `CIRCLE_START`/`JUNCTION`, `CIRCLE_END`, `BRANCH`/`STATE_CHOICE`, `CIRCLE`, `DESCRIPTION`,
 * `USECASE`, `USECASE_BUSINESS`, `MAP`, `JSON`, `SYNCHRO_BAR`/`STATE_FORK_JOIN`, `EMPTY_PACKAGE`, `PSEUDO_STATE`,
 * `STATE_TRANSITION_LABEL`, `DEEP_HISTORY`, the four Chen EER leaves and the `DOMAIN`/`REQUIREMENT` chain. Every other
 * arm (`isLikeClass`, lollipops, `OBJECT`, `ARC_CIRCLE`, `POINT_FOR_ASSOCIATION`, `ASSOCIATION`, `TIPS`) belongs to an
 * engine that still builds its own images (`LeafImageOf`); each throws, naming the owner, rather than answer a guess.
 *
 * Entry point name kept. `graphvizVersion` is not carried, and `links` is read off the leaf's own diagram
 * (`entity-image-description-of.ts`). The `DESCRIPTION` arm's two interface "eye" images sit behind
 * `GlobalConfig.USE_INTERFACE_EYE1`/`2`, both `false` (`GlobalConfig.java`), so that arm always answers
 * `EntityImageDescription`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/GeneralImageBuilder.java:104-262
 */
import type { Entity } from '../abel/Entity.js';
import { isLikeClass, LeafType } from '../abel/LeafType.js';
import type { ContactLines } from '../dot/Neighborhood.js';
import { EntityImageProtected } from './EntityImageProtected.js';
import { EntityPosition } from '../abel/EntityPosition.js';
import { GUILLEMET_DOUBLE_COMPARATOR } from '../stereo/StereotypeDecoration.js';
import type { ClusterLayout } from './cluster-layout.js';
import type { NodeCorners } from './image/AbstractEntityImageBorder.js';
import { EntityImageActivity, type NodePolygons } from './image/EntityImageActivity.js';
import { EntityImageAssociation } from './image/EntityImageAssociation.js';
import { EntityImageAssociationPoint } from './image/EntityImageAssociationPoint.js';
import { EntityImageLollipopInterface } from './image/EntityImageLollipopInterface.js';
import { EntityImageBranch } from './image/EntityImageBranch.js';
import { EntityImageCircleEnd } from './image/EntityImageCircleEnd.js';
import { EntityImageCircleStart } from './image/EntityImageCircleStart.js';
import { EntityImageChenAttribute } from './image/EntityImageChenAttribute.js';
import { EntityImageChenCircle } from './image/EntityImageChenCircle.js';
import { EntityImageChenEntity } from './image/EntityImageChenEntity.js';
import { EntityImageChenRelationship } from './image/EntityImageChenRelationship.js';
import { EntityImageEmptyPackage, type EmptyPackageSkinParam } from './image/EntityImageEmptyPackage.js';
import type { PortionShower } from '../cucadiagram/PortionShower.js';
import { EntityImageDeepHistory } from './image/EntityImageDeepHistory.js';
import { EntityImagePseudoState } from './image/EntityImagePseudoState.js';
import { EntityImageState } from './image/EntityImageState.js';
import { EntityImageState2, SDL_RECEIVE_LABEL } from './image/EntityImageState2.js';
import { EntityImageStateBorder } from './image/EntityImageStateBorder.js';
import { EntityImageStateEmptyDescription } from './image/EntityImageStateEmptyDescription.js';
import { type EntityImageJson, entityImageJsonOf } from './image/EntityImageJson.js';
import type { EntityImageDescription } from './image/EntityImageDescription.js';
import { entityImageDescriptionOf } from './image/entity-image-description-of.js';
import { EntityImagePort } from './image/EntityImagePort.js';
import { problemFramesImageOf, type ProblemFramesImage } from '../descdiagram/problem-frames-image-of.js';
import { type EntityImageMap, entityImageMapOf } from './image/EntityImageMap.js';
import { EntityImageClass } from './image/EntityImageClass.js';
import type { ClassImageSkinParam } from './image/EntityImageClassHeader.js';
import { EntityImageObject } from './image/EntityImageObject.js';
import { EntityImageNote } from './image/EntityImageNote.js';
import { EntityImageTips, type TipsBibliotekon, type TipsNode } from './image/EntityImageTips.js';
import type { InnerActivity } from './InnerActivity.js';
import type { SvekNode } from './SvekNode.js';
import { EntityImageSynchroBar } from './image/EntityImageSynchroBar.js';
import { EntityImageTransitionLabel } from './image/EntityImageTransitionLabel.js';
import { UnportedError } from './UnportedError.js';

/** The images this builder answers. */
export type LegacyLeafImage =
  | EntityImageActivity
  | EntityImageCircleStart
  | EntityImageCircleEnd
  | EntityImageBranch
  | EntityImageLollipopInterface
  | EntityImageAssociation
  | EntityImageAssociationPoint
  | EntityImageSynchroBar
  | EntityImageNote
  | EntityImageTips
  | EntityImageEmptyPackage
  | EntityImageTransitionLabel
  | EntityImageChenEntity
  | EntityImageChenRelationship
  | EntityImageChenAttribute
  | EntityImageChenCircle
  | EntityImageStateBorder
  | EntityImageStateEmptyDescription
  | EntityImageState2
  | EntityImagePseudoState
  | EntityImageMap
  | EntityImageObject
  | EntityImageClass
  | EntityImageProtected
  | EntityImageJson
  | EntityImageDescription
  | EntityImagePort
  | ProblemFramesImage
  /** Also an empty inner activity's image, stored by `Entity#overrideImage` (`GroupMakerActivity.java:113-114`). */
  | EntityImageState
  /** An autarkic group's image, stored by `Entity#overrideImage` (`GroupMakerActivity`), never built here. */
  | InnerActivity;

/** The clear border around a class with a neighbourhood. @see GeneralImageBuilder.java:114 */
export const PROTECTED_BORDER = 20;

/** The skin param the dispatch hands its images: the leaf images' own, and the sprites a description's creole reads. */
export type ImageBuilderSkinParam = EmptyPackageSkinParam & ClassImageSkinParam;

/** The slice of `Bibliotekon` the images read: a node's polygon and corner, and the cluster of a group. */
export interface ImageBibliotekon extends NodePolygons, NodeCorners, ContactLines, TipsBibliotekon {
  getNode(
    entity: Entity,
  ): ({ getPolygon(): ReturnType<SvekNode['getPolygon']>; getMinY(): number } & TipsNode) | undefined;
  getCluster(group: Entity): ClusterLayout | undefined;
}

/** What the dispatch reads beside the leaf: `DotData`'s two answers. @see GraphvizImageBuilder.java:429-431 */
export interface ImageBuilderContext {
  readonly isHideEmptyDescriptionForState: boolean;
  readonly portionShower: PortionShower;
}

/** The `STATE` arm. @see GeneralImageBuilder.java:130-143 */
function createStateImage(
  leaf: Entity,
  skinParam: EmptyPackageSkinParam,
  bibliotekon: ImageBibliotekon,
  isHideEmptyDescriptionForState: boolean,
): LegacyLeafImage {
  if (leaf.getEntityPosition() !== EntityPosition.NORMAL) {
    const parentContainer = leaf.getParentContainer();
    const stateParent = parentContainer === undefined ? undefined : bibliotekon.getCluster(parentContainer);
    return new EntityImageStateBorder(leaf, stateParent, bibliotekon, skinParam);
  }
  if (isHideEmptyDescriptionForState && leaf.getBodier().getRawBody().length === 0)
    return new EntityImageStateEmptyDescription(leaf, skinParam);

  if (leaf.getStereotype()?.getLabel(GUILLEMET_DOUBLE_COMPARATOR) === SDL_RECEIVE_LABEL)
    return new EntityImageState2(leaf, skinParam);

  return new EntityImageState(leaf, skinParam);
}

/** The `PORTIN`/`PORTOUT` arm: the port on its parent's cluster. @see GeneralImageBuilder.java:123-127 */
function createPortImage(leaf: Entity, skinParam: ImageBuilderSkinParam, bibliotekon: ImageBibliotekon) {
  const parentContainer = leaf.getParentContainer();
  const parent = parentContainer === undefined ? undefined : bibliotekon.getCluster(parentContainer);
  return new EntityImagePort(leaf, parent, bibliotekon, skinParam);
}

/** The leaf types `EntityImageDescription` draws whatever their symbol. @see GeneralImageBuilder.java:162-180 */
const DESCRIPTION_LEAF_TYPES: ReadonlySet<LeafType | undefined> = new Set([
  LeafType.CIRCLE,
  LeafType.DESCRIPTION,
  LeafType.USECASE,
  LeafType.USECASE_BUSINESS,
]);

/** @see GeneralImageBuilder.java:104-262 */
export function createEntityImageBlockInternal(
  leaf: Entity,
  skinParam: ImageBuilderSkinParam,
  bibliotekon: ImageBibliotekon,
  context: ImageBuilderContext,
): LegacyLeafImage {
  const { portionShower } = context;
  if (leaf.isRemoved()) throw new Error('IllegalStateException');

  const leafType = leaf.getLeafType();
  // GeneralImageBuilder.java:110-117
  if (leafType !== undefined && isLikeClass(leafType)) {
    const entityImageClass = new EntityImageClass(leaf, skinParam, portionShower);
    const neighborhood = leaf.getNeighborhood();
    if (neighborhood !== undefined)
      return new EntityImageProtected(entityImageClass, PROTECTED_BORDER, neighborhood, bibliotekon);

    return entityImageClass;
  }
  if (leafType === LeafType.NOTE) return new EntityImageNote(leaf, skinParam);

  if (leafType === LeafType.ACTIVITY) return new EntityImageActivity(leaf, skinParam, bibliotekon);

  if (leafType === LeafType.PORTIN || leafType === LeafType.PORTOUT)
    return createPortImage(leaf, skinParam, bibliotekon);

  if (leafType === LeafType.STATE)
    return createStateImage(leaf, skinParam, bibliotekon, context.isHideEmptyDescriptionForState);

  // A junction draws like the initial pseudostate but stays its own LeafType (GeneralImageBuilder.java:145-151).
  if (leafType === LeafType.CIRCLE_START || leafType === LeafType.JUNCTION)
    return new EntityImageCircleStart(leaf, skinParam);

  if (leafType === LeafType.CIRCLE_END) return new EntityImageCircleEnd(leaf, skinParam);

  if (leafType === LeafType.BRANCH || leafType === LeafType.STATE_CHOICE) return new EntityImageBranch(leaf, skinParam);

  // GeneralImageBuilder.java:159-160
  if (leafType === LeafType.LOLLIPOP_FULL || leafType === LeafType.LOLLIPOP_HALF)
    return new EntityImageLollipopInterface(leaf, skinParam);

  if (DESCRIPTION_LEAF_TYPES.has(leafType))
    return entityImageDescriptionOf(leaf, skinParam, portionShower, bibliotekon);

  // GeneralImageBuilder.java:184-185
  if (leafType === LeafType.OBJECT) return new EntityImageObject(leaf, skinParam, portionShower);

  // GeneralImageBuilder.java:187-191
  if (leafType === LeafType.MAP) return entityImageMapOf(leaf, skinParam, portionShower);

  if (leafType === LeafType.JSON) return entityImageJsonOf(leaf, skinParam, portionShower);

  if (leafType === LeafType.SYNCHRO_BAR || leafType === LeafType.STATE_FORK_JOIN)
    return new EntityImageSynchroBar(leaf, skinParam);

  // GeneralImageBuilder.java:200-201
  if (leafType === LeafType.POINT_FOR_ASSOCIATION) return new EntityImageAssociationPoint(leaf, skinParam);

  if (leafType === LeafType.EMPTY_PACKAGE) {
    // GeneralImageBuilder.java:201-206
    if (leaf.getUSymbol() !== undefined) return entityImageDescriptionOf(leaf, skinParam, portionShower, bibliotekon);

    return new EntityImageEmptyPackage(leaf, skinParam, portionShower);
  }

  // GeneralImageBuilder.java:212-213
  if (leafType === LeafType.ASSOCIATION) return new EntityImageAssociation(leaf, skinParam);

  // GeneralImageBuilder.java:215-222
  if (leafType === LeafType.PSEUDO_STATE) return new EntityImagePseudoState(leaf, skinParam);

  if (leafType === LeafType.STATE_TRANSITION_LABEL) return new EntityImageTransitionLabel(leaf, skinParam);

  if (leafType === LeafType.DEEP_HISTORY) return new EntityImageDeepHistory(leaf, skinParam);

  // GeneralImageBuilder.java:224-225
  if (leafType === LeafType.TIPS) return new EntityImageTips(leaf, skinParam, bibliotekon);

  // The Chen EER leaves, before the `DOMAIN` chain (GeneralImageBuilder.java:227-240).
  if (leafType === LeafType.CHEN_ENTITY) return new EntityImageChenEntity(leaf, skinParam);

  if (leafType === LeafType.CHEN_RELATIONSHIP) return new EntityImageChenRelationship(leaf, skinParam);

  if (leafType === LeafType.CHEN_ATTRIBUTE) return new EntityImageChenAttribute(leaf, skinParam);

  if (leafType === LeafType.CHEN_CIRCLE) return new EntityImageChenCircle(leaf, skinParam);

  // The `DOMAIN`/`REQUIREMENT` chain, whose own `else` is the `UnsupportedOperationException` (:242-262).
  if (leafType === LeafType.DOMAIN || leafType === LeafType.REQUIREMENT) return problemFramesImageOf(leaf, skinParam);

  // #lizard forgives -- upstream's one dispatch over the leaf types, branch for branch; do-not-refactor-while-porting.
  throw new UnportedError(`GeneralImageBuilder has no image for leaf type ${String(leafType)}`, '#303');
}
