/**
 * class-geo-builders-fields.ts — small pure `Partial<ClassifierGeo>`
 * field-builder helpers used by `classifierGeoAt`
 * (`class-geo-builders.ts`), split out purely
 * to keep that file under the project's per-file size cap (mirrors the
 * `layout.ts` -> `class-geo-builders.ts` split precedent — see that file's
 * own header doc comment). No behavior change; every symbol here was
 * previously defined verbatim in `class-geo-builders.ts`.
 */
import type { Theme } from '../../core/theme.js';
import type { Classifier } from './ast.js';
import { styledShadowing } from './class-image-style.js';
import { objectShadowing } from './class-object-map-sizing.js';
import { isShapeLeaf, shapeShadowing } from './class-shape-leaf.js';
import { LIKE_CLASS_KINDS } from './class-like-kinds.js';
import type { MeasuredClassifier } from './class-layout-helpers.js';
import { PROTECTED_BORDER } from '../../core/svek/GeneralImageBuilder.js';
import type { ClassifierGeo } from './layout.js';

/**
 * The body-state fields `class-ink-box.ts` reads to pick a classifier's ink
 * rule (B5/M6's `emptyFieldPlaceholder`, B35/M40's `bodyInkWidth`, cdd3-T7's
 * `bodyInkHeight`) -- bundled into one spread so the `ClassifierGeo`
 * literal stays under this file's per-function NLOC cap. All stay
 * ABSENT when unset, exactly as spreading them individually did.
 */
export function inkBodyFields(m: MeasuredClassifier): Partial<ClassifierGeo> {
  return {
    ...(m.emptyFieldPlaceholder === true ? { emptyFieldPlaceholder: true as const } : {}),
    ...(m.bodyInkWidth !== undefined ? { bodyInkWidth: m.bodyInkWidth } : {}),
    ...(m.titleHeight !== undefined ? { titleHeight: m.titleHeight } : {}),
    ...(m.stateLeaf !== undefined ? { stateLeaf: m.stateLeaf } : {}),
    ...(m.headerInkTop !== undefined ? { headerInkTop: m.headerInkTop } : {}),
    ...(m.bodyInkHeight !== undefined ? { bodyInkHeight: m.bodyInkHeight } : {}),
    ...(m.symbolInk !== undefined ? { symbolInk: m.symbolInk } : {}),
  };
}

/** CDD B7FU-R2 item (c-b): the badge-decoration fields `classifierGeoAt` copies. */
export function badgeFields(m: MeasuredClassifier): Partial<ClassifierGeo> {
  return {
    ...(m.badgeChar !== undefined ? { badgeChar: m.badgeChar } : {}),
    ...(m.badgeColor !== undefined ? { badgeColor: m.badgeColor } : {}),
    ...(m.badgeSpriteImage !== undefined ? { badgeSpriteImage: m.badgeSpriteImage } : {}),
  };
}

/** cdd-B10FU: `ClassifierGeo.protectedBorder`, where core wrapped the leaf's image in an `EntityImageProtected`: a
 *  like-class leaf with a neighbourhood (`GeneralImageBuilder.java:112-114`), which `protectedLeaf` answers. */
export function protectedBorderField(classifier: Classifier, protectedLeaf: boolean): Partial<ClassifierGeo> {
  return protectedLeaf && LIKE_CLASS_KINDS.has(classifier.kind) ? { protectedBorder: PROTECTED_BORDER } : {};
}

/**
 * True for every classifier kind that reaches `renderer-classifier-box.ts#renderClassifierBox`'s bordered rect, by
 * `renderer-leaf.ts`'s own dispatch order: `EntityImageClass`/`Object`/`Map`/`Json` share the `setDeltaShadow` on that
 * rect. A shape leaf casts its own ({@link shapeShadowing}); a folder tab carries its shadow on its looks.
 */
function drawsBorderedBox(classifier: Classifier, measured: MeasuredClassifier): boolean {
  return measured.folderTab === undefined && classifier.kind !== 'usecase' && classifier.usymbol === undefined;
}

/** `rect.setDeltaShadow(style.getShadowing())` (`EntityImageObject.java:188`); every unstyled box, the theme's. */
export function shadowingField(
  classifier: Classifier,
  measured: MeasuredClassifier,
  theme: Theme,
): { shadowing?: number } {
  if (isShapeLeaf(classifier)) return shapeShadowing(classifier);
  // `shadow = getStyle().getShadowing()` (`EntityImageClass.java:197`): the merged class style.
  const legacy = theme.shadowing;
  const own = classifier.stateShadowing ?? objectShadowing(classifier, theme, legacy);
  const shadowing = own ?? styledShadowing(classifier.classStyles?.style, legacy);
  return shadowing !== undefined && shadowing > 0 && drawsBorderedBox(classifier, measured) ? { shadowing } : {};
}
