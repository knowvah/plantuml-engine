/**
 * The style of `EntityImageState2` (csq D3), a `<<sdlreceive>>` state, on the diagram's builder. No stereotype: upstream
 * asks without one.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageState2.java:80-88
 */
import type { SName } from '../../style/SName.js';
import type { StyleBuilder } from '../../style/StyleBuilder.js';
import type { Style } from '../../style/Style.js';
import { StyleQueries } from '../../style/StyleQueries.js';

/** `getStyle()`; `styleName` is `getStyleName()`. */
export function getStyle(builder: StyleBuilder, styleName: SName): Style | undefined {
  return builder.getMergedStyle(StyleQueries.STATE.add(styleName));
}
