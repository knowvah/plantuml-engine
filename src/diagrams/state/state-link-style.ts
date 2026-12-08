/**
 * state-link-style.ts — the caller tier of a state arrow's look (`state-arrow-style.ts`, ssq D4): the paint this
 * engine's theme cascade gives a link before its own arrow style. Core `SvekEdge` draws the link (ssd T10).
 */
import { resolveColorToSvgHex } from '../../core/klimt/color/HColorSet.js';
import type { Paint } from '../../core/paint.js';
import { cleanStereotypeToken } from '../../core/style-map-tag-cascade.js';
import type { Theme } from '../../core/theme.js';
import { STATE_ARROW_BUCKET, stateBucketPaint } from './state-bucket-colors.js';
import { resolveStateArrowLineColor } from './state-render-colors.js';

/** `root { LineThickness 1.0 }` (`plantuml.skin:15`): `Style#getStroke` never returns null for an arrow. */
const ROOT_LINE_THICKNESS = 1;

/**
 * What this engine drew a transition with before ssq read the link's arrow style: the theme's tag cascade, the
 * `stateDiagram, arrow` bucket, the `stateArrow*` graph fields, `skinparam ArrowThickness`. It is the caller tier's
 * answer (`state-arrow-style.ts`, ssq D4) and the whole answer for a hand-built geometry that holds no link.
 */
export interface LegacyArrowPaint {
  readonly color: Paint;
  /** `undefined`: transparent. */
  readonly headColor: Paint | undefined;
  readonly thickness: number;
  readonly dash: { readonly visible: number; readonly space: number };
  /**
   * What only a caller's `Partial<Theme>` or a `skinparam` set. The document's own `<style>` is the link's merged
   * style (ssq T10 deleted the cascade writers that used to copy it here), so the caller tier answers with these and
   * leaves the rest to the style: no entry means "the style's value".
   */
  readonly caller: {
    /** An explicit `stateArrowHeadColor`; absent: `HeadColor` unset, the head takes the line colour. */
    readonly head?: { readonly paint: Paint | undefined };
    readonly thickness?: number;
  };
}

const NO_DASH = { visible: 0, space: 0 } as const;

/** `Rainbow.build(styleLine, set)` (`Rainbow.java:84-95`), as the theme answered it before ssq. */
function legacyRainbow(
  transition: { readonly stereotype?: string },
  theme: Theme,
): { color: Paint; headColor: Paint | undefined; explicitHead?: { paint: Paint | undefined } } {
  const tag = tagStyle(transition, theme);
  const scopedLine = stateBucketPaint(theme, STATE_ARROW_BUCKET, 'border');
  const flatFallback = theme.colors.arrow;
  const color = tag?.color ?? scopedLine ?? resolveStateArrowLineColor(theme, flatFallback);
  // A caller's `stateArrowHeadColor`; `HeadColor` unset (`ValueNull`) -> the merged LineColor, tag tier included
  // (`Rainbow.java:88-89`).
  const headRaw = theme.colors.graph.stateArrowHeadColor;
  if (headRaw === undefined) return { color, headColor: color };
  const lower = headRaw.trim().toLowerCase();
  const paint = lower === 'none' || lower === 'transparent' ? undefined : resolveColorToSvgHex(headRaw);
  return { color, headColor: paint, explicitHead: { paint } };
}

/** The tag tier of the theme's arrow cascade (`SvekEdge.java:816-821`'s `.withStereotype`, pre-ssq). */
function tagStyle(
  transition: { readonly stereotype?: string },
  theme: Theme,
): { color?: string; thickness?: number } | undefined {
  const cascade = theme.colors.graph.stateArrowTagCascade;
  if (transition.stereotype === undefined || cascade === undefined) return undefined;
  return cascade[cleanStereotypeToken(transition.stereotype)];
}

/** The line, head, thickness and dash the theme answered before ssq. */
export function legacyArrowPaint(transition: { readonly stereotype?: string }, theme: Theme): LegacyArrowPaint {
  const arrow = theme.colors.elements?.[STATE_ARROW_BUCKET];
  const thickness =
    tagStyle(transition, theme)?.thickness ??
    arrow?.lineThickness ??
    // stdd T5a: the merged `{root, element, stateDiagram, arrow}` LineThickness (a skin's root, niveno-60).
    theme.colors.graph.stateArrowLineThickness ??
    theme.colors.graph.arrowThickness;
  const dash = arrow?.lineStyle;
  const { explicitHead, ...rainbow } = legacyRainbow(transition, theme);
  return {
    ...rainbow,
    thickness: thickness ?? ROOT_LINE_THICKNESS,
    caller: {
      ...(explicitHead === undefined ? {} : { head: explicitHead }),
      ...(thickness === undefined ? {} : { thickness }),
    },
    dash: dash !== undefined && dash.dashVisible > 0 ? { visible: dash.dashVisible, space: dash.dashSpace } : NO_DASH,
  };
}
