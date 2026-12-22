/**
 * What a class diagram's description leaf is measured and drawn with (csq T10): the values `EntityImageDescription`'s
 * constructor reads from its three merged styles (`class-description-style.ts`), in the layout's units. The sizer and
 * the renderer read this one answer.
 *
 * Upstream: `svek/image/EntityImageDescription.java:159-175`.
 */
import type { HorizontalAlignment } from '../../core/klimt/geom/HorizontalAlignment.js';
import type { FontConfiguration } from '../../core/klimt/shape/UText.js';
import type { UStroke } from '../../core/klimt/UStroke.js';
import type { Paint } from '../../core/paint.js';
import { styleFont, stylePaint } from '../../core/style/style-reads.js';
import type { Style } from '../../core/style/Style.js';
import type { USymbol } from '../../core/descriptive-keywords.js';
import { resolveElementMinimumWidth } from '../../core/theme-element-resolve.js';
import type { BoxSizingOpts } from '../../core/svek/image/leaf-sizing-consts.js';
import type { EntitySizing } from '../../core/svek/image/LeafSizingSubject.js';
import { GUILLEMET_DEFAULT } from '../../core/text/Guillemet.js';
import type { Theme } from '../../core/theme.js';
import type { Classifier } from './ast.js';
import { legacyDescriptionLooks } from './class-description-legacy.js';
import { classUSymbolKeyword, type ClassDescriptionStyles } from './class-description-style.js';
import { resolveGuillemetOption } from './class-layout-fonts.js';

export interface DescriptionLooks {
  readonly forecolor: Paint;
  readonly backcolor: Paint;
  readonly roundCorner: number;
  readonly diagonalCorner: number;
  readonly deltaShadow: number;
  readonly stroke: UStroke;
  /** `BodyEnhancedAbstract#getDefaultThickness`: the description's separators (`BodyEnhancedAbstract.java:121-123`). */
  readonly defaultThickness: number;
  readonly fcTitle: FontConfiguration;
  readonly fc: FontConfiguration;
  readonly fcStereo: FontConfiguration;
  readonly titleAlignment: HorizontalAlignment;
  readonly stereotypeAlignment: HorizontalAlignment;
  readonly wrapWidth: number;
  readonly wrapWidthTitle: number;
  readonly minimumWidth: number;
  readonly minimumWidthTitle: number;
}

/** What a classifier and its geometry both carry. */
type DescriptionLeaf = Pick<Classifier, 'kind' | 'usymbol' | 'color' | 'descriptionStyles'>;

function alignmentOf(styled: Style, legacy: HorizontalAlignment): HorizontalAlignment {
  return styled.getHorizontalAlignment() ?? legacy;
}

function styledBox(
  { styleTitle, style, stroke }: ClassDescriptionStyles,
  legacy: DescriptionLooks,
): Pick<
  DescriptionLooks,
  'forecolor' | 'backcolor' | 'roundCorner' | 'diagonalCorner' | 'deltaShadow' | 'stroke' | 'defaultThickness'
> {
  return {
    forecolor: stylePaint(styleTitle, 'LineColor') ?? legacy.forecolor,
    backcolor: stylePaint(styleTitle, 'BackGroundColor') ?? legacy.backcolor,
    roundCorner: styleTitle.value('RoundCorner').asDouble(),
    diagonalCorner: styleTitle.value('DiagonalCorner').asDouble(),
    deltaShadow: styleTitle.getShadowing(),
    stroke,
    defaultThickness: style.getStroke().getThickness(),
  };
}

/** The leaf's looks; `tags` are its style-matching stereotype labels, which only the theme's own tiers ask. */
export function descriptionLooks(leaf: DescriptionLeaf, tags: readonly string[], theme: Theme): DescriptionLooks {
  const legacy = legacyDescriptionLooks({ symbol: classUSymbolKeyword(leaf), tags, color: leaf.color, theme });
  const styles = leaf.descriptionStyles;
  if (styles === undefined) return legacy;
  const { styleTitle, styleStereo, style } = styles;
  return {
    ...styledBox(styles, legacy),
    fcTitle: styleFont(styleTitle),
    fc: styleFont(style),
    fcStereo: styleFont(styleStereo),
    titleAlignment: alignmentOf(styleTitle, legacy.titleAlignment),
    stereotypeAlignment: alignmentOf(styleStereo, legacy.stereotypeAlignment),
    wrapWidth: style.wrapWidth().getMaxWidth(),
    wrapWidthTitle: styleTitle.wrapWidth().getMaxWidth(),
    minimumWidth: style.value('MinimumWidth').asDouble(),
    minimumWidthTitle: styleTitle.value('MinimumWidth').asDouble(),
  };
}

/** The part of {@link DescriptionLooks} that changes the leaf's box. */
export function descriptionSizing(looks: DescriptionLooks): EntitySizing {
  return {
    fontTitle: looks.fcTitle,
    fontBody: looks.fc,
    fontStereo: looks.fcStereo,
    titleAlignment: looks.titleAlignment,
    stereotypeAlignment: looks.stereotypeAlignment,
    thickness: looks.stroke.getThickness(),
    roundCorner: looks.roundCorner,
    wrapWidth: looks.wrapWidth,
    wrapWidthTitle: looks.wrapWidthTitle,
    minimumWidth: looks.minimumWidth,
    minimumWidthTitle: looks.minimumWidthTitle,
  };
}

/** The options the leaf sizer still asks beside {@link descriptionSizing}. The box's floor stays the theme's own
 *  per-symbol tier, as description's (`description/leaf-sizing-opts.ts`, #324). */
export function descriptionSizingOpts(looks: DescriptionLooks, symbol: USymbol, theme: Theme): BoxSizingOpts {
  return {
    componentStyle: theme.componentStyle,
    actorStyle: theme.actorStyle,
    minimumWidth: resolveElementMinimumWidth(theme, symbol),
    wrapWidth: looks.wrapWidth,
    guillemet: resolveGuillemetOption(theme) ?? GUILLEMET_DEFAULT,
    fontSize: looks.fcTitle.size,
    stereotypeFontSize: looks.fcStereo.size,
  };
}
