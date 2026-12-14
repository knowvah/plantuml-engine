/**
 * dsq T5: what an `EntityImageDescription` leaf draws its box and text with. With its three styles stored
 * (`description-entity-style.ts`, `EntityImageDescription.java:149-157`) a leaf reads them and nothing else; the
 * entity's colours are already in the title and body (`eventuallyOverride(colors)`), and the inline `override` keeps
 * its place ahead of them as before. A node with no style (a hand-built AST with no builder, D2) keeps the pre-dsq
 * theme expressions in {@link legacyLeafLooks}: that is the entity-less fallback T8's fitness test allows.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/svek/image/EntityImageDescription.java:142-177
 */
import { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import { FontStyle, type FontConfiguration } from '../../core/klimt/shape/UText.js';
import type { UStroke } from '../../core/klimt/UStroke.js';
import type { EntityImageDescriptionParams } from '../../core/svek/image/EntityImageDescription.js';
import type { Style } from '../../core/style/Style.js';
import { titleAlignmentFor } from '../../core/svek/image/leaf-sizing-entity.js';
import type { Theme } from '../../core/theme.js';
import { resolveElementLineThickness, resolveElementPaint, resolveElementShadowing } from '../../core/theme.js';
import {
  resolveElementMinimumWidth,
  resolveElementRoundCorner,
  stereotypeFontColor,
} from '../../core/theme-element-resolve.js';
import {
  entityTitleStyles,
  paintTextColor,
  stereotypeTextFont,
  textFont,
} from '../../core/decoration/symbol/usymbol-resolve.js';
import { leafStylesOf, styleFont, stylePaint, type LeafStyles } from './description-entity-style.js';
import type { DescriptionNodeGeo } from './layout-helpers-types.js';
import type { ColorOverride } from './renderer-color-override.js';
import { PAINT_NONE } from '../../core/svg.js';

/** Jar-verified default entity corner radius and stroke width, the legacy path's last tier. */
const ENTITY_ROUND_CORNER = 5.0;
export const ENTITY_STROKE_WIDTH = 0.5;
/** Stereotype text style flags: italic only, the entity's size. */
const STEREOTYPE_STYLES: ReadonlySet<FontStyle> = new Set([FontStyle.ITALIC]);

/** The leaf's box and text inputs `buildEntityParams` assembles into `EntityImageDescriptionParams.paint`. */
export interface LeafLooks {
  readonly forecolor: EntityImageDescriptionParams['paint']['forecolor'];
  readonly backcolor: EntityImageDescriptionParams['paint']['backcolor'];
  readonly roundCorner: number;
  readonly diagonalCorner: number;
  readonly deltaShadow: number;
  /** `styleTitle.getStroke(colors)`; absent on the legacy path. */
  readonly styleStroke: UStroke | undefined;
  /** The border's thickness, also the sprite decomposition's ambient stroke. */
  readonly lineThickness: number;
  readonly fcTitle: FontConfiguration;
  readonly fc: FontConfiguration;
  readonly fcStereo: FontConfiguration;
  readonly titleAlignment: HorizontalAlignment;
  readonly defaultThickness: number;
  readonly minimumWidth: number;
  readonly wrapWidth: number | undefined;
  readonly wrapWidthTitle: number | undefined;
}

/**
 * `forecolor`, `backcolor` (inline BACK first), `roundCorner`, `diagonalCorner`, `deltaShadow`, `stroke`, `fcTitle`,
 * `fc`, `fcStereo`, `defaultAlign` (`EntityImageDescription.java:159-175`).
 */
function styledLeafLooks(node: DescriptionNodeGeo, s: LeafStyles, override: ColorOverride): LeafLooks {
  const styleStroke = s.title.getStroke();
  return {
    forecolor: override.line ?? stylePaint(s.title, 'LineColor') ?? PAINT_NONE,
    backcolor: override.back ?? stylePaint(s.title, 'BackGroundColor') ?? PAINT_NONE,
    roundCorner: s.title.value('RoundCorner').asDouble(),
    diagonalCorner: s.title.value('DiagonalCorner').asDouble(),
    deltaShadow: s.title.getShadowing(),
    styleStroke,
    lineThickness: styleStroke.getThickness(),
    fcTitle: styleFont(s.title),
    fc: styleFont(s.body),
    fcStereo: styleFont(s.stereo),
    // `BodyEnhancedAbstract#getDefaultThickness`: the body style's `LineThickness` (`EntityImageDescription.java:188-191`).
    defaultThickness: s.body.getStroke().getThickness(),
    ...styledSizing(node, s.title),
  };
}

/** The title alignment and the sizes the sizer stored off the same styles (`entitySizing`). */
function styledSizing(
  node: DescriptionNodeGeo,
  title: Style,
): Pick<LeafLooks, 'titleAlignment' | 'minimumWidth' | 'wrapWidth' | 'wrapWidthTitle'> {
  return {
    titleAlignment: title.getHorizontalAlignment() ?? titleAlignmentFor(node.symbol),
    minimumWidth: node.entitySizing?.minimumWidth ?? 0,
    wrapWidth: node.entitySizing?.wrapWidth,
    wrapWidthTitle: node.entitySizing?.wrapWidthTitle,
  };
}

function legacyFonts(
  node: DescriptionNodeGeo,
  theme: Theme,
  styleLabels: readonly string[],
): Pick<LeafLooks, 'fcTitle' | 'fc' | 'fcStereo'> {
  // `<sname>FontColor<<label>>` is a stereotype-signed style (+1000 priority), over the plain element font colour.
  const titleColor = stereotypeFontColor(theme, node.symbol, 'title', styleLabels);
  const stereoColor = stereotypeFontColor(theme, node.symbol, 'stereotype', styleLabels);
  const recolor = (font: FontConfiguration, color: string | undefined): FontConfiguration =>
    color === undefined ? font : { ...font, color };
  const titleFont = textFont(theme, node.symbol, 0, entityTitleStyles(node.symbol));
  const ownTitle = theme.colors.elements?.[node.symbol]?.titleFont;
  return {
    fcTitle: recolor(
      ownTitle === undefined ? titleFont : { ...titleFont, color: paintTextColor(ownTitle) },
      titleColor,
    ),
    fc: recolor(textFont(theme, node.symbol), titleColor),
    fcStereo: recolor(stereotypeTextFont(theme, node.symbol, styleLabels, STEREOTYPE_STYLES), stereoColor),
  };
}

/** The pre-dsq theme expressions, for a node with no stored style (D2's entity-less fallback). */
function legacyLeafLooks(
  node: DescriptionNodeGeo,
  theme: Theme,
  override: ColorOverride,
  styleLabels: readonly string[],
): LeafLooks {
  const lineThickness = resolveElementLineThickness(theme, node.symbol) ?? ENTITY_STROKE_WIDTH;
  return {
    forecolor: override.line ?? resolveElementPaint(theme, node.symbol, 'border', styleLabels),
    backcolor: override.back ?? resolveElementPaint(theme, node.symbol, 'background', styleLabels),
    deltaShadow: resolveElementShadowing(theme, node.symbol, styleLabels),
    styleStroke: undefined,
    lineThickness,
    defaultThickness: lineThickness,
    ...legacyFonts(node, theme, styleLabels),
    ...legacyShape(node, theme),
  };
}

function legacyShape(
  node: DescriptionNodeGeo,
  theme: Theme,
): Pick<
  LeafLooks,
  'roundCorner' | 'diagonalCorner' | 'titleAlignment' | 'minimumWidth' | 'wrapWidth' | 'wrapWidthTitle'
> {
  return {
    roundCorner: resolveElementRoundCorner(theme, node.symbol) ?? ENTITY_ROUND_CORNER,
    diagonalCorner: 0,
    titleAlignment: titleAlignmentFor(node.symbol, {
      own: theme.colors.elements?.[node.symbol]?.horizontalAlignment,
      root: theme.colors.elements?.root?.horizontalAlignment,
    }),
    minimumWidth: resolveElementMinimumWidth(theme, node.symbol) ?? 0,
    wrapWidth: theme.wrapWidth,
    wrapWidthTitle: theme.wrapWidth,
  };
}

/** {@link LeafLooks} off the node's own styles, else the entity-less fallback. */
export function leafLooks(
  node: DescriptionNodeGeo,
  theme: Theme,
  override: ColorOverride,
  styleLabels: readonly string[],
): LeafLooks {
  const styles = leafStylesOf(node.entityStyle);
  return styles === undefined
    ? legacyLeafLooks(node, theme, override, styleLabels)
    : styledLeafLooks(node, styles, override);
}

/** `styleStereo.getHorizontalAlignment()` (`EntityImageDescription.java:207`), centred when unset. */
export function stereotypeAlignmentOf(node: DescriptionNodeGeo): HorizontalAlignment {
  return node.entityStyle?.stereo?.getHorizontalAlignment() ?? HorizontalAlignment.CENTER;
}
