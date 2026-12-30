/**
 * The shared warning channel and banner of the engines that draw one
 * (activity, sequence), lifted out of `diagrams/activity/activity-warnings.ts`
 * (sdd2-T7e) so a second engine does not copy it.
 *
 * Upstream collects warnings on the diagram (`TitledDiagram#addWarning` ->
 * `getPragma().addWarning`, TitledDiagram.java:321-323) and reads them back
 * as `join(getPreprocessingArtifact().getWarnings(), getPragma()
 * .getWarnings())`, a `LinkedHashSet` (TitledDiagram.java:326-334).
 * `DiagramChromeFactory.create` draws them FIRST, as a banner stacked above
 * the raw text block, before mainframe/legend/title/caption/header/footer
 * (DiagramChromeFactory.java:124-135); `TextBlockExporter`'s document margin
 * then wraps the decorated whole.
 *
 * `CommandSkinParam#executeArg`'s deprecation warnings (CommandSkinParam
 * .java:94-107) are rebuilt from the collected skinparam map
 * ({@link skinParamWarnings}) because the preprocessor hoists `skinparam`
 * lines out of the block before the parser sees it (line form only); they come ahead of the
 * command warnings (upstream's order is source order, so a `skinparam`
 * written AFTER a warning command is the one case this reorders).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/TitledDiagram.java:321-334
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/DiagramChromeFactory.java:124-135,176-200
 */
import type { PreprocessorResult } from './preprocessor.js';
import type { RenderFragment } from './dispatcher.js';
import type { DocumentMargin } from './document-margin.js';
import { WarningBannerBlock } from './annotations/WarningBannerBlock.js';
import type { DrawnBlock } from './annotations/chrome.js';
import type { StringBounder } from './klimt/font/StringBounder.js';
import { shiftedFold, shiftFragmentBody } from './annotations/coord-shift.js';
import { muteColorMapper } from './klimt/color/ColorMapper.js';
import { UGraphicHandwritten } from './klimt/drawing/hand/UGraphicHandwritten.js';
import { renderDrawableToFragment, type RenderDrawableToFragmentOptions } from './klimt/document-shell-fragment.js';
import type { UGraphic } from './klimt/UGraphic.js';
import { UTranslate } from './klimt/UTranslate.js';
import type { StringMeasurer } from './measurer.js';
import { withDeferredFormat } from './svg-format.js';
import { Warning } from './warning/Warning.js';

/** `SvgGraphics#ensureVisible`'s `+ 1` before the `(int)` truncation
 *  (`SvgGraphics.java:129-135`). */
const SVG_CANVAS_CEIL = 1;

/**
 * The warning `CommandSkinParam#executeArg` adds for one `skinparam <name>
 * <value>` line, or `undefined` (names compared `equalsIgnoreCase`). The texts
 * name the value as written (`VALUE`, `([^{}]*)` on the trimmed line). The
 * `padding` warning is commented out upstream (java:106-107): it warns no more.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandSkinParam.java:94-107
 */
export function skinParamWarning(name: string, value: string): Warning | undefined {
  const lower = name.toLowerCase();
  if (lower === 'handwritten')
    return new Warning(`'skinparam handwritten' is deprecated: write '!option handwritten ${value}' instead`);
  if (lower === 'participantpadding')
    return new Warning(
      "'skinparam ParticipantPadding' is ignored: use a style instead",
      '<style>',
      'participant {',
      `  Padding ${value}`,
      '}',
      '</style>',
    );
  return undefined;
}

/** `LinkedHashSet<Warning>#add`: append unless an equal warning is present. */
export function addUniqueWarning(into: Warning[], warning: Warning): void {
  if (!into.some((w) => w.equals(warning))) into.push(warning);
}

/** What {@link skinParamWarnings} reads: the collected map, its assignments
 *  when the collector located each form, and the preprocessor's own warnings. */
export type SkinparamWarningSource = Pick<PreprocessorResult, 'skinparam' | 'skinparamAssignments'> &
  Partial<Pick<PreprocessorResult, 'warnings'>>;

