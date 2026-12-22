/**
 * `Cluster#drawU` for a group with a `USymbol` (`Cluster.java:353-374`): `drawUState` is skipped and
 * `new ClusterDecoration(packageStyle, usymbol, title, stereo, rectangleArea, stroke).drawU(ug, backColor,
 * borderColor, shadowing, rounded, titleAlignment, stereoAlignment, diagonalCorner)` draws the symbol -- here
 * `USymbols.FRAME` for `frame X { }` (`CommandCreatePackage2`, `State.container`). The cluster style of a state
 * diagram is always `root.element.stateDiagram.state.group` whatever the symbol (`Cluster.java:286-289`):
 * RoundCorner 25 (`plantuml.skin:278`), LineThickness 0.5 (`:287-288`), the `group { BackGroundColor transparent }`
 * back colour (`:102-103`). The title's style is `root.element.stateDiagram.frame.composite.title`
 * (`ClusterHeader.java:155-160`): `element { composite,package { title { FontStyle bold; HorizontalAlignment
 * center } } }` (`plantuml.skin:91-97`). stdd T6c, tucotu-42.
 */

import type { Theme } from '../../core/theme.js';
import type { StringMeasurer } from '../../core/measurer.js';
import type { StateNodeGeo } from './state-geo-types.js';
import { onDocumentShadow } from './state-shadow.js';
import { UTranslate } from '../../core/klimt/UTranslate.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import { TextBlockUtils } from '../../core/klimt/shape/TextBlockUtils.js';
import { buildTextBlock } from '../../core/svek/image/EntityImageDescriptionSupport.js';
import { ClusterDecoration } from '../../core/svek/ClusterDecoration.js';
import { FRAME } from '../../core/decoration/symbol/USymbols.js';
import { renderDrawableToFragment } from '../../core/klimt/document-shell.js';
import { fallbackFrameStyle } from './state-cluster-style.js';

export function renderFrameCluster(node: StateNodeGeo, theme: Theme, measurer: StringMeasurer): string {
  const style = node.frameStyle ?? fallbackFrameStyle(node, theme);
  const title = buildTextBlock(node.display, style.title, HorizontalAlignment.CENTER);
  const decoration = new ClusterDecoration(
    null,
    FRAME,
    title,
    TextBlockUtils.empty(0, 0),
    { position: new UTranslate(node.x, node.y), width: node.width, height: node.height },
    style.stroke,
  );
  const fragment = renderDrawableToFragment(
    {
      drawU(ug) {
        decoration.drawU(
          ug,
          style.fill,
          style.border,
          node.shadowing ?? 0,
          style.roundCorner,
          HorizontalAlignment.CENTER,
          HorizontalAlignment.CENTER,
          0,
        );
      },
    },
    { width: node.x + node.width, height: node.y + node.height, measurer, uid: node.id },
  );
  // The document defines the one filter (`renderer.ts`, off `node.shadowing`).
  return onDocumentShadow(fragment, { used: false }).body;
}
