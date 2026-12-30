/**
 * Annotation chrome style resolution.
 *
 * Base values are the `document{}` (+ sibling `mainframe{}`) block of
 * upstream `plantuml.skin`, overlaid with `skinparam` Title/Header/
 * Footer/Caption/Legend keys, then `<style> title|header|footer|
 * caption|legend|mainframe { ... }` selectors (mission G0b decisions.md D6).
 * Layering order: skin defaults < skinparam and `<style>` in DECLARATION
 * order (cdd4-T7b, `style-skinparam-segments.ts`) — the order `buildTheme`
 * applies for every other Theme field. Given a bare skinparam map instead of
 * the block's declarations, every skinparam precedes every `<style>`.
 *
 * `theme` (the resolved base Theme, post named-theme-resolution) is
 * accepted per the T2 interface contract. G2 N48: `theme.colors.background`
 * is now read as the local-paint-background for `#?light:dark[:transparent]`
 * FontColor resolution (item 29, `resolveConditionalColor`) -- every OTHER
 * per-element document-chrome field the T2 contract anticipated is still
 * unwired: the `Theme` type models no such fields (fontFamily/colors.text
 * are the closest analogs but D6 only lists skinparam + style as override
 * sources, not theme). The dark-theme document overrides at
 * `plantuml.skin:561-576` (header/footer FontColor #7, legend BackGroundColor
 * #2, frame LineColor white) are therefore recorded here but NOT wired —
 * flagged for the orchestrator/T9 once dark-mode chrome is in scope.
 *
 * This module is the public entry point (`resolveAnnotationStyles`) and
 * re-exports the shared types/helpers; the resolution logic itself is split
 * across sibling modules, one-way dependent on each other:
 *   `annotation-style-types.ts`     — shared types (no deps)
 *   `annotation-color.ts`           — gray-shorthand / transparent color helpers
 *   `annotation-clockwise.ts`       — Padding/Margin shorthand parsing
 *   `annotation-defaults.ts`        — verbatim plantuml.skin base values
 *   `annotation-skinparam.ts`       — skinparam Title/Header/... overrides
 *   `annotation-style-overrides.ts` — `<style>` selector overrides
 *
 * @see ~/git/plantuml/src/main/resources/skin/plantuml.skin:1-90 (root {},
 *   document {}, mainframe {} — the verbatim base values, `annotation-defaults.ts`)
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/font/FontParam.java
 *   (HEADER/FOOTER hardcode defaultColor "#888888" — matches plantuml.skin's
 *   `#8` shorthand; TITLE/CAPTION/LEGEND fall back to FontParamConstant.COLOR
 *   "black", i.e. the root default)
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/FromSkinparamToStyle.java:87-176
 *   (authoritative skinparam key list — `addConFont("title"/"header"/
 *   "footer"/"caption"/"legend", ...)` for Font{Size,Style,Color,Name}, plus
 *   title/legend-only `*BorderColor`/`*BackgroundColor`/`*BorderRoundCorner`.
 *   No `mainframe*` entries exist upstream — mainframe has no skinparam keys.)
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/ClockwiseTopRightBottomLeft.java#read
 *   (Padding/Margin 1/2/3/4-number shorthand — ported in `annotation-clockwise.ts`)
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/klimt/color/HColorSet.java:122-133
 *   (single-hex-digit gray shorthand `#8` -> `#888888`, `#D` -> `#DDDDDD` —
 *   ported in `annotation-color.ts`)
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/DiagramChromeFactory.java:283
 *   (`StyleQueries.DOCUMENT_MAINFRAME` —
 *   confirms `mainframe` is a bare, non-diagram-type-scoped `<style>` selector,
 *   same tier as title/caption/header/footer; only `legend` is diagram-type
 *   scoped per decisions.md D7)
 */

