/**
 * A leaf's {@link ClassifierGeo} at the box core laid it out in (`class-svek-read.ts`), with the draw facts class's
 * renderer reads off its record until #303. A group has none: core draws it (#302).
 */
import type { Classifier } from './ast.js';
import type { MeasuredClassifier } from './class-layout-helpers.js';
import type { Theme } from '../../core/theme.js';
import { headerSplitDrawsPath } from './class-object-header-split.js';
import { isObjectKind } from './object-kind-style.js';
import type { ClusterBox } from '../../core/svek/solved-svek-pass.js';
import { stereotypeLabelFields } from './class-stereotype.js';
import { mergedStyleFields } from './class-stereotype-style.js';
import { inkBodyFields, badgeFields, protectedBorderField, shadowingField } from './class-geo-builders-fields.js';
import type { ClassCoreLeaf, ClassifierGeo } from './class-geo-types.js';
import { circleShown } from './class-visibility.js';

/** What a leaf's record does not say of it. */
export interface ClassifierPlacement {
  readonly uid: string;
  readonly hidden: boolean;
  /** Core wrapped the leaf's image in an `EntityImageProtected` (`GeneralImageBuilder.java:110-116`). */
  readonly protectedLeaf: boolean;
  readonly theme: Theme;
  /** What core draws of the leaf itself (`ClassLeafImages#coreLeafOf`). */
  readonly coreLeaf?: ClassCoreLeaf | undefined;
}

/** One classifier's geo on the box it was laid out at. */
export function classifierGeoAt(
  classifier: Classifier,
  measured: MeasuredClassifier,
  box: ClusterBox,
  placement: ClassifierPlacement,
): ClassifierGeo {
  const { uid, hidden, protectedLeaf, theme, coreLeaf } = placement;
  if (coreLeaf !== undefined) return coreLeafGeoAt(classifier, box, placement, coreLeaf);
  const geo: ClassifierGeo = {
    id: classifier.id,
    uid,
    kind: classifier.kind,
    ...box,
    dividerYs: measured.dividerYs,
    rows: measured.rows,
    ...protectedBorderField(classifier, protectedLeaf),
    ...measuredBoxFields(measured),
    ...classifierDrawFields(classifier),
    ...(hidden ? { hidden: true } : {}),
    ...stereotypeLabelFields(classifier),
    ...shadowingField(classifier, theme),
  };
  markHeaderSplitInk(geo, theme);
  return geo;
}

/** A leaf core draws: its identity and its box, and nothing of a record's own drawing. */
function coreLeafGeoAt(
  classifier: Classifier,
  box: ClusterBox,
  placement: ClassifierPlacement,
  coreLeaf: ClassCoreLeaf,
): ClassifierGeo {
  return {
    id: classifier.id,
    uid: placement.uid,
    kind: classifier.kind,
    ...box,
    dividerYs: [],
    rows: [],
    ...(placement.hidden ? { hidden: true } : {}),
    ...(classifier.usymbol !== undefined ? { usymbol: classifier.usymbol } : {}),
    ...(classifier.quarkName !== undefined ? { quarkName: classifier.quarkName } : {}),
    coreLeaf,
  };
}

/** The measured box's optional fields, in `ClassifierGeo` order (split out for the CCN cap). */
function measuredBoxFields(measured: MeasuredClassifier) {
  return {
    ...(measured.headerRowCount !== undefined ? { headerRowCount: measured.headerRowCount } : {}),
    ...(measured.nameRowCount !== undefined ? { nameRowCount: measured.nameRowCount } : {}),
    ...badgeFields(measured),
    ...inkBodyFields(measured),
    ...(measured.genericTag !== undefined ? { genericTag: measured.genericTag } : {}),
    ...(measured.enhancedBody !== undefined ? { enhancedBody: measured.enhancedBody } : {}),
  };
}

/** The record's optional draw fields, in `ClassifierGeo` order (split out for the CCN cap). */
function classifierDrawFields(classifier: Classifier) {
  return {
    ...(circleShown(classifier) ? {} : { hideCircle: true }),
    ...(classifier.usymbol !== undefined ? { usymbol: classifier.usymbol } : {}),
    ...(classifier.lollipopKind !== undefined ? { lollipopKind: classifier.lollipopKind } : {}),
    ...(classifier.url !== undefined ? { url: classifier.url } : {}),
    ...(classifier.color !== undefined ? { color: classifier.color } : {}),
    ...mergedStyleFields(classifier),
    ...(classifier.quarkName !== undefined ? { quarkName: classifier.quarkName } : {}),
  };
}

function markHeaderSplitInk(geo: ClassifierGeo, theme: Theme): void {
  if (isObjectKind(geo.kind) && headerSplitDrawsPath(geo, theme)) geo.headerPathInk = true;
}
