/**
 * What a class link is measured and drawn with (csq T12), in the layout's units: the values `SvekEdge` and
 * `GraphvizImageBuilder` read from its merged styles (`class-link-style.ts`). Computed at layout and carried on the
 * geometry, so the DOT reservation, the ink walk and the renderer read one answer. The link's own colours, dash and
 * thickness win over them where they are drawn (`SvekEdge.java:925-955`).
 *
 * Upstream: `svek/SvekEdge.java:289-294,869-873,925-955`, `decoration/Rainbow.java:82-93`,
 * `svek/GraphvizImageBuilder.java:261-275`, `cucadiagram/LinkConstraint.java:98-99`.
 */
import { resolveArrowLabelFont, type ArrowLabelFont } from '../../core/arrow-label-font.js';
import { ARROW_LABEL_FONT_SIZE } from '../../core/klimt/font/FontParam.js';
import { FontStyle, type FontConfiguration } from '../../core/klimt/shape/UText.js';
import { skinParamColorHex, skinParamFont } from '../../core/skin/SkinParamFont.js';
import { noGradient, type Paint } from '../../core/paint.js';
import { styleFont } from '../../core/style/style-reads.js';
import type { Style } from '../../core/style/Style.js';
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
function labelFontOfStyle(style: Style): ArrowLabelFont {
  return { ...labelFontOf(styleFont(style)), color: noGradient(paintOf(style, 'FontColor') ?? BLACK) };
}

/** `Rainbow.build(styleLine, set)`'s two colours. (`Rainbow.java:82-93`) */
function colorsOf(style: Style): { color: Paint; headColor: Paint } {
  const color = paintOf(style, 'LineColor') ?? TRANSPARENT;
  return { color, headColor: paintOf(style, 'HeadColor') ?? color };
}

/** `styleWidth.getMaxWidth() > 0 ? styleWidth : skinParam.maxMessageSize()`. (`SvekEdge.java:289-294`) */
function wrapWidthOf(wrap: Style, theme: Theme): number | undefined {
  const width = wrap.wrapWidth().getMaxWidth();
  return width > 0 ? width : theme.maxMessageSize;
}

/** The width the link's label wraps at, `undefined` for none. */
export function linkWrapWidth(link: Pick<Relationship, 'styles'>, theme: Theme): number | undefined {
  return link.styles === undefined ? theme.maxMessageSize : wrapWidthOf(link.styles.wrap, theme);
}

export function linkLooks(link: LinkSubject & Pick<Relationship, 'styles'>, theme: Theme): LinkLooks {
  const { styles } = link;
  if (styles === undefined) {
    const legacy = legacyLinkLooks(link, theme);
    return { ...legacy, headColor: legacy.color, plainColor: theme.colors.arrow };
  }
  return {
    ...colorsOf(styles.arrow),
    stroke: styles.arrow.getStroke(),
    label: labelFontOfStyle(styles.arrow),
    cardinality: labelFontOfStyle(styles.cardinality),
    plainColor: colorsOf(styles.plain).color,
  };
}

/** `Kal`'s `style`: the box's fill and border, and the text's font. (`Kal.java:93-99,136-137`) */
export function qualifierLook(styled: Style | undefined, theme: Theme): QualifierLook {
  if (styled === undefined) return legacyQualifierLook(theme);
  return {
    fill: paintOf(styled, 'BackGroundColor') ?? TRANSPARENT,
    stroke: paintOf(styled, 'LineColor') ?? TRANSPARENT,
    font: labelFontOfStyle(styled),
  };
}

/**
 * The text of `constraint on links`: `FontConfiguration.create(skinParam, FontParam.ARROW, null)`, a skinparam font that
 * no `<style>` reaches (`LinkConstraint.java:98-99`). A hand-built link has no skin param and asks the theme.
 */
export function constraintFont(link: Pick<Relationship, 'link'>, theme: Theme): ArrowLabelFont {
  if (link.link === undefined) return { ...resolveArrowLabelFont(theme), color: BLACK };
  const own = skinParamFont(link.link.getEntity1().getSkinParam(), 'arrow', undefined);
  return labelFontOf({
    family: own.family ?? 'sans-serif',
    size: own.size ?? ARROW_LABEL_FONT_SIZE,
    color: own.color === undefined ? BLACK : skinParamColorHex(own.color),
    styles: own.styles ?? new Set(),
  });
}