import type { Gradient } from '../paint.js';
import type { Theme } from '../theme.js';
import type { StyleMap } from '../skinparam.js';
import { colorMapperOf, type HexColorMapper } from '../klimt/color/fragment-color-mapper.js';
import { resolveColorToSvgHex } from '../klimt/color/HColorSet.js';
import { ANNOTATION_ELEMENTS } from './annotation-style-types.js';
import type { AnnotationBoxStyle, AnnotationElement, ResolvedAnnotationStyles } from './annotation-style-types.js';
import type { DiagramType } from '../TitledDiagram.js';
import type { SName } from '../style/SName.js';
import { PNAMES } from '../style/PName.js';
import { StyleQueries } from '../style/StyleQueries.js';
import { expandGrayShorthand } from './annotation-color.js';
import { mergedRoundCornerReader, type MergedRoundCorner } from './annotation-round-corner.js';
import { loadSkin } from '../style/StyleLoader.js';
import { skinRunsOf } from '../skin-loader.js';
import { DEFAULT_SKIN } from '../style/mindmap-style-builder.js';
import { BASE_DEFAULTS, cloneBoxStyle, SKIN_NULL_BASELINE } from './annotation-defaults.js';
import { applySkinparamOverrides } from './annotation-skinparam.js';
import { applyStyleOverrides } from './annotation-style-overrides.js';
import {
  styleSkinparamSegments,
  type StyleSkinparamSegment,
  type StyleSkinparamSource,
} from '../style-skinparam-segments.js';

// ---------------------------------------------------------------------------
// Public re-exports (interface contract consumed by T4) — kept importable
// from './style.js' so existing call sites need no changes.
// ---------------------------------------------------------------------------

export type {
  BoxSides,
  AnnotationBoxStyle,
  AnnotationElement,
  LegendStyleFor,
  ResolvedAnnotationStyles,
} from './annotation-style-types.js';
export { expandGrayShorthand } from './annotation-color.js';
export { parseClockwise } from './annotation-clockwise.js';

// ---------------------------------------------------------------------------
// Public entry point
// ---------------------------------------------------------------------------

/**
 * Resolve the six annotation-chrome element styles: skin defaults (verbatim
 * `plantuml.skin` values) overlaid with skinparam, then `<style>` overrides
 * (style wins — see module doc for the layering rationale).
 *
 * G2 N48: `theme.colors.background` is now read (item 29's local-paint-
 * background for `#?light:dark[:transparent]` FontColor resolution --
 * every chrome element sits directly on the document canvas). Every other
 * use of `theme` the T2 interface contract anticipated is still unwired
 * (see module doc).
 *
 * wep-T5b: `legendFor(diagramType)` is the legend `EntityImageLegend.create`
 * draws for that diagram -- signature `root, root, document,
 * <getStyleName()>, legend` (EntityImageLegend.java:49-51), so the skin's
 * and the document's `<styleName> { … }` declarations reach it
 * (`wbsDiagram`'s five, plantuml.skin:350-356). `legend` stays the
 * diagram-agnostic style.
 */
export function resolveAnnotationStyles(
  theme: Theme,
  declarations: ReadonlyMap<string, string> | StyleSkinparamSource,
  styleMap: StyleMap,
  colors: 'mapped' | 'asStyled' = 'mapped',
): ResolvedAnnotationStyles {
  const ctx: ResolveContext = {
    skinBased: 'styles' in declarations && skinRunsOf(declarations).length > 0,
    documentBackgroundHex: resolveColorToSvgHex(theme.colors.background),
    documentBackgroundGradient: theme.colors.backgroundGradient,
    themeStyleMap: toStyleMap(theme.styleOverrides),
    segments: segmentsOf(declarations, styleMap),
    mergedRoundCorner: mergedRoundCornerReader(declarations),
  };
  const result = {} as Record<AnnotationElement, AnnotationBoxStyle>;
  // The exporter draws the chrome through the same `ColorMapper` as the block (`TextBlockExporter.java:172-177`).
  // `asStyled` is for a caller that draws the chrome through that mapper itself, as upstream does: the xdot
  // export (`core/xdot-export/xdot-page.ts`). Mapping here as well would map twice.
  const mapper = colors === 'mapped' ? colorMapperOf(theme) : undefined;
  const mapped = (style: AnnotationBoxStyle): AnnotationBoxStyle => mappedStyle(style, mapper);
  for (const element of ANNOTATION_ELEMENTS) result[element] = mapped(resolveElement(element, ctx, undefined));
  // wep-T5b: one legend per style name, resolved on first use (upstream
  // memoizes `getMergedStyle` per query, StyleBuilder.java:134-136).
  const legends = new Map<SName, AnnotationBoxStyle>();
  const legendFor = (diagramType: string | undefined): AnnotationBoxStyle => {
    if (diagramType === undefined) return result.legend;
    const styleName = getStyleName(diagramType);
    const cached = legends.get(styleName);
    if (cached !== undefined) return cached;
    const legend = mapped(resolveElement('legend', ctx, styleName));
    legends.set(styleName, legend);
    return legend;
  };
  return { ...result, legendFor };
}

