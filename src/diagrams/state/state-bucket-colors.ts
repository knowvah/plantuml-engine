/**
 * State readers of the scoped element colours (dss T3c, D2, D2a).
 *
 * `buildTheme` writes what each element's own signature asks the `StyleBuilder`
 * into `theme.colors.elements[bucket].{background,border,font}`
 * (`core/style-element-scope.ts`); a bucket is present only where the value
 * parts from the default skin's (D3) or the flat path already held it (D3a).
 * A reader therefore takes the bucket when it is there and keeps its own
 * default otherwise. {@link stateBucketPaint} keeps a gradient for a shape whose
 * driver draws one; {@link stateBucketColor} is the solid read.
 *
 * Only a hand-built record with no entity and a note read them; every other image reads its own merged style.
 * Buckets, with the Java signature each one mirrors:
 *   note          `EntityImageNote.java:188-189`
 *   state         `ConcurrentStates.java:115-116` (the concurrent rule), `EntityImageState2.java:80-83`
 *   arrow         `SvekEdge.java:817-819`
 *   state.name | state.description
 *                 `EntityImageStateCommon.java:61-62` + `addSName`,
 *                 `InnerStateAutonom.java:107-117`, `Cluster.java:464-470`
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleIndex.java:184-187
 */
import { resolveColorToSvgHex } from '../../core/klimt/color/HColorSet.js';
import type { Paint } from '../../core/paint.js';
import type { Theme } from '../../core/theme.js';

/** The one colour role a bucket read takes. */
export type StateBucketRole = 'background' | 'border' | 'font';

/** `EntityImageNote.java:188-189`. */
export const STATE_NOTE_BUCKET = 'note';
/** `ConcurrentStates.java:115-116`, `EntityImageState2.java:80-83`, `EntityImageStateCommon.java:61-62`. */
export const STATE_BUCKET = 'state';
/** `SvekEdge.java:817-819`. */
export const STATE_ARROW_BUCKET = 'arrow';
/** `EntityImageStateCommon.getStyleStateName` (`EntityImageStateCommon.java:75-78`). */
export const STATE_NAME_BUCKET = 'state.name';
/** `EntityImageStateCommon.getStyleStateDescription` (`EntityImageStateCommon.java:80-82`). */
export const STATE_DESCRIPTION_BUCKET = 'state.description';

/**
 * What a bucket holds for `role`, a solid resolved to its SVG colour and a gradient whole
 * (`DriverRectangleSvg.java:97-111`, `DriverPathSvg.java:64-77`), or `undefined` when the bucket is absent.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleIndex.java:220-229
 */
export function stateBucketPaint(
  theme: Pick<Theme, 'colors'>,
  bucket: string,
  role: StateBucketRole,
): Paint | undefined {
  const value = theme.colors.elements?.[bucket]?.[role];
  return typeof value === 'string' ? resolveColorToSvgHex(value) : value;
}

/**
 * The resolved SVG colour a bucket holds for `role`, or `undefined` when the
 * bucket is absent (the reader keeps its default) or holds a gradient.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleIndex.java:220-229
 */
export function stateBucketColor(
  theme: Pick<Theme, 'colors'>,
  bucket: string,
  role: StateBucketRole,
): string | undefined {
  const value = theme.colors.elements?.[bucket]?.[role];
  return typeof value === 'string' ? resolveColorToSvgHex(value) : undefined;
}
