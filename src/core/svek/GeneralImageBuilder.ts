/**
 * `GeneralImageBuilder#createEntityImageBlockInternal`, for the leaf types of the legacy activity engine only:
 * `NOTE`, `ACTIVITY`, `CIRCLE_START`, `CIRCLE_END`, `BRANCH`/`STATE_CHOICE` and `SYNCHRO_BAR`/`STATE_FORK_JOIN`, in
 * upstream's order, then the four Chen EER leaves (`CHEN_ENTITY`, `CHEN_RELATIONSHIP`, `CHEN_ATTRIBUTE`,
 * `CHEN_CIRCLE`, java:222-232, cheneer T2a). Every other branch of the Java chain (`isLikeClass`, `PORTIN`/`PORTOUT`, `STATE`,
 * lollipops, `CIRCLE`, `DESCRIPTION`, `USECASE`, `OBJECT`, `MAP`, `JSON`, `ARC_CIRCLE`,
 * `POINT_FOR_ASSOCIATION`, groups) belongs to an engine that does not use this builder yet; `NOTE` is
 * `EntityImageNote`, sized here (laep T2b) and drawn through `Opale` by the renderer task T2c. Each of those throws, naming the owner,
 * rather than answer a guess.
 *
 * Entry point name kept; the other seam-wide parameters (`isHideEmptyDescriptionForState`, `portionShower`,
 * `graphvizVersion`, `links`) are read only by the branches not ported, so they are not carried.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/GeneralImageBuilder.java:104-189
 */
import type { Entity } from '../abel/Entity.js';
import { isLikeClass, LeafType } from '../abel/LeafType.js';
import type { ContactLines } from '../dot/Neighborhood.js';
import { EntityImageProtected } from './EntityImageProtected.js';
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
import type { EntityImageState } from './image/EntityImageState.js';
import { EntityImageNote } from './image/EntityImageNote.js';
import type { InnerActivity } from './InnerActivity.js';
import type { SvekNodeImage } from './SvekNode.js';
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
  /** An empty inner activity's image, stored by `Entity#overrideImage` (`GroupMakerActivity.java:113-114`). */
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

/** @see GeneralImageBuilder.java:104-189 */
export function createEntityImageBlockInternal(
  leaf: Entity,
  skinParam: EmptyPackageSkinParam,
  bibliotekon: NodePolygons,
  portionShower: PortionShower,
): LegacyLeafImage {
  if (leaf.isRemoved()) throw new Error('IllegalStateException');

  const leafType = leaf.getLeafType();
  if (leafType === LeafType.NOTE) return new EntityImageNote(leaf, skinParam);

  if (leafType === LeafType.ACTIVITY) return new EntityImageActivity(leaf, skinParam, bibliotekon);

  // A junction draws like the initial pseudostate but stays its own LeafType (GeneralImageBuilder.java:145-151).
  if (leafType === LeafType.CIRCLE_START || leafType === LeafType.JUNCTION)
    return new EntityImageCircleStart(leaf, skinParam);

  if (leafType === LeafType.CIRCLE_END) return new EntityImageCircleEnd(leaf, skinParam);

  if (leafType === LeafType.BRANCH || leafType === LeafType.STATE_CHOICE) return new EntityImageBranch(leaf, skinParam);

  if (leafType === LeafType.SYNCHRO_BAR || leafType === LeafType.STATE_FORK_JOIN)
    return new EntityImageSynchroBar(leaf, skinParam);

  if (leafType === LeafType.EMPTY_PACKAGE) {
    // `leaf.getUSymbol() != null` builds an `EntityImageDescription` (GeneralImageBuilder.java:201-203): not ported.
    if (leaf.getUSymbol() !== undefined) throw new UnportedError('EntityImageDescription for an empty package', '#303');
    return new EntityImageEmptyPackage(leaf, skinParam, portionShower);
  }

  // GeneralImageBuilder.java:218-219
  if (leafType === LeafType.STATE_TRANSITION_LABEL) return new EntityImageTransitionLabel(leaf, skinParam);

  // The Chen EER leaves, after `TIPS` and before the `DOMAIN` chain (GeneralImageBuilder.java:222-232).
  if (leafType === LeafType.CHEN_ENTITY) return new EntityImageChenEntity(leaf, skinParam);

  if (leafType === LeafType.CHEN_RELATIONSHIP) return new EntityImageChenRelationship(leaf, skinParam);

  if (leafType === LeafType.CHEN_ATTRIBUTE) return new EntityImageChenAttribute(leaf, skinParam);

  if (leafType === LeafType.CHEN_CIRCLE) return new EntityImageChenCircle(leaf, skinParam);

  // #lizard forgives -- upstream's one dispatch over the leaf types, branch for branch; do-not-refactor-while-porting.
  throw new UnportedError(`GeneralImageBuilder has no image for leaf type ${String(leafType)}`, '#303');
}