/** A style with its three colours passed through `mapper`, or as it is without one. */
function mappedStyle(style: AnnotationBoxStyle, mapper: HexColorMapper | undefined): AnnotationBoxStyle {
  if (mapper === undefined) return style;
  return {
    ...style,
    fontColor: mapper(resolveColorToSvgHex(style.fontColor)),
    backgroundColor: style.backgroundColor === null ? null : mapper(resolveColorToSvgHex(style.backgroundColor)),
    lineColor: style.lineColor === null ? null : mapper(resolveColorToSvgHex(style.lineColor)),
  };
}

/** What every element's resolution reads, computed once per call. */
interface ResolveContext {
  /** stdd T5a: a `skin <name>` sheet is in play -- see `annotation-defaults.ts#SKIN_NULL_BASELINE`. */
  readonly skinBased: boolean;
  readonly documentBackgroundHex: string;
  readonly documentBackgroundGradient: Gradient | undefined;
  readonly themeStyleMap: StyleMap | undefined;
  readonly segments: readonly StyleSkinparamSegment[];
  readonly mergedRoundCorner: MergedRoundCorner;
}

/**
 * One element's style: skin defaults, then (legend with a style name only,
 * wep-T5b) the skin's own `<styleName>` contribution, then the theme's and
 * the document's declarations.
 */
function resolveElement(
  element: AnnotationElement,
  ctx: ResolveContext,
  styleName: SName | undefined,
): AnnotationBoxStyle {
  const style = cloneBoxStyle(ctx.skinBased ? SKIN_NULL_BASELINE : BASE_DEFAULTS[element]);
  // G2 N51: see `AnnotationBoxStyle#documentBackground`'s own doc comment.
  style.documentBackground = ctx.documentBackgroundHex;
  if (ctx.documentBackgroundGradient !== undefined) style.documentBackgroundGradient = ctx.documentBackgroundGradient;
  if (styleName !== undefined) {
    const skinLayer: StyleMap = new Map([[styleName.toLowerCase(), new Map(skinLegendDeclarations(styleName))]]);
    applyStyleOverrides(element, style, skinLayer, ctx.documentBackgroundHex, styleName);
  }
  // G2 N46 (near-zero harvest): `skinparam DefaultFontName X` maps to
  // `PName.FontName` at `SName.root` (`FromSkinparamToStyle.java:156`,
  // `addConvert("defaultFontName", PName.FontName, SName.root)`) --
  // root is the common ancestor of every chrome element's OWN style
  // cascade (`StyleQueries.DOCUMENT_TITLE`
  // etc, this module's own doc comment), so a global
  // `DefaultFontName` overrides every element's `ROOT_FONT_FAMILY`
  // default UNLESS that element sets its own more-specific FontName
  // (per-element skinparam/`<style>`, applied AFTER this and so still
  // wins) -- jar-verified `boduli-27-zufa581` (`skinparam DefaultFontName
  // Helvetica` + `Title ...`, title `<text font-family="Helvetica">`).
  // Applied BEFORE the per-element overrides below so a more specific
  // override still wins (root < document < element cascade specificity).
  // The theme's OWN `<style>` declarations (`root { … }` and `document { … }`),
  // run through the SAME selector resolution a user `<style>` block gets --
  // and BEFORE it, so a user override still wins.
  //
  // Routed through the styleMap rather than seeded from the compiled scalar
  // fields, and that distinction is load-bearing: `theme.fontFamily` and
  // `theme.colors.text` always hold a value, so seeding from them clobbered
  // the skin's own per-element defaults (`header`/`footer` FontColor `#8`)
  // even when no theme was applied at all. Only a theme that actually
  // DECLARED a root block should override them, which is exactly what an
  // absent `styleOverrides` entry expresses.
  if (ctx.themeStyleMap !== undefined) {
    applyStyleOverrides(element, style, ctx.themeStyleMap, ctx.documentBackgroundHex, styleName);
  }
  for (const segment of ctx.segments) applySegment(element, style, segment, ctx.documentBackgroundHex, styleName);
  const roundCorner = ctx.mergedRoundCorner(element, styleName);
  if (roundCorner !== undefined) style.roundCorner = roundCorner;
  return style;
}

