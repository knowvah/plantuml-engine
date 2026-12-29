/**
 * State readers of the scoped element colours (dss T3c, D2, D2a).
 *
 * `buildTheme` writes what each element's own signature asks the `StyleBuilder`
 * into `theme.colors.elements[bucket].{background,border,font}`
 * (`core/style-element-scope.ts`); a bucket is present only where the value
 * parts from the default skin's (D3) or the flat path already held it (D3a).
 * A reader therefore takes the bucket when it is there and keeps its own
 * default otherwise. {@link stateBucketPaint} keeps a gradient for a shape whose
 * driver draws one.
 *
 * Only a hand-built record with no entity reads them; every other image, a note's included (#304), reads its own
 * merged style. Buckets, with the Java signature each one mirrors:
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
/** `ConcurrentStates.java:115-116`, `EntityImageState2.java:80-83`, `EntityImageStateCommon.java:61-62`. */
export const STATE_BUCKET = 'state';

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
