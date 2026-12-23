/**
 * `ClusterHeader`'s title table for a class/object package cluster, as the renderer draws it (#302).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterHeader.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterDotString.java
 */

import type { Theme } from '../../core/theme.js';
import type { StringMeasurer } from '../../core/measurer.js';
import { namespaceTitleHeight } from './class-namespace-title-runs.js';
import type { Namespace, Visibility } from './ast.js';
import { HEADER_VISIBILITY_TOP_MARGIN } from './class-header-visibility-geo.js';
import { VISIBILITY_ICON_SIZE } from './class-visibility-icon.js';
import { getHTitle, getTitleBaselineOffset, getWTitle, type GroupTitle } from './class-group-title.js';

/** cdd6-T3d (topave-65-ceso890): `ClusterHeader#getTitleBlock`'s icon block,
 *  `TextBlockUtils.withMargin(modifier.getUBlock(classAttributeIconSize, fore,
 *  back, false), 0, 0, 4, 0)` -- `getUBlock` is RAW `size + 1` square
 *  (`VisibilityModifier.java:100-102`), and the `4` is a TOP margin
 *  (`withMargin(tb, x1, x2, y1, y2)`, the same pair `EntityImageClassHeader`
 *  uses, `class-header-visibility-geo.ts`).
 *  @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/ClusterHeader.java:130-138 */
export interface NamespaceVisibilityBlock {
  modifier: Visibility;
  width: number;
  height: number;
}

export function namespaceVisibilityBlock(
  ns: Pick<Namespace, 'visibilityModifier'>,
  theme: Theme,
): NamespaceVisibilityBlock | undefined {
  if (ns.visibilityModifier === undefined) return undefined;
  const size = theme.classAttributeIconSize ?? VISIBILITY_ICON_SIZE;
  return { modifier: ns.visibilityModifier, width: size + 1, height: size + 1 + HEADER_VISIBILITY_TOP_MARGIN };
}

/**
 * cdd6-T3d (topave-65-ceso890): the folder tab's `getWTitle`/`getHTitle` and
 * title baseline for a namespace, over `ClusterHeader#getTitle()` -- the
 * SAME merged icon+title block the DOT table sizes (`Cluster.java:368`
 * passes `clusterHeader.getTitle()` to `USymbolFolder#asBig`). With a
 * visibility icon the tab widens by the block width, heightens to
 * `max(text, icon)`, and the text is centred on the merged height
 * (`TextBlockHorizontal`'s CENTER). `visibilityIconDy` is the icon glyph's top, local
 * to the title block's top (`(merged - icon) / 2` + the 4px top margin).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/decoration/symbol/USymbolFolder.java
 */
export function namespaceFolderTitle(
  ns: Pick<Namespace, 'display' | 'visibilityModifier'>,
  title: GroupTitle,
  theme: Theme,
  measurer: StringMeasurer,
): {
  wtitle: number;
  htitle: number;
  baselineOffset: number;
  visibilityBlock?: NamespaceVisibilityBlock;
  visibilityIconDy?: number;
} {
  const wtitle = getWTitle(measurer, title, ns.display, 0);
  const htitle = getHTitle(measurer, title, ns.display);
  const baselineOffset = getTitleBaselineOffset(measurer, title, ns.display);
  const visibility = namespaceVisibilityBlock(ns, theme);
  if (visibility === undefined) return { wtitle, htitle, baselineOffset };
  const textH = namespaceTitleHeight(measurer, title, ns.display);
  const merged = Math.max(textH, visibility.height);
  return {
    wtitle: wtitle + visibility.width,
    htitle: htitle + merged - textH,
    baselineOffset: baselineOffset + (merged - textH) / 2,
    visibilityBlock: visibility,
    visibilityIconDy: (merged - visibility.height) / 2 + HEADER_VISIBILITY_TOP_MARGIN,
  };
}
