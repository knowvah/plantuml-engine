/**
 * What a class link and its qualifier box read off the theme before csq T12: the answer under a caller theme for a
 * property the document left at the skin's (D4, `class-link-looks.ts`), and for a hand-built link with no core object.
 *
 * Upstream: `svek/SvekEdge.java:869-905`, `svek/GraphvizImageBuilder.java:261-275`, `svek/Kal.java:87-140`.
 */
import { resolveArrowLabelFont, resolveCardinalityFont, type ArrowLabelFont } from '../../core/arrow-label-font.js';
import { UStroke } from '../../core/klimt/UStroke.js';
import type { Paint } from '../../core/paint.js';
import { CLASS_QUALIFIED_BUCKET } from '../../core/style-element-scope.js';
import { ownEntry } from '../../core/own-entry.js';
import { elementGradient } from '../../core/theme-element-resolve.js';
import type { Theme } from '../../core/theme.js';
import type { Relationship } from './ast.js';
import { BLACK } from './class-paint.js';

/** What a link and its geometry both carry. */
export type LinkSubject = Pick<Relationship, 'stereotypeTags' | 'colorOverride'>;

export interface LegacyLinkLooks {
  /** `Rainbow#getColor`: the line, and the fill of a filled decor. */
  readonly color: Paint;
  /** `styleLine.getStroke()`, which a normal line draws with. */
  readonly stroke: UStroke;
  readonly label: ArrowLabelFont;
  /** The font of the quantifiers and the roles. */
  readonly cardinality: ArrowLabelFont;
}

/** The first of the link's labels with an arrow declaration (`DarkString.java:50-57`: a priority tie keeps it). */
function tagStyle(tags: readonly string[] | undefined, theme: Theme): { color?: string; thickness?: number } {
  const cascade = theme.colors.graph.arrowTagCascade;
  return (tags ?? []).map((tag) => ownEntry(cascade, tag)).find((entry) => entry !== undefined) ?? {};
}

/** `arrow { LineThickness 1.0 }` (`plantuml.skin:344`). */
const DEFAULT_ARROW_THICKNESS = 1;

function untaggedColor(theme: Theme): Paint {
  return elementGradient(theme, 'arrow', 'border') ?? theme.colors.graph.classCascadeArrowColor ?? theme.colors.arrow;
}

export function legacyLinkLooks(link: LinkSubject, theme: Theme): LegacyLinkLooks {
  const tag = tagStyle(link.stereotypeTags, theme);
  // A bracket colour dropped the label's thickness.
  const own = link.colorOverride === undefined ? tag.thickness : undefined;
  const thickness = theme.colors.graph.arrowThickness ?? own ?? DEFAULT_ARROW_THICKNESS;
  return {
    color: tag.color ?? untaggedColor(theme),
    stroke: UStroke.withThickness(thickness),
    label: resolveArrowLabelFont(theme),
    cardinality: resolveCardinalityFont(theme),
  };
}

/** The three paints and the font of a qualifier box. */
export interface QualifierLook {
  readonly fill: Paint;
  readonly stroke: Paint;
  readonly font: ArrowLabelFont;
}

type GraphColors = Theme['colors']['graph'];

const qualifierFill = (g: GraphColors): Paint =>
  g.classCascadeQualifiedBackground ?? g.classCascadeBackground ?? g.classBackground;

const qualifierStroke = (g: GraphColors): Paint | undefined =>
  g.classCascadeQualifiedBorder ?? g.classCascadeBorder ?? g.classBorder;

const qualifierFontColor = (g: GraphColors): string =>
  g.classCascadeQualifiedFontColor ?? g.classCascadeFontColor ?? BLACK;

/** The class box's own values, which `class.qualified` inherits, unless a `<style>` declares the qualifier's. */
export function legacyQualifierLook(theme: Theme): QualifierLook {
  const { graph, border } = theme.colors;
  return {
    fill: elementGradient(theme, CLASS_QUALIFIED_BUCKET, 'background') ?? qualifierFill(graph),
    stroke: elementGradient(theme, CLASS_QUALIFIED_BUCKET, 'border') ?? qualifierStroke(graph) ?? border,
    font: { family: theme.fontFamily, size: theme.fontSize, color: qualifierFontColor(graph) },
  };
}
