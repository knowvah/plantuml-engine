/**
 * state-label-style.ts — what `SvekEdge#drawU` reads before it builds a state link's label block
 * (stdd T2c): `getMessageTextAlignment` (`SvekEdge.java:376-381`), `skinParam.maxMessageSize()`
 * (`:291-294`) and `classAttributeIconSize()` for `LinkArg.build` (`CommandLinkStateCommon.java:202`);
 * then the block itself, `Display.getWithNewlines(...).create0(font, alignment, wrapWidth,
 * CreoleMode.SIMPLE_LINE)` (`:189`, `:299-300`), as the state creole block, and the reserved box its
 * dimension gives the DOT edge (`:504-507`).
 */
import type { Theme } from '../../core/theme.js';
import type { SpriteRegistry } from '../../core/sprite-registry.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import { CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT } from '../../core/skin/SkinParam.js';

/**
 * stdd T2c: what `SvekEdge.java:287-300` reads before `create0`: `getMessageTextAlignment`
 * (`:376-381` -> `SkinParam.java:722-723`: `stateMessageAlignment`, else `defaultTextAlignment`, else
 * CENTER), `skinParam.maxMessageSize()` as the wrap width, and `classAttributeIconSize()` for
 * `LinkArg.build` (`:202`).
 */
export interface LabelStyle {
  readonly alignment: HorizontalAlignment;
  readonly maxWidth?: number;
  readonly classAttributeIconSize: number;
  /** The diagram's sprites: a `<$name>` atom in the label is an image (`SvekEdge.java:298-299`). */
  readonly sprites?: SpriteRegistry;
}

export function labelStyleOf(theme: Theme): LabelStyle {
  const alignment =
    theme.colors.graph.stateMessageAlignment ??
    theme.colors.elements?.['root']?.horizontalAlignment ??
    HorizontalAlignment.CENTER;
  return {
    alignment,
    ...(theme.maxMessageSize !== undefined ? { maxWidth: theme.maxMessageSize } : {}),
    classAttributeIconSize: theme.classAttributeIconSize ?? CLASS_ATTRIBUTE_ICON_SIZE_DEFAULT,
    ...(theme.sprites !== undefined ? { sprites: theme.sprites } : {}),
  };
}
