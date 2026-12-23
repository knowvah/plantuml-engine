/**
 * A leaf's {@link ClassifierGeo} and a group's {@link NamespaceGeo}, each at the box core laid it out in
 * (`class-svek-read.ts`), with the draw facts class's renderer reads off its records until #302/#303.
 */
import type { ClassDiagramAST, Classifier, Namespace } from './ast.js';
import type { MeasuredClassifier } from './class-layout-helpers.js';
import type { Theme } from '../../core/theme.js';
import { headerSplitDrawsPath } from './class-object-header-split.js';
import { isObjectKind } from './object-kind-style.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { ClusterBox } from '../../core/svek/solved-svek-pass.js';
import { namespaceLooks, type GroupLooks } from './class-group-looks.js';
import { namespaceFolderTitle } from './class-namespace-title-table.js';
import { buildDrawnClusterHeaderStereo } from './class-cluster-header.js';
import { stereotypeLabelFields, splitStereotypeStyleTags } from './class-stereotype.js';
import { mergedStyleFields } from './class-stereotype-style.js';
import { namespaceDrawnInk } from './class-namespace-title-ink.js';
import { inkBodyFields, badgeFields, protectedBorderField, shadowingField } from './class-geo-builders-fields.js';
import type { ClassifierGeo } from './class-geo-types.js';
import type { NamespaceGeo } from './class-geo-namespace-types.js';
import { resolveNamespaceInkShape } from './class-namespace-ink-shape.js';
import { circleShown } from './class-visibility.js';

/** What a leaf's record does not say of it. */
export interface ClassifierPlacement {
  readonly uid: string;
  readonly hidden: boolean;
  /** Core wrapped the leaf's image in an `EntityImageProtected` (`GeneralImageBuilder.java:110-116`). */
  readonly protectedLeaf: boolean;
  readonly theme: Theme;
}

/** One classifier's geo on the box it was laid out at. */
export function classifierGeoAt(
  classifier: Classifier,
  measured: MeasuredClassifier,
  box: ClusterBox,
  placement: ClassifierPlacement,
): ClassifierGeo {
  const { uid, hidden, protectedLeaf, theme } = placement;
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
    ...shadowingField(classifier, measured, theme),
  };
  markHeaderSplitInk(geo, theme);
  return geo;
}

/** The measured box's optional fields, in `ClassifierGeo` order (split out for the CCN cap). */
function measuredBoxFields(measured: MeasuredClassifier) {
  return {
    ...(measured.headerRowCount !== undefined ? { headerRowCount: measured.headerRowCount } : {}),
    ...(measured.nameRowCount !== undefined ? { nameRowCount: measured.nameRowCount } : {}),
    ...badgeFields(measured),
    ...inkBodyFields(measured),
    ...(measured.genericTag !== undefined ? { genericTag: measured.genericTag } : {}),
    ...(measured.folderTab !== undefined ? { folderTab: measured.folderTab } : {}),
    ...(measured.enhancedBody !== undefined ? { enhancedBody: measured.enhancedBody } : {}),
    ...(measured.jsonBody !== undefined ? { jsonBody: measured.jsonBody } : {}),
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

/** What a group is drawn with. */
export interface NamespaceDrawContext {
  readonly ast: ClassDiagramAST;
  readonly theme: Theme;
  readonly measurer: StringMeasurer;
}

/**
 * One group's geo at its solved box. The title goes at a fixed place in its shape (`USymbolFolder.java:228`), never
 * where graphviz put the title table: only `Cluster#drawUState` and the swimlanes read `xyTitle`
 * (`Cluster.java:471-472, 530-532`).
 */
export function namespaceGeoAt(
  ns: Namespace,
  box: ClusterBox,
  ctx: NamespaceDrawContext,
  placement: { readonly uid: string; readonly hidden: boolean },
): NamespaceGeo {
  const { ast, theme, measurer } = ctx;
  const { uid, hidden } = placement;
  const looks = namespaceLooks(ns, theme);
  const geo: NamespaceGeo = {
    id: ns.id,
    uid,
    ...box,
    label: ns.display,
    ...groupDrawFields(ns, looks, theme, measurer),
  };
  const header = buildDrawnClusterHeaderStereo(ns, ast, theme, measurer);
  if (header !== undefined) geo.clusterHeaderStereo = header;
  Object.assign(geo, namespaceDrawnInk(geo, looks, theme, measurer));
  if (hidden) geo.hidden = true;
  return geo;
}

/** The record's draw fields, in `NamespaceGeo` order (split out for the CCN cap). */
function groupDrawFields(ns: Namespace, looks: GroupLooks, theme: Theme, measurer: StringMeasurer) {
  const inkShape = resolveNamespaceInkShape(theme, ns.usymbol, looks);
  return {
    ...(ns.quarkName !== undefined ? { quarkName: ns.quarkName } : {}),
    // cdd6-T3d: over `ClusterHeader#getTitle()` (icon + text, java:130-138).
    ...namespaceFolderTitle(ns, looks.title, theme, measurer),
    looks,
    ...(inkShape !== undefined ? { inkShape } : {}),
    // cdd-T12/cdd3-T21: carry-only copies -- see `class-geo-namespace-types.ts`.
    ...(ns.stereotype !== undefined ? { stereotypeTags: splitStereotypeStyleTags(ns.stereotype) } : {}),
    ...(ns.usymbol !== undefined ? { usymbol: ns.usymbol } : {}),
    ...(ns.color !== undefined ? { color: ns.color } : {}),
    ...(ns.colors !== undefined ? { colors: ns.colors } : {}),
    ...(ns.url !== undefined ? { url: ns.url } : {}),
  };
}