// ---------------------------------------------------------------------------
// wep-T5b: the diagram's style name in the legend's signature
// ---------------------------------------------------------------------------

/**
 * `DiagramType#getStyleName`, keyed by the upstream enum constant's name (the
 * value every producer sets on `RenderFragment.diagramType`). Every type not
 * listed falls through to `SName.activityDiagram` (java:295). Ported here, its
 * one consumer's module, until `core/DiagramType` itself is ported
 * (`TitledDiagram.ts#DiagramType` is the values-only slice).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/DiagramType.java:234-296
 */
const STYLE_NAME_BY_DIAGRAM_TYPE: ReadonlyMap<string, SName> = new Map<DiagramType, SName>([
  ['SEQUENCE', 'sequenceDiagram'],
  ['STATE', 'stateDiagram'],
  ['CLASS', 'classDiagram'],
  ['OBJECT', 'objectDiagram'],
  ['ACTIVITY', 'activityDiagram'],
  ['DESCRIPTION', 'componentDiagram'],
  ['MINDMAP', 'mindmapDiagram'],
  ['WBS', 'wbsDiagram'],
  ['GANTT', 'ganttDiagram'],
  ['SALT', 'saltDiagram'],
  ['YAML', 'yamlDiagram'],
  ['HCL', 'yamlDiagram'],
  ['JSON', 'jsonDiagram'],
  ['TIMING', 'timingDiagram'],
  ['NWDIAG', 'nwdiagDiagram'],
  ['EBNF', 'ebnf'],
  ['REGEX', 'regex'],
  ['CHRONOLOGY', 'ganttDiagram'],
  ['CHART', 'chartDiagram'],
  ['PACKET', 'packetdiagDiagram'],
]);

/** `return SName.activityDiagram;` @see DiagramType.java:295 */
const DEFAULT_STYLE_NAME: SName = 'activityDiagram';

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/DiagramType.java:234-296 */
export function getStyleName(diagramType: string): SName {
  return STYLE_NAME_BY_DIAGRAM_TYPE.get(diagramType) ?? DEFAULT_STYLE_NAME;
}

/**
 * Per style name, the declarations the default skin adds to the legend once
 * the style name joins its signature: every property of
 * `getMergedStyle(DOCUMENT.add(legend).add(<styleName>))` over the skin
 * (EntityImageLegend.java:50-51) whose winning value is
 * not the one `getMergedStyle(DOCUMENT.add(legend))` already merges -- the
 * declarations `BASE_DEFAULTS` (plantuml.skin `root {}` + `document { legend
 * {} }`) does not transcribe. Each skin value carries its own declaration
 * counter (`ValueImpl.regular(value, counter)`, StyleParser.java:137), so a
 * different specificity is a different declaration. For plantuml.skin these are
 * wbsDiagram's five (plantuml.skin:350-356), timingDiagram's four
 * (plantuml.skin:479-483) and yamlDiagram/jsonDiagram's two (plantuml.skin:
 * 457-459). Module-level cache: pure in its key (the embedded skin text is a
 * constant), so concurrent callers can only ever store equal values.
 */
const skinLegendCache = new Map<SName, ReadonlyMap<string, string>>();