/** The `[name, value]` LINE-form assignments upstream warns on, in
 *  assignment order. A hand-built source without `skinparamAssignments`
 *  (or a bare map) has no recorded form: every map entry counts, as before. */
function lineFormEntries(
  source: SkinparamWarningSource | ReadonlyMap<string, string> | undefined,
): Iterable<readonly [string, string]> {
  if (source === undefined) return [];
  if (source instanceof Map) return source.entries();
  const { skinparam, skinparamAssignments } = source as SkinparamWarningSource;
  if (skinparamAssignments === undefined) return skinparam?.entries() ?? [];
  return skinparamAssignments.filter((a) => a.form !== 'block').map((a) => [a.key, a.value] as const);
}

/**
 * `CommandSkinParam#executeArg`'s warnings, for the LINE-form assignments
 * only (`skinparam handwritten true`), assignment order, de-duplicated by
 * value (`LinkedHashSet`): the texts carry the value, so two values warn twice.
 * An entry of `skinparam [name] {` is `CommandSkinParamMultilines`, which
 * delegates to `SkinLoader` and never warns
 * (CommandSkinParamMultilines.java:90-102); the parameter still applies, via
 * the merged map.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandSkinParam.java:94-107
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/command/CommandSkinParamMultilines.java:90-102
 */
export function skinParamWarnings(source: SkinparamWarningSource | ReadonlyMap<string, string> | undefined): Warning[] {
  const warnings: Warning[] = [];
  // `TitledDiagram#getWarnings` joins the preprocessing artifact's warnings (`!option`, a variable declared
  // without '$') ahead of the pragma's, where the commands add theirs (TitledDiagram.java:326-334).
  if (source !== undefined && !(source instanceof Map))
    for (const w of (source as SkinparamWarningSource).warnings ?? [])
      addUniqueWarning(warnings, new Warning(...w.message));
  for (const [name, value] of lineFormEntries(source)) {
    const warning = skinParamWarning(name, value);
    if (warning !== undefined) addUniqueWarning(warnings, warning);
  }
  return warnings;
}

/** The de-duplicated union of the given warning lists, in order
 *  (`TitledDiagram#getWarnings`, TitledDiagram.java:326-334). */
export function uniqueWarnings(...lists: readonly (readonly Warning[])[]): readonly Warning[] {
  const result: Warning[] = [];
  for (const list of lists) for (const w of list) addUniqueWarning(result, w);
  return result;
}

/** `Math.floor(raw + near + far + SVG_CANVAS_CEIL)`: a canvas side for a raw
 *  span (`TextBlockExporter.java:310-314` + `SvgGraphics#ensureVisible`). */
function canvasSide(raw: number, near: number, far: number): number {
  return Math.floor(raw + (near + far + SVG_CANVAS_CEIL));
}

/** What a page does to all it draws, the banner included. The fields are the theme's, which a caller may pass. */
export interface BannerLook {
  /** Drawn through `UGraphicHandwritten` ({@link withWarningBanner}). */
  readonly handwritten?: boolean | undefined;
  readonly monochrome?: 'true' | 'reverse' | undefined;
  readonly reverseColor?: string | undefined;
}

/** The banner drawn at the document margin, `minWidth` wide or its own width, and its size. */
function drawnBanner(
  warnings: readonly Warning[],
  minWidth: number,
  page: { readonly margin: DocumentMargin; readonly look: BannerLook },
  options: Pick<RenderDrawableToFragmentOptions, 'measurer' | 'uid'>,
): { readonly body: string; readonly width: number; readonly height: number } {
  const banner = new WarningBannerBlock(warnings);
  let [width, height] = [0, 0];
  const drawable = {
    drawU(ug: UGraphic): void {
      const dim = banner.calculateDimension(ug.getStringBounder());
      [width, height] = [dim.getWidth(), dim.getHeight()];
      const translated = ug.apply(new UTranslate(page.margin.left, page.margin.top));
      const graphic = page.look.handwritten === true ? new UGraphicHandwritten(translated) : translated;
      banner.drawU(graphic, Math.max(width, minWidth));
    },
  };
  const colorMapper = muteColorMapper(page.look);
  const { body } = renderDrawableToFragment(drawable, { width: 0, height: 0, colorMapper, ...options });
  return { body, width, height };
}

