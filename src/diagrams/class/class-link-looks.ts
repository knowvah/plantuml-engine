/**
 * What a class link is measured and drawn with (csq T12), in the layout's units: the values `SvekEdge` and
 * `GraphvizImageBuilder` read from its merged styles (`class-link-style.ts`). Computed at layout and carried on the
 * geometry, so the DOT reservation, the ink walk and the renderer read one answer. The link's own colours, dash and
 * thickness win over them where they are drawn (`SvekEdge.java:925-955`).
 *
 * Every read moved off the theme in csq, so it goes through the caller tier (D4).
 *
 * Upstream: `svek/SvekEdge.java:289-294,869-873,925-955`, `decoration/Rainbow.java:82-93`,
 * `svek/GraphvizImageBuilder.java:261-275`, `cucadiagram/LinkConstraint.java:98-99`.
 */
import { fontConfigurationOf, resolveArrowLabelFont, type ArrowLabelFont } from '../../core/arrow-label-font.js';
import { ARROW_LABEL_FONT_SIZE } from '../../core/klimt/font/FontParam.js';
import { FontStyle, type FontConfiguration } from '../../core/klimt/shape/UText.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import { skinParamColorHex, skinParamFont } from '../../core/skin/SkinParamFont.js';
import { noGradient, type Paint } from '../../core/paint.js';
import { hasCallerTheme } from '../../core/style-caller-theme.js';
import { callerFont, callerPaint, callerStroke, callerValue, type CallerRead } from '../../core/style-caller-tier.js';
import { styleFont } from '../../core/style/style-reads.js';
import type { Style } from '../../core/style/Style.js';
import type { StyledQuery } from '../../core/style/StyledQuery.js';
import type { Theme } from '../../core/theme.js';
import type { Relationship } from './ast.js';
import {
  legacyLinkLooks,
  legacyQualifierLook,
  type LegacyLinkLooks,
  type LinkSubject,
  type QualifierLook,
} from './class-link-legacy.js';
import { paintOf } from './class-image-style.js';
import { BLACK } from './class-paint.js';
import type { LinkStyles } from './class-link-style.js';

/** `HColors.transparent()` as a paint. */
const TRANSPARENT: Paint = 'none';

export interface LinkLooks extends LegacyLinkLooks {
  /** `Rainbow#getArrowHeadColor`: the outline of the decors. */
  readonly headColor: Paint;
  /** The stubs `SvekResult` draws around a grouped-inheritance parent (`SvekResult.java:76-90`). */
  readonly plainColor: Paint;
}

/** A styled font as the resolver's own shape, which every measurer and label renderer takes. */
function labelFontOf(font: FontConfiguration): ArrowLabelFont {
  return {
    family: font.family,
    size: font.size,
    ...(font.styles.has(FontStyle.BOLD) ? { weight: 'bold' as const } : {}),
    ...(font.styles.has(FontStyle.ITALIC) ? { style: 'italic' as const } : {}),
    color: font.color ?? BLACK,
  };
}

/** A style's font. Its colour keeps the spelling the text writer reads: a transparent one draws nothing. */
function styledLabelFont(style: Style): ArrowLabelFont {
  return { ...labelFontOf(styleFont(style)), color: noGradient(paintOf(style, 'FontColor') ?? BLACK) };
}

function fontOf(styled: StyledQuery, theme: Theme, legacy: ArrowLabelFont): ArrowLabelFont {
  const read: CallerRead = { theme, ...styled };
  const own = styledLabelFont(styled.style);
  return labelFontOf(callerFont(read, fontConfigurationOf(legacy), fontConfigurationOf(own)));
}

/** `Rainbow.build(styleLine, set)`'s two colours. (`Rainbow.java:82-93`) */
function colorsOf(read: CallerRead, legacy: Paint): { color: Paint; headColor: Paint } {
  const styled = paintOf(read.style, 'LineColor') ?? TRANSPARENT;
  const color = callerPaint(read, 'LineColor', legacy, styled);
  const head = paintOf(read.style, 'HeadColor');
  return { color, headColor: head === undefined ? color : callerPaint(read, 'HeadColor', color, head) };
}

