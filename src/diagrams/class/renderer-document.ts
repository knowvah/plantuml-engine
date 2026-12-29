/**
 * The class document's composition around its body: the theme, the
 * colour mapper, the document background and `<defs>` preamble, and the
 * returned `RenderFragment`'s fields. Moved out of `renderer.ts#renderClass`
 * unchanged (cdd8 T3a) so the svek body and the ELK body
 * (`renderer-elk.ts`) are composed by ONE implementation: upstream wraps both
 * makers' `TextBlock` in the same exporter (`net/atmp/CucaDiagram.java:462-485`
 * picks the maker, `core/TextBlockExporter.java:159-180` draws either).
 */
import { isNoteGeo } from './class-geo-types.js';
import type { ClassGeometry } from './layout.js';
import { resolveElementShadowing, type Theme } from '../../core/theme.js';
import type { RenderFragment } from '../../core/dispatcher.js';
import type { SvgDimensionStyleFlag } from '../../core/klimt/document-shell.js';
import { diagramBorderOf } from '../../core/diagram-border.js';
import { HColorGradient } from '../../core/klimt/color/HColorGradient.js';
import { HColorSet, resolveColorToSvgHex, toSvgHex } from '../../core/klimt/color/HColorSet.js';
import { HColorSimple } from '../../core/klimt/color/HColorSimple.js';
import { applyColorMapperToFragment, colorMapperOf } from '../../core/klimt/color/fragment-color-mapper.js';
import { buildClassShadowFilterDef } from './class-shadow.js';

/** `net.sourceforge.plantuml.core.DiagramType#CLASS` -- verified against
 *  every cached jar class-diagram fixture's `data-diagram-type` root
 *  attribute (e.g. `test-results/dot-cache/class/bajotu-30-soku184/in.svg`).
 *  T8: was `class/renderer-shell.ts`'s own copy of this constant. */
const DIAGRAM_TYPE_CLASS = 'CLASS';

/** The alpha of a colour printed without one. */
const OPAQUE = 255;

/** What {@link beginClassDocument} resolves once per document. */
export interface ClassDocument {
  readonly theme: Theme;
  readonly colorMapper: ((hex: string) => string) | undefined;
  readonly canonicalBackground: string;
  /** The document-level `<defs>` payload: the path-hover rule and the shadow filter. */
  readonly extraDefs: string;
  readonly documentBackgroundRect: string | undefined;
}

/** A drawn fragment's canvas: `ensureVisible`'s `(int) (x + 1)`, before the cast. */
interface DrawnCanvas {
  readonly width: number;
  readonly height: number;
}

/** The body half of the fragment, which the svek and ELK renderers each draw. */
export interface ClassDocumentBody {
  readonly body: string;
  readonly width: number;
  readonly height: number;
  /** What each shape drawn past the ink walk's answer needs (`SvgGraphics#ensureVisible`). */
  readonly canvases?: readonly DrawnCanvas[];
  /** The body's own defs, appended after the document's. */
  readonly extraDefs: string;
}

/** `getColorOrWhite(value).toRGB(mapper)` before the mapper. `automatic` and `?light:dark` have no `toColor`
 *  (`klimt/color/HColor.java:65-67`), so the jar draws its error page. */
function hoverRgb(value: string): string {
  const color = HColorSet.instance().getColorOrWhite(value);
  if (!(color instanceof HColorSimple || color instanceof HColorGradient))
    throw new Error(`java.lang.UnsupportedOperationException: skinparam pathHoverColor ${value} is not one colour`);
  const { r, g, b } = color instanceof HColorGradient ? color.toColor() : color.getAwtColor();
  return toSvgHex({ r, g, b, a: OPAQUE });
}

/** G2 N40: `skinparam pathHoverColor <color>` -- a global CSS hover rule,
 *  the SAME `<style type="text/css"><![CDATA[path:hover{...}]]></style>`
 *  shape `core/klimt/drawing/svg/svg-graphics-core.ts#getPathHover`
 *  already ports as shared (but unwired) machinery -- class's own
 *  string-based `<defs>` assembly (this file's established "class-local
 *  pure-string wrapping" precedent, N2) reproduces it directly rather
 *  than routing through klimt. Jar-verified `dasagu-52-vani172`.
 *
 *  The colour is `TextBlockExporter#getHoverPathColorRGB` (`core/TextBlockExporter.java:505-514`): `HColor#toRGB`, so
 *  without its alpha, and only ever a hex -- a `<style>` body cannot escape what it holds. */
