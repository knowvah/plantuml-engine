/**
 * `GeneralImageBuilder#createEntityImageBlockInternal`: upstream's one dispatch from a leaf to its image, in upstream's
 * order. Ported arms: `NOTE`, `ACTIVITY`, `STATE` (border point, empty description, `<<sdlreceive>>`, plain),
 * `CIRCLE_START`/`JUNCTION`, `CIRCLE_END`, `BRANCH`/`STATE_CHOICE`, `SYNCHRO_BAR`/`STATE_FORK_JOIN`, `EMPTY_PACKAGE`
 * without a symbol, `MAP`, `JSON`, `PSEUDO_STATE`, `STATE_TRANSITION_LABEL`, `DEEP_HISTORY` and the four Chen EER leaves. Every other
 * arm (`isLikeClass`, `PORTIN`/`PORTOUT`, lollipops, `CIRCLE`, `DESCRIPTION`, `USECASE`, `OBJECT`,
 * `ARC_CIRCLE`, `POINT_FOR_ASSOCIATION`, `TIPS`, `DOMAIN`…) belongs to an engine that still builds its own images
 * (`LeafImageOf`); each throws, naming the owner, rather than answer a guess.
 *
 * Entry point name kept; `graphvizVersion` and `links` are read only by the arms not ported, so they are not carried.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/GeneralImageBuilder.java:104-242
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
import { type EntityImageMap, entityImageMapOf } from './image/EntityImageMap.js';
import { EntityImageNote } from './image/EntityImageNote.js';
import type { InnerActivity } from './InnerActivity.js';
import type { SvekNode, SvekNodeImage } from './SvekNode.js';
import { EntityImageSynchroBar } from './image/EntityImageSynchroBar.js';
import { EntityImageTransitionLabel } from './image/EntityImageTransitionLabel.js';
import { UnportedError } from './UnportedError.js';

/** The images this builder answers. */
export type LegacyLeafImage =
  | EntityImageActivity
  | EntityImageCircleStart
  | EntityImageCircleEnd
  | EntityImageBranch
  | EntityImageSynchroBar
  | EntityImageNote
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
  | EntityImageJson
  /** Also an empty inner activity's image, stored by `Entity#overrideImage` (`GroupMakerActivity.java:113-114`). */
  | EntityImageState
  /** An autarkic group's image, stored by `Entity#overrideImage` (`GroupMakerActivity`), never built here. */
  | InnerActivity;

/** The clear border around a class with a neighbourhood. @see GeneralImageBuilder.java:114 */
export const PROTECTED_BORDER = 20;

/**
 * The `isLikeClass` arm's wrap, for an image the engine built (`LeafImageOf`): one with a neighbourhood gets a border.
 * `getLeafType()!`: only a leaf is printed, and a leaf always has a leaf type.
 * @see GeneralImageBuilder.java:110-118
 */
export function protectedImageOf(leaf: Entity, image: SvekNodeImage, bibliotekon: ContactLines): SvekNodeImage {
  if (!isLikeClass(leaf.getLeafType()!)) return image;
  const neighborhood = leaf.getNeighborhood();
  if (neighborhood === undefined) return image;
  return new EntityImageProtected(image, PROTECTED_BORDER, neighborhood, bibliotekon);
}

/** The slice of `Bibliotekon` the images read: a node's polygon and corner, and the cluster of a group. */
export interface ImageBibliotekon extends NodePolygons, NodeCorners {
  getNode(entity: Entity): { getPolygon(): ReturnType<SvekNode['getPolygon']>; getMinY(): number } | undefined;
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

/** @see GeneralImageBuilder.java:104-242 */
export function createEntityImageBlockInternal(
  leaf: Entity,
  skinParam: EmptyPackageSkinParam,
  bibliotekon: ImageBibliotekon,
  context: ImageBuilderContext,
): LegacyLeafImage {
  const { portionShower } = context;
  if (leaf.isRemoved()) throw new Error('IllegalStateException');

  const leafType = leaf.getLeafType();
  if (leafType === LeafType.NOTE) return new EntityImageNote(leaf, skinParam);

  if (leafType === LeafType.ACTIVITY) return new EntityImageActivity(leaf, skinParam, bibliotekon);

  if (leafType === LeafType.STATE)
    return createStateImage(leaf, skinParam, bibliotekon, context.isHideEmptyDescriptionForState);

  // A junction draws like the initial pseudostate but stays its own LeafType (GeneralImageBuilder.java:145-151).
  if (leafType === LeafType.CIRCLE_START || leafType === LeafType.JUNCTION)
    return new EntityImageCircleStart(leaf, skinParam);

  if (leafType === LeafType.CIRCLE_END) return new EntityImageCircleEnd(leaf, skinParam);

  if (leafType === LeafType.BRANCH || leafType === LeafType.STATE_CHOICE) return new EntityImageBranch(leaf, skinParam);

  // GeneralImageBuilder.java:188-192
  if (leafType === LeafType.MAP) return entityImageMapOf(leaf, skinParam, portionShower);

  if (leafType === LeafType.JSON) return entityImageJsonOf(leaf, skinParam, portionShower);

  if (leafType === LeafType.SYNCHRO_BAR || leafType === LeafType.STATE_FORK_JOIN)
    return new EntityImageSynchroBar(leaf, skinParam);

  if (leafType === LeafType.EMPTY_PACKAGE) {
    // `leaf.getUSymbol() != null` builds an `EntityImageDescription` (GeneralImageBuilder.java:201-203): not ported.
    if (leaf.getUSymbol() !== undefined) throw new UnportedError('EntityImageDescription for an empty package', '#303');
    return new EntityImageEmptyPackage(leaf, skinParam, portionShower);
  }

  // GeneralImageBuilder.java:213-220
  if (leafType === LeafType.PSEUDO_STATE) return new EntityImagePseudoState(leaf, skinParam);

  if (leafType === LeafType.STATE_TRANSITION_LABEL) return new EntityImageTransitionLabel(leaf, skinParam);

  if (leafType === LeafType.DEEP_HISTORY) return new EntityImageDeepHistory(leaf, skinParam);

  // The Chen EER leaves, after `TIPS` and before the `DOMAIN` chain (GeneralImageBuilder.java:222-232).
  if (leafType === LeafType.CHEN_ENTITY) return new EntityImageChenEntity(leaf, skinParam);

  if (leafType === LeafType.CHEN_RELATIONSHIP) return new EntityImageChenRelationship(leaf, skinParam);

  if (leafType === LeafType.CHEN_ATTRIBUTE) return new EntityImageChenAttribute(leaf, skinParam);

  if (leafType === LeafType.CHEN_CIRCLE) return new EntityImageChenCircle(leaf, skinParam);

  // #lizard forgives -- upstream's one dispatch over the leaf types, branch for branch; do-not-refactor-while-porting.
  throw new UnportedError(`GeneralImageBuilder has no image for leaf type ${String(leafType)}`, '#303');
}
