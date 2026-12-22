/**
 * What a class diagram's description leaf read off the theme before csq T10: the answer under a caller theme for a
 * property the document left at the skin's (D4, `class-description-looks.ts`), and for a hand-built classifier with no
 * core entity.
 *
 * Upstream: `svek/image/EntityImageDescription.java:159-175`.
 */
import type { USymbol } from '../../core/descriptive-keywords.js';
import { textFont, entityTitleStyles } from '../../core/decoration/symbol/usymbol-resolve.js';
import { resolveColorToSvgHex } from '../../core/klimt/color/HColorSet.js';
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import { FontStyle, type FontConfiguration } from '../../core/klimt/shape/UText.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import { isTransparentColor, type Paint } from '../../core/paint.js';
import { resolveElementLineThickness, resolveElementPaint, type Theme } from '../../core/theme.js';
import { resolveElementMinimumWidth } from '../../core/theme-element-resolve.js';
import { resolveBareOrBackColor } from '../../core/color-override.js';
import { strokeForStyle } from '../../core/svek/svek-edge-stroke.js';
import { parseDeclarationColors } from './class-declaration-extractors.js';
import type { DescriptionLooks } from './class-description-looks.js';
import { resolvedPaint, SKIN_ROUND_CORNER } from './class-paint.js';
import { byStereo, elementLineStyle, elementStereoFontColor, elementTitleFontColor } from './class-package-style.js';

/** One leaf's inputs: its symbol, its style-matching stereotype labels and its raw inline `#color`. */
export interface LegacyLeaf {
  readonly symbol: USymbol;
  readonly tags: readonly string[];
  readonly color: string | undefined;
  readonly theme: Theme;
}

/** `element { LineThickness 0.5 }` (`plantuml.skin:91-93`). */
const ENTITY_STROKE_WIDTH = 0.5;
/** `plantuml.skin:79-82`: `stereotype { FontStyle italic }`. */
const STEREOTYPE_STYLES: ReadonlySet<FontStyle> = new Set([FontStyle.ITALIC]);

function backcolorOf({ symbol, tags, color, theme }: LegacyLeaf): Paint {
  const own = theme.colors.elements?.[symbol];
  const spec = resolveBareOrBackColor(color) ?? byStereo(own?.backgroundColorByStereo, tags);
  if (spec !== undefined) return resolvedPaint(spec);
  // `skinparam packageBackgroundColor` registers on `{package_}` too (`FromSkinparamToStyle.java:127,129`).
  const skin =
    own?.background !== undefined || symbol !== 'package'
      ? undefined
      : (own?.backgroundGradient ?? theme.colors.graph.packageBackground);
  return skin === undefined ? resolveElementPaint(theme, symbol, 'background') : resolvedPaint(skin);
}

function forecolorOf({ symbol, tags, color, theme }: LegacyLeaf): Paint {
  const inline = parseDeclarationColors(color).line;
  if (inline !== undefined) return resolvedPaint(inline);
  const own = theme.colors.elements?.[symbol];
  const skin = symbol === 'package' && own?.border === undefined ? theme.colors.graph.packageBorder : undefined;
  return byStereo(own?.borderByStereo, tags) ?? skin ?? resolveElementPaint(theme, symbol, 'border');
}

function strokeOf({ symbol, tags, color, theme }: LegacyLeaf): UStroke {
  const inline = parseDeclarationColors(color).lineStyle;
  if (inline !== undefined) return strokeForStyle(inline);
  const thickness =
    byStereo(theme.colors.elements?.[symbol]?.lineThicknessByStereo, tags) ??
    resolveElementLineThickness(theme, symbol) ??
    ENTITY_STROKE_WIDTH;
  const dash = elementLineStyle(theme, [symbol], tags);
  return dash === undefined
    ? UStroke.withThickness(thickness)
    : new UStroke(dash.dashVisible, dash.dashSpace, thickness);
}

function titleAlignmentOf({ symbol, theme }: LegacyLeaf): HorizontalAlignment {
  const own = theme.colors.elements?.[symbol]?.horizontalAlignment;
  if (own !== undefined) return own;
  if (symbol === 'usecase' || symbol === 'usecase-business') return HorizontalAlignment.CENTER;
  return theme.colors.elements?.root?.horizontalAlignment ?? HorizontalAlignment.LEFT;
}

/** `font` in `color` when a tier set one; a transparent colour draws no text (`DriverTextSvg.java:92-94`). */
function recolor(font: FontConfiguration, color: string | undefined): FontConfiguration {
  if (color === undefined) return font;
  return { ...font, color: isTransparentColor(color) ? null : color };
}

function fontsOf({ symbol, tags, color, theme }: LegacyLeaf): Pick<DescriptionLooks, 'fcTitle' | 'fc' | 'fcStereo'> {
  const inline = parseDeclarationColors(color).text;
  const text = inline === undefined ? undefined : resolveColorToSvgHex(inline);
  const byLabel = byStereo(theme.colors.elements?.[symbol]?.fontByStereo, tags);
  return {
    fcTitle: recolor(
      textFont(theme, symbol, 0, entityTitleStyles(symbol)),
      text ?? elementTitleFontColor(theme, symbol, tags),
    ),
    fc: recolor(textFont(theme, symbol), text ?? byLabel),
    fcStereo: recolor(
      textFont(theme, symbol, 0, STEREOTYPE_STYLES, 'stereotype'),
      elementStereoFontColor(theme, symbol, tags),
    ),
  };
}

function cornersOf({ symbol, tags, theme }: LegacyLeaf): Pick<DescriptionLooks, 'roundCorner' | 'diagonalCorner'> {
  const own = theme.colors.elements?.[symbol];
  return {
    roundCorner: byStereo(own?.roundCornerByStereo, tags) ?? SKIN_ROUND_CORNER,
    diagonalCorner: byStereo(own?.diagonalCornerByStereo, tags) ?? 0,
  };
}

/** The symbols the class engine sized with no floor off the theme, so a caller's `minimumWidth` never reached them (D4). */
const UNFLOORED_SYMBOLS: ReadonlySet<USymbol> = new Set([
  'usecase',
  'usecase-business',
  'actor',
  'actor-business',
  'circle',
]);

export function legacyDescriptionLooks(leaf: LegacyLeaf): DescriptionLooks {
  const { symbol, theme } = leaf;
  const stroke = strokeOf(leaf);
  return {
    forecolor: forecolorOf(leaf),
    backcolor: backcolorOf(leaf),
    ...cornersOf(leaf),
    deltaShadow: 0,
    stroke,
    defaultThickness: stroke.getThickness(),
    ...fontsOf(leaf),
    titleAlignment: titleAlignmentOf(leaf),
    stereotypeAlignment: HorizontalAlignment.CENTER,
    wrapWidth: theme.wrapWidth ?? 0,
    wrapWidthTitle: theme.wrapWidth ?? 0,
    minimumWidth: UNFLOORED_SYMBOLS.has(symbol) ? 0 : (resolveElementMinimumWidth(theme, symbol) ?? 0),
    minimumWidthTitle: 0,
  };
}