/** `styleWidth.getMaxWidth() > 0 ? styleWidth : skinParam.maxMessageSize()`. (`SvekEdge.java:289-294`) */
function wrapWidthOf(wrap: StyledQuery, theme: Theme): number | undefined {
  const styled = wrap.style.wrapWidth().getMaxWidth();
  const width = callerValue({ theme, ...wrap }, 'MaximumWidth', 0, styled);
  return width > 0 ? width : theme.maxMessageSize;
}

/** The width the link's label wraps at, `undefined` for none. */
export function linkWrapWidth(link: Pick<Relationship, 'styles'>, theme: Theme): number | undefined {
  return link.styles === undefined ? theme.maxMessageSize : wrapWidthOf(link.styles.wrap, theme);
}

/** What the reader answered before csq, for a link that already read its own arrow style then. */
function legacyOf(link: LinkSubject, styles: LinkStyles, theme: Theme): LegacyLinkLooks {
  const legacy = legacyLinkLooks(link, theme);
  if (!styles.beforeDeclaration) return legacy;
  const { style } = styles.arrow;
  const thickness = theme.colors.graph.arrowThickness ?? style.getStroke().getThickness();
  return {
    ...legacy,
    color: paintOf(style, 'LineColor') ?? legacy.color,
    stroke: UStroke.withThickness(thickness),
    label: styledLabelFont(style),
  };
}

export function linkLooks(link: LinkSubject & Pick<Relationship, 'styles'>, theme: Theme): LinkLooks {
  const { styles } = link;
  if (styles === undefined) {
    const legacy = legacyLinkLooks(link, theme);
    const plainColor = theme.colors.arrow;
    return { ...legacy, headColor: legacy.color, plainColor };
  }
  const legacy = legacyOf(link, styles, theme);
  const read: CallerRead = { theme, ...styles.arrow };
  return {
    ...colorsOf(read, legacy.color),
    stroke: callerStroke(read, legacy.stroke),
    label: fontOf(styles.arrow, theme, legacy.label),
    cardinality: fontOf(styles.cardinality, theme, legacy.cardinality),
    plainColor: colorsOf({ theme, ...styles.plain }, theme.colors.arrow).color,
  };
}

/** `Kal`'s `style`: the box's fill and border, and the text's font. (`Kal.java:93-99,136-137`) */
export function qualifierLook(styled: StyledQuery | undefined, theme: Theme): QualifierLook {
  const legacy = legacyQualifierLook(theme);
  if (styled === undefined) return legacy;
  const read: CallerRead = { theme, ...styled };
  return {
    fill: callerPaint(read, 'BackGroundColor', legacy.fill, paintOf(styled.style, 'BackGroundColor') ?? TRANSPARENT),
    stroke: callerPaint(read, 'LineColor', legacy.stroke, paintOf(styled.style, 'LineColor') ?? TRANSPARENT),
    font: fontOf(styled, theme, legacy.font),
  };
}

/**
 * The text of `constraint on links`: `FontConfiguration.create(skinParam, FontParam.ARROW, null)`, a skinparam font that
 * no `<style>` reaches (`LinkConstraint.java:98-99`). A caller's theme keeps the font it had.
 */
export function constraintFont(link: Pick<Relationship, 'link'>, theme: Theme): ArrowLabelFont {
  if (link.link === undefined || hasCallerTheme(theme)) return { ...resolveArrowLabelFont(theme), color: BLACK };
  const own = skinParamFont(link.link.getEntity1().getSkinParam(), 'arrow', undefined);
  return labelFontOf({
    family: own.family ?? 'sans-serif',
    size: own.size ?? ARROW_LABEL_FONT_SIZE,
    color: own.color === undefined ? BLACK : skinParamColorHex(own.color),
    styles: own.styles ?? new Set(),
  });
}