function pathHoverDef(theme: Theme, colorMapper: ClassDocument['colorMapper']): string {
  if (theme.colors.graph.pathHoverColor === undefined) return '';
  const rgb = hoverRgb(theme.colors.graph.pathHoverColor);
  const hoverHex = colorMapper !== undefined ? colorMapper(rgb) : rgb;
  return `<style type="text/css"><![CDATA[path:hover { stroke: ${hoverHex} !important;}]]></style>`;
}

/** The `deltaShadow` a leaf is drawn with. */
function leafShadowing(leaf: ClassGeometry['leaves'][number], theme: Theme): number {
  // A classifier is core's image, whose fragment carries its own shadow filter.
  return isNoteGeo(leaf) ? resolveElementShadowing(theme, 'note') : 0;
}

/** One shared shadow filter def per diagram (`class-shadow.ts
 *  #buildClassShadowFilterDef`), written when any shape casts a shadow. */
function hasAnyShadow(geo: ClassGeometry, theme: Theme): boolean {
  if ((theme.shadowing ?? 0) > 0) return true;
  // The ELK drawing keeps its leaves apart (`class-elk-layout.ts`).
  const leaves = [...geo.leaves, ...(geo.elk?.leafGeos ?? [])];
  return leaves.some((leaf) => leafShadowing(leaf, theme) > 0);
}

/**
 * The document preamble `renderClass` opens with.
 */
export function beginClassDocument(geo: ClassGeometry, rawTheme: Theme): ClassDocument {
  // unwind2-S11: the layout's `sprite` map rides `Theme#sprites`, as
  // `layoutClass` laid it out (a cluster title's `<$sprite>`).
  const theme = geo.sprites === undefined ? rawTheme : { ...rawTheme, sprites: geo.sprites };
  // G2 N61: `skinparam monochrome true|reverse` applies to the document
  // background too (jar's `ColorMapper` is universal, not scoped to
  // entity/link colors) -- transformed HERE so every downstream reader of
  // `canonicalBackground` (the returned `background` field, the
  // `documentBackgroundRect` derivation below) sees the already-mapped
  // value, matching `fragment-color-mapper.ts`'s own "single choke point"
  // design (see that file's header doc comment).
  // cdd6 T3f: the mapper is `muteColorMapper`'s whole choice --
  // `monochrome`, else `reversecolor` (`fragment-color-mapper.ts#colorMapperOf`).
  const colorMapper = colorMapperOf(theme);
  const resolvedBackground = resolveColorToSvgHex(theme.colors.background);
  const canonicalBackground = colorMapper !== undefined ? colorMapper(resolvedBackground) : resolvedBackground;
  const shadowDef = hasAnyShadow(geo, theme) ? buildClassShadowFilterDef() : '';
  // G2 N4/N48: full-canvas background rect, ONLY for a non-default
  // (non-black, non-white, non-transparent) background -- see
  // `renderClass`'s own doc comment for the jar-verified exclusion list and
  // evidence. N48: NOT drawn into the body -- jar's rect spans the FINAL
  // (post-chrome, post-document-margin) canvas and is the outer `<g>`'s
  // FIRST child even when a title/header/footer/legend/caption sits ABOVE
  // the diagram body (jar-verified `xalaco-64-vuzu312`: `<rect x="0" y="0"
  // width="81" height="213".../>` precedes `<g class="title">`). Threaded
  // instead as `documentBackgroundRect` on the fragment;
  // `core/assemble-svg.ts`'s class finalize function (which runs AFTER
  // chrome/margin) draws it at the correct final size and position
  // (jar-verified unchanged: `bovuze-89-noja934`).
  // dbp-T2b: NOT for a gradient -- `SvgGraphics.java:178-183` paints a `url(#id)` rect from the
  // gradient def instead of the solid branch's colour (`:186-192`); the fragment's
  // `backgroundGradient` carries it to the finalizer.
  const documentBackgroundRect =
    theme.colors.backgroundGradient === undefined &&
    canonicalBackground !== '#00000000' &&
    canonicalBackground !== '#000000' &&
    canonicalBackground !== '#FFFFFF'
      ? canonicalBackground
      : undefined;
  return {
    theme,
    colorMapper,
    canonicalBackground,
    extraDefs: pathHoverDef(theme, colorMapper) + shadowDef,
    documentBackgroundRect,
  };
}

