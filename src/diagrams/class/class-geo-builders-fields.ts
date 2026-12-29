/**
 * class-geo-builders-fields.ts — small pure `Partial<ClassifierGeo>`
 * field-builder helpers used by `classifierGeoAt`
 * (`class-geo-builders.ts`), split out purely
 * to keep that file under the project's per-file size cap (mirrors the
 * `layout.ts` -> `class-geo-builders.ts` split precedent — see that file's
 * own header doc comment). No behavior change; every symbol here was
 * previously defined verbatim in `class-geo-builders.ts`.
 */
import type { Classifier } from './ast.js';
import { LIKE_CLASS_KINDS } from './class-like-kinds.js';
import { PROTECTED_BORDER } from '../../core/svek/GeneralImageBuilder.js';
import type { ClassifierGeo } from './layout.js';

/** cdd-B10FU: `ClassifierGeo.protectedBorder`, where core wrapped the leaf's image in an `EntityImageProtected`: a
 *  like-class leaf with a neighbourhood (`GeneralImageBuilder.java:112-114`), which `protectedLeaf` answers. */
export function protectedBorderField(classifier: Classifier, protectedLeaf: boolean): Partial<ClassifierGeo> {
  return protectedLeaf && LIKE_CLASS_KINDS.has(classifier.kind) ? { protectedBorder: PROTECTED_BORDER } : {};
}