/**
 * `DiagramChromeFactory#addWarnings` over a margin-baked fragment: the banner
 * at the raw block's origin (the document margin's `(margin, margin)`,
 * `TextBlockExporter.java:172`), drawn at the stacked block's full width, the
 * diagram body moved down by the banner height. The new raw dims
 * (`preChromeWidth`/`preChromeHeight`) are the stack's, so a chrome pass
 * composes title/legend/... around banner + body, as upstream's decoration
 * order does. `fragment` unchanged when there is no warning. `uid` is the id
 * namespace of the banner's own klimt document (it emits no defs).
 *
 * `look.handwritten` (sdd3-T8f): the banner is part of the decorated block the
 * exporter draws, so a handwritten diagram's banner passes through
 * `UGraphicHandwritten` too: `TextBlockExporter.java:172-175` translates by the
 * margin and THEN wraps (`ug = new UGraphicHandwritten(ug)`), and the banner
 * is drawn inside that wrap (`DiagramChromeFactory.java:128`), so its rect is
 * a jiggled polygon (the golden's `rect[1]` of the four `handwritten true`
 * sequence rows). A caller whose diagram is not drawn through the decorator
 * leaves it out.
 *
 * `look.monochrome` and `look.reverseColor` (#457): one graphic draws the
 * block, with the diagram's muted mapper (`UgDiagram.java:195`,
 * `TitledDiagram.java:294`), so the banner's colours are mapped like the body's.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/TextBlockExporter.java:172-175
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/core/DiagramChromeFactory.java:176-200
 */
export function withWarningBanner(
  fragment: RenderFragment,
  warnings: readonly Warning[],
  measurer: StringMeasurer,
  margin: DocumentMargin,
  uid: string,
  look: BannerLook = {},
): RenderFragment {
  if (warnings.length === 0) return fragment;
  const rawW = fragment.preChromeWidth ?? fragment.width - (margin.left + margin.right + SVG_CANVAS_CEIL);
  const rawH = fragment.preChromeHeight ?? fragment.height - (margin.top + margin.bottom + SVG_CANVAS_CEIL);
  // isw-T2c-scale: drawn into a scaled document, formatted by its scale pass.
  const drawn = withDeferredFormat(fragment.numbersDeferred === true, () =>
    drawnBanner(warnings, rawW, { margin, look }, { measurer, uid }),
  );
  const bannerH = drawn.height;
  const stackW = Math.max(drawn.width, rawW);
  const stackH = bannerH + rawH;
  return {
    ...fragment,
    body: drawn.body + shiftFragmentBody(fragment.body, 0, bannerH),
    ...shiftedFold(fragment, 0, bannerH),
    width: fragment.width - canvasSide(rawW, margin.left, margin.right) + canvasSide(stackW, margin.left, margin.right),
    height:
      fragment.height - canvasSide(rawH, margin.top, margin.bottom) + canvasSide(stackH, margin.top, margin.bottom),
    preChromeWidth: stackW,
    preChromeHeight: stackH,
  };
}

/**
 * A block under its warning banner, as drawing calls: what {@link withWarningBanner} writes into a fragment.
 * The banner is at the block's corner and as wide as the wider of the two; the block is `originalY` below. For
 * the xdot export (ADR-004), which has the diagram as a drawing.
 */
export function warningBannerOver(
  block: DrawnBlock,
  warnings: readonly Warning[],
  stringBounder: StringBounder,
  handwritten: boolean,
): DrawnBlock & { readonly originalY: number } {
  const banner = new WarningBannerBlock(warnings);
  const dim = banner.calculateDimension(stringBounder);
  const width = Math.max(dim.getWidth(), block.width);
  return {
    width,
    height: dim.getHeight() + block.height,
    originalY: dim.getHeight(),
    draw(ug: UGraphic): void {
      banner.drawU(handwritten ? new UGraphicHandwritten(ug) : ug, width);
      block.draw(ug.apply(UTranslate.dy(dim.getHeight())));
    },
  };
}
