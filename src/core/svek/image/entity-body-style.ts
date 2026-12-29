/**
 * Port-only: the `Style` a bodier's `getBody` takes, carrying the values `BodyEnhanced1` and `MethodsOrFieldsArea` read
 * off it (`BodyEnhanced1Config.ts`). Upstream hands them the `Style` itself and they call `style.value(...)`; here each
 * read is made once, by the image that owns the style.
 *
 * @see src/core/cucadiagram/BodyEnhanced1Config.ts (`BodyEnhanced1Style`)
 */
import type { Entity } from '../../abel/Entity.js';
import type { BodyEnhanced1Style } from '../../cucadiagram/BodyEnhanced1Config.js';
import { bridgeFontConfiguration } from '../../klimt/font/FontConfigurationBridge.js';
import { HorizontalAlignment } from '../../klimt/geom/HorizontalAlignment.js';
import { getNestedDiagramRenderer } from '../../nested-diagram-registry.js';
import type { VisibilityModifier } from '../../skin/VisibilityModifier.js';
import type { Style } from '../../style/Style.js';
import type { LeafImageSkinParam } from './AbstractEntityImage.js';
import { mergedStyleOf, styleColor } from './leaf-image-support.js';

/** `style`, with what the body of `entity` reads off it. */
export function entityBodyStyle(style: Style, entity: Entity, skinParam: LeafImageSkinParam): BodyEnhanced1Style {
  const set = skinParam.getIHtmlColorSet();
  const builder = skinParam.getCurrentStyleBuilder();
  // `FontConfiguration.create(skinParam, style, leaf.getColors())` and `style.getFontConfiguration(set, colors)` read
  // the same five values (FontConfiguration.java:213-224, Style.java:255-268); the tab size is the skin param's.
  const withColors = bridgeFontConfiguration(style.getFontConfiguration(set, entity.getColors()));
  const renderer = getNestedDiagramRenderer();
  return {
    getHorizontalAlignment: () => style.getHorizontalAlignment() ?? HorizontalAlignment.LEFT,
    lineThickness: style.value('LineThickness').asDouble(),
    minimumWidth: style.value('MinimumWidth').asDouble(),
    titleConfig: withColors,
    treeTableFontConfig: bridgeFontConfiguration(style.getFontConfiguration(set)),
    memberFontConfig: withColors,
    wrapWidth: style.wrapWidth(),
    atomOps: skinParam.atomOps,
    // MethodsOrFieldsArea.java:359-363
    resolveVisibilityStyle: (modifier: VisibilityModifier) => {
      const merged = mergedStyleOf(modifier.getStyleSignature(), builder);
      return {
        lineColor: styleColor(merged, 'LineColor', set),
        backGroundColor: styleColor(merged, 'BackGroundColor', set),
      };
    },
    ...(renderer === undefined ? {} : { nestedDiagramRenderer: renderer }),
  };
}