/** The canvases as the fragment's drawn fold, which chrome and the document's margin move with the body. */
function drawnFold(canvases: readonly DrawnCanvas[]): Pick<RenderFragment, 'drawnMaxX' | 'drawnMaxY'> {
  if (canvases.length === 0) return {};
  return {
    drawnMaxX: Math.max(...canvases.map((c) => c.width)),
    drawnMaxY: Math.max(...canvases.map((c) => c.height)),
  };
}

/**
 * The fragment `renderClass` returns, from the document and its drawn body.
 */
export function finishClassDocument(
  doc: ClassDocument,
  geo: ClassGeometry,
  drawn: ClassDocumentBody,
): RenderFragment & SvgDimensionStyleFlag {
  const extraDefs = doc.extraDefs + drawn.extraDefs;
  const theme = doc.theme;
  return {
    // G2 N61: the single monochrome choke point -- see `fragment-color-mapper.ts`'s
    // own header doc comment for why a post-processing pass over the WHOLE
    // assembled fragment (rather than threading `theme.monochrome` through
    // every individual color-resolution call site) is the correct, low-risk
    // mirror of jar's real universal `ColorMapper` semantics. No-op when
    // `theme.monochrome` is `undefined` (every fixture that doesn't set this
    // skinparam is byte-identical to pre-N61 output).
    body: applyColorMapperToFragment(drawn.body, doc.colorMapper),
    width: drawn.width,
    height: drawn.height,
    ...drawnFold(drawn.canvases ?? []),
    background: doc.canonicalBackground,
    // dbp-T2b (D1): see {@link beginClassDocument}'s `documentBackgroundRect`; omitted when unset.
    ...(theme.colors.backgroundGradient === undefined ? {} : { backgroundGradient: theme.colors.backgroundGradient }),
    ...(extraDefs.length > 0 ? { extraDefs } : {}),
    // G2 N46: pre-margin/pre-quirk ink dims, present only when
    // the layout computed them (`ClassGeometry.rawWidth`'s
    // own doc comment) -- `core/annotations/chrome.ts#applyChrome` uses
    // these (not `width`/`height` above) as the chrome-composition
    // "original" size, and `index.ts#applyAnnotationChrome`'s class branch
    // re-applies the document margin/quirk to chrome's own output.
    ...(geo.rawWidth !== undefined && geo.rawHeight !== undefined
      ? { preChromeWidth: geo.rawWidth, preChromeHeight: geo.rawHeight }
      : {}),
    // dss T3b: the style `Margin` the body was drawn inside (`TextBlockExporter.java:510-516`); chrome removes and
    // re-applies exactly this (`document-margin.ts#documentMarginOf`).
    ...(geo.documentMargin === undefined ? {} : { documentMargin: geo.documentMargin }),
    // G2 N48: see {@link beginClassDocument} -- drawn by
    // `core/assemble-svg.ts`'s class finalize function at the FINAL
    // (post-chrome) canvas size, not here.
    ...(doc.documentBackgroundRect !== undefined ? { documentBackgroundRect: doc.documentBackgroundRect } : {}),
    // `TextBlockExporter#maybeDrawBorder` (`core/TextBlockExporter.java:326-343`), drawn by the finalizer.
    ...diagramBorderOf(theme),
    // lad-T1b: `TextBlockExporter.java:306-307` -- `skinparam lengthAdjust` is the
    // document's `SvgOption` (`SkinParam.java:1258-1269`), read by
    // `SvgGraphics.java:155-158,699-705`. Spread only when defined (D4).
    ...(theme.lengthAdjust !== undefined ? { lengthAdjust: theme.lengthAdjust } : {}),
    // cogr T2e: `TextBlockExporter.java:420`, `SvgGraphics.java:795-799`; the description engine's own spelling is
    // `renderer.ts` (`svgDimensionStyle: theme.svgDimensionStyle !== false`).
    ...(theme.svgDimensionStyle === false ? { svgDimensionStyle: false as const } : {}),
    diagramType: DIAGRAM_TYPE_CLASS,
  };
}