function skinLegendDeclarations(styleName: SName): ReadonlyMap<string, string> {
  const cached = skinLegendCache.get(styleName);
  if (cached !== undefined) return cached;
  const skin = loadSkin(DEFAULT_SKIN);
  const legend = StyleQueries.DOCUMENT.add('legend'); // EntityImageLegend.java:50-51
  const scoped = skin.getMergedStyle(legend.add(styleName));
  const base = skin.getMergedStyle(legend);
  const declarations = new Map<string, string>();
  for (const name of PNAMES) {
    if (scoped === undefined || !scoped.hasValue(name)) continue;
    const value = scoped.value(name);
    if (base?.hasValue(name) === true && base.value(name).getSpecificity().compareTo(value.getSpecificity()) === 0)
      continue;
    const text = value.asString();
    if (text !== null) declarations.set(name.toLowerCase(), text);
  }
  skinLegendCache.set(styleName, declarations);
  return declarations;
}

/**
 * cdd4-T7b: the skinparam / `<style>` declarations as ordered runs. A whole
 * `PreprocessorResult` yields its declaration order (`style-skinparam-
 * segments.ts`: a later skinparam beats an earlier `<style>`, as upstream's
 * single style store does); a bare skinparam map is the two-stage order --
 * every skinparam, then `styleMap`.
 */
function segmentsOf(
  declarations: ReadonlyMap<string, string> | StyleSkinparamSource,
  styleMap: StyleMap,
): readonly StyleSkinparamSegment[] {
  // stdd T5a: a `skin <name>` sheet is the document's base style (`TitledDiagram.java:161`), so its
  // `title`/`header`/`legend` blocks and its `root` reach the chrome first, before the document's own
  // skinparams and `<style>` runs (sumiri-68: `skin debug`'s `title { FontSize 24 }`, root `RoundCorner 15`).
  if ('styles' in declarations) {
    const skin = skinRunsOf(declarations).map((map): StyleSkinparamSegment => ({ kind: 'style', styleMap: map }));
    return [...skin, ...styleSkinparamSegments(declarations)];
  }
  return [
    { kind: 'skinparam', entries: declarations },
    { kind: 'style', styleMap },
  ];
}

/** One run onto one element's style: skinparams (root `DefaultFontName`
 *  first), or `<style>` selectors. */
function applySegment(
  element: AnnotationElement,
  style: AnnotationBoxStyle,
  segment: StyleSkinparamSegment,
  documentBackgroundHex: string,
  styleName: SName | undefined,
): void {
  if (segment.kind === 'style') {
    applyStyleOverrides(element, style, segment.styleMap, documentBackgroundHex, styleName);
    return;
  }
  const defaultFontName = segment.entries.get('defaultfontname');
  if (defaultFontName !== undefined) style.fontFamily = defaultFontName.trim();
  // The other two `SName.root` conversions a document part reads (`FromSkinparamToStyle.java`, `hyperlinkColor` and
  // `HyperlinkUnderline`, whose `false` is a thickness of 0).
  const linkColor = segment.entries.get('hyperlinkcolor');
  if (linkColor !== undefined) style.hyperlinkColor = expandGrayShorthand(linkColor.trim());
  const linkUnderline = segment.entries.get('hyperlinkunderline');
  if (linkUnderline?.trim().toLowerCase() === 'false') style.hyperlinkUnderlineThickness = 0;
  // A part is drawn on the document's graphic, whose option holds the target (`TextBlockExporter.java:400, 516-522`).
  const linkTarget = segment.entries.get('svglinktarget');
  if (linkTarget !== undefined) style.linkTarget = linkTarget.trim();
  applySkinparamOverrides(element, style, segment.entries, documentBackgroundHex);
}

/** `Theme.styleOverrides`'s plain-object form as the `StyleMap` the override
 *  resolver takes. `undefined` in, `undefined` out — themes without a
 *  `document { … }` block cost nothing. */
function toStyleMap(overrides: Record<string, Record<string, string>> | undefined): StyleMap | undefined {
  if (overrides === undefined) return undefined;
  const map: StyleMap = new Map();
  for (const [selector, decls] of Object.entries(overrides)) {
    map.set(selector, new Map(Object.entries(decls)));
  }
  return map;
}
