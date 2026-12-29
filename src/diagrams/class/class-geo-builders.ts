/**
 * A leaf's {@link ClassifierGeo} at the box core laid it out in (`class-svek-read.ts`), with the draw facts class's
 * renderer reads off its record until #303. A group has none: core draws it (#302).
 */
import type { Classifier } from './ast.js';
import type { Theme } from '../../core/theme.js';
import type { ClusterBox } from '../../core/svek/solved-svek-pass.js';
import { protectedBorderField } from './class-geo-builders-fields.js';
import type { ClassCoreLeaf, ClassifierGeo, NoteGeo } from './class-geo-types.js';

/** What a leaf's record does not say of it. */
export interface ClassifierPlacement {
  readonly uid: string;
  readonly hidden: boolean;
  /** Core wrapped the leaf's image in an `EntityImageProtected` (`GeneralImageBuilder.java:110-116`). */
  readonly protectedLeaf: boolean;
  readonly theme: Theme;
  /** What core draws of the leaf itself (`ClassLeafImages#coreLeafOf`). */
  readonly coreLeaf: ClassCoreLeaf;
}

/** A leaf core draws, on the box it was laid out at: its identity and its box, and nothing of a record's own drawing. */
export function classifierGeoAt(
  classifier: Classifier,
  box: ClusterBox,
  placement: ClassifierPlacement,
): ClassifierGeo {
  const { coreLeaf } = placement;
  return {
    id: classifier.id,
    uid: placement.uid,
    kind: classifier.kind,
    ...box,
    ...protectedBorderField(classifier, placement.protectedLeaf),
    ...(placement.hidden ? { hidden: true } : {}),
    ...(classifier.usymbol !== undefined ? { usymbol: classifier.usymbol } : {}),
    ...(classifier.quarkName !== undefined ? { quarkName: classifier.quarkName } : {}),
    coreLeaf,
  };
}

/** What the solved pass says of a note or tips leaf. */
export interface NotePlacement {
  /** The record id of the note, or of the leaf's first tip. */
  readonly id: string;
  readonly kind: NoteGeo['kind'];
  readonly uid: string;
  readonly hidden: boolean;
  readonly coreLeaf: ClassCoreLeaf;
}

/** A note or tips leaf on the box core laid it out at. */
export function noteGeoAt(box: ClusterBox, placement: NotePlacement): NoteGeo {
  const { id, kind, uid, hidden, coreLeaf } = placement;
  return { id, uid, kind, ...box, ...(hidden ? { hidden: true } : {}), coreLeaf };
}
