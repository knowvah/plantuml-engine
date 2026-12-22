import { buildBlockUml, configuredBlocksOf, isBlockEmpty, readBlockUmls } from './core/BlockUmlBuilder.js';
import { withRemoteImages } from './core/remote-image-prefetch.js';
import { inlineRemoteImageLines } from './core/remote-image-store.js';
import type { BlockUml, BlockUmlOk, ConfiguredBlock } from './core/BlockUmlBuilder.js';
import { registry, type AssembledSvg, type DiagramPlugin } from './core/dispatcher.js';
import { commandCutsOf } from './core/style-command.js';
import { buildTheme } from './core/build-theme.js';
import { callerConfigOf } from './core/theme-config.js';
import { laterPage, laterPageStarts } from './core/later-pages.js';
import { firstPageOf } from './core/preprocessor-first-page.js';
import { applyChrome, isEmpty as isAnnotationsEmpty } from './core/annotations/index.js';
import { applyExportedChrome } from './core/annotations/chrome-export.js';
import type { DiagramAnnotations } from './core/annotations/index.js';
import { resolveAnnotationStyles } from './core/annotations/style.js';
import { unwrapKlimtSvg } from './diagrams/description/renderer.js';
import { applyActivityChrome, applyActivityScale } from './diagrams/activity/layout/document-margin.js';
import { registerNestedDiagramRenderers } from './diagrams/class/class-nested-diagram-renderer.js';
import { registerPlugins } from './registered-plugins.js';
import type { Theme } from './core/theme.js';
import type { StyleMap } from './core/skinparam.js';
import type { StringMeasurer } from './core/measurer.js';
import type { DiagramType, UmlSource } from './core/block-extractor.js';
import { umlSourceOfBlock } from './core/uml-source-of-block.js';
import { blockIncludeStores, prepareIncludeStore, type StoreOf } from './core/include-resolver.js';
import { surfaceSpriteWarnings, type SpriteRegistry } from './core/sprite-commands.js';
import type { PreprocessOptions, PreprocessorResult } from './core/preprocessor.js';
import { inheritingRenderFn, takePendingPrevious, withPrevious } from './core/nested-previous.js';
import {
  blockErrorSvg,
  emptySvg,
  errorSvg,
  noValidStartSvg,
  preprocessorErrorSvg,
} from './core/error/error-diagrams.js';
import { astOf } from './core/resolved-ast.js';
import { parseOptionsOf, resolveMeasurer, type RenderOptions } from './core/render-options.js';
import {
  injectedSeamsOf,
  isJarCompatibleStyleInput,
  sourceDescriptionOf,
  nestedRenderOptions,
} from './core/internal-render-options.js';
import { SOURCE_BLOCK_DESCRIPTION } from './core/tim/ReadLineReader.js';
import { layoutServices, layoutServicesSync } from './core/elk/layout-services.js';
import type { LayoutServices } from './core/elk/elk-backend.js';
import { assembleSvg, seedOfUmlSource } from './core/assemble-svg.js';
import { applyIdPrefix, computeIdPrefix } from './core/svg-id-prefix.js';
import { OptionKey } from './core/tim/EaterOption.js';
import { withAllowJavascriptInLink } from './core/security/SecurityUtils.js';

// A5/T4: `RenderOptions` and `assembleSvg` moved out of this file (which sits
// at the repo's 500-line hook cap) but stay exported HERE -- `package.json`'s
// "exports" map has a single "." entry, so this file is the only surface a
// consumer of the built library can reach. Same shape as `buildTheme`'s
// earlier move to `core/build-theme.ts`.
export type { RenderOptions } from './core/render-options.js';
export type { ImageProvider, ImageFetchResult } from './core/image-provider.js';
export { assembleSvg } from './core/assemble-svg.js';
export { loadElk, type ElkBackend } from './core/elk/load-elk.js';

// Re-exported so downstream stdlib packages (SI5b `@knowvah/plantuml-stdlib*`, plans/si5b-stdlib/decisions.md
// D2) can build an `options.includeStore` carrying vendored bundles. Required here specifically:
// `package.json`'s "exports" map has a single "." entry (no subpath exports), so this file is the only
// reachable surface for a consumer of the built library — hence si8's registry and warm-up are published
// here too, not just from their modules.
export { stdlibStore, withStdlib } from './core/tim/StdlibStore.js';
export type { BundleData, StdlibStore } from './core/tim/StdlibStore.js';
// #180: themes core may not ship under MIT live in opt-in packages the host registers the same way
// (plans/themes-opt-in-packages/decisions.md D1).
export { themeStore, withThemes } from './core/tim/ThemeStore.js';
export type { PackagedTheme, ThemePackage, ThemeStore } from './core/tim/ThemeStore.js';
export type { ThemeOverride } from './core/theme.js';
export { stdlibRegistry, StdlibChunkLoadError, type StdlibRegistry } from './core/tim/StdlibRegistry.js';
export {
  prepareIncludeStore,
  CspIncludeError,
  CorsIncludeError,
  IncludeResolveError,
  CircularIncludeError,
  StdlibNotBundledError,
  type IncludeWarmupOptions,
} from './core/include-resolver.js';
// Upstream's SecurityProfile, as `RenderOptions.securityProfile` (README, "Security").
export { SecurityProfile } from './core/security/SecurityProfile.js';
// SI11a per-RESOURCE fetch (vs. si8's per-BUNDLE chunk above); see StdlibRemote.ts's doc comment. si11b's
// `spriteSplitStdlib` is one level finer again: a bootstrap diagram pays for the sprites it names, not the 1.06 MB bundle holding all 2,078 of them.
export {
  remoteStdlib,
  StdlibResourceFetchError,
  type StdlibRemoteManifest,
  type RemoteBundle,
} from './core/tim/StdlibRemote.js';
export { spriteSplitStdlib, SpriteNotBundledError, type SpriteSplitManifest } from './core/sprite-split-stdlib.js';
// ADR-2 (plans/s1l-tail-fix/decisions.md): the sync-fillable asset seam F4-a/F4-b both consume via options.assetStore.
export { combineAssetStores, type AssetPayload, type AssetStore } from './core/asset-store.js';

// Upstream's factory order (`PSystemBuilder.java:133-200`); the registrations,
// their order rationale and each one's Java line live in `registered-plugins.ts`.
registerPlugins(registry);

/** The engines whose `newpage` is `CommandNewpage`: a fresh diagram, which keeps none of the declarations before it. */
const FRESH_PAGE_PLUGINS: ReadonlySet<string> = new Set(['description', 'class']);

/**
 * Structural annotations getter (decisions.md D3). `ast` is `unknown` here
 * -- the registry erases each plugin's own AST type param -- but it is
 * always THIS pipeline's own trusted `plugin.parse()` output, never
 * external input, so a structural `in` narrowing is the right tool, not a
 * validation boundary (see `security.md`: boundary validation applies to
 * data crossing INTO the process, not between our own typed stages).
 *
 * Every engine's AST carries `annotations?: DiagramAnnotations`, and reading the
 * field generically gives json/dot their caption/legend/header/footer chrome for
 * free while leaving their bespoke title bands untouched.
 */
function annotationsOf(ast: unknown): DiagramAnnotations | undefined {
  if (typeof ast !== 'object' || ast === null) return undefined;
  if ('annotations' in ast) {
    const value = (ast as { annotations?: DiagramAnnotations }).annotations;
    if (value !== undefined) return value;
  }
  return undefined;
}

/**
 * T7 -- apply annotation chrome (decisions.md D1-D9) between `plugin.render`
 * and `assembleSvg`. Skips entirely -- returning `fragment` unchanged, so
 * D5 byte-stability holds for every annotation-free diagram -- when the AST
 * carries no (or empty) annotations.
 *
 * `RenderFragment` producers (every engine but description) go straight
 * through the shared `applyChrome`. The description (klimt) engine always
 * returns a `CompleteSvg` (D2's escape hatch -- klimt has no
 * fragment-without-document emission mode, see `unwrapKlimtSvg`'s doc
 * comment); its `completeSvg` is unwrapped into a `RenderFragment`, run
 * through the SAME `applyChrome`, and reassembled via the SAME
 * `assembleSvg` every other engine uses -- no third chrome implementation.
 * Any OTHER `CompleteSvg` producer (a renderer's own inline error document) is
 * left untouched: chrome has no sensible placement on a diagnostic box with no
 * diagram context.
 */
/** The diagram's own `SpriteRegistry`, read off the AST exactly as
 *  `core/sprite-registry.ts#surfaceSpriteWarnings` reads it (`'sprites' in
 *  ast`) — every engine that parses `sprite` commands stores it there, and
 *  an engine that does not simply has none. */
function spritesOf(ast: unknown): SpriteRegistry | undefined {
  if (typeof ast !== 'object' || ast === null || !('sprites' in ast)) return undefined;
  return (ast as { sprites?: SpriteRegistry }).sprites;
}

function applyAnnotationChrome(
  fragment: AssembledSvg,
  ast: unknown,
  theme: Theme,
  styleMap: StyleMap,
  preprocessed: PreprocessorResult,
  measurer: StringMeasurer,
  pluginType: DiagramType,
): AssembledSvg {
  const annotations = annotationsOf(ast);
  if (annotations === undefined || isAnnotationsEmpty(annotations)) return applyActivityScale(fragment, { ast, theme });

  const styles = resolveAnnotationStyles(theme, preprocessed, styleMap);
  // cdd-T28 (decision journal row 103): chrome text is real creole now, so a `<$sprite>`/`<img:…>` in a
  // title/legend/header/footer/caption has to resolve against the diagram's OWN sprite registry -- the same
  // `ast.sprites` field `sprite-registry.ts#surfaceSpriteWarnings` reads off every engine's AST (see `spritesOf`).
  // Without it the atom measures 0 wide and `UEmpty`'s `width == 0` guard rejects the resulting empty cell
  // (`sequence/nereka-67-deco609`).
  const sprites = spritesOf(ast);

  if (!('completeSvg' in fragment)) {
    // T3j (journal row 36): activity's document margin (`same(10)`) is
    // symmetric, unlike class's `(0,5,5,0)` -- its own near corner moves
    // too, so it needs a dedicated shift+pad composition, not just the pad
    // below. See `document-margin.ts#applyActivityChrome`'s own doc comment.
    if (fragment.diagramType === 'ACTIVITY' && fragment.preChromeWidth !== undefined) {
      return applyActivityChrome(fragment, annotations, styles, measurer, { ast, theme, sprites });
    }
    // lgm-T1a: `UgDiagram#getExporter`'s order -- chrome around the producer's
    // margin-less block, the document margin (and `ensureVisible`) after --
    // is `applyExportedChrome`'s, for class (G2 N46) and sequence alike. A
    // fragment that declares no such block is chromed as handed over.
    return applyExportedChrome(fragment, annotations, styles, measurer, sprites);
  }

  if (pluginType !== 'description') return fragment;

  const unwrapped = unwrapKlimtSvg(fragment.completeSvg, theme.colors.background);
  // #lizard forgives -- pre-existing violation (23 NLOC/7 PARAM vs. this
  // repo's 30/5 caps; 7 params, not NLOC, is the actual trip -- unrelated
  // to skin-reddress-variants, just no longer shielded by file size.
  return { completeSvg: assembleSvg(applyChrome(unwrapped, annotations, styles, measurer, sprites)) };
}

/**
 * Everything one diagram block's pages need in order to be chromed and
 * assembled. Grouped so {@link assemblePages} stays inside this repo's
 * parameter budget -- `applyAnnotationChrome` already spends seven.
 */
interface PageContext {
  readonly plugin: DiagramPlugin;
  readonly theme: Theme;
  readonly styleMap: StyleMap;
  readonly preprocessed: PreprocessorResult;
  readonly measurer: StringMeasurer;
  /** The diagram's `UmlSource#seed()` -- every `<linearGradient>`/`<filter>`
   *  id in the assembled document is minted from it (`svg-defs.ts
   *  #applySeededDefIds`, `SvgGraphics.java:160-162`). */
  readonly seed: bigint;
  /** The pages after the first, each with its own theme (`later-pages.ts`); empty where they share this one's. */
  readonly laterPages: readonly Pick<PageContext, 'theme' | 'styleMap' | 'preprocessed'>[];
}

function assembleOnePage(ctx: PageContext, fragment: AssembledSvg, ast: unknown): string {
  const chromed = applyAnnotationChrome(
    fragment,
    ast,
    ctx.theme,
    ctx.styleMap,
    ctx.preprocessed,
    ctx.measurer,
    ctx.plugin.type,
  );
  const idPrefix = computeIdPrefix(ctx.preprocessed.options?.get(OptionKey.SVG_ID_PREFIX), ctx.seed);
  return applyIdPrefix(assembleSvg(chromed, ctx.seed), idPrefix);
}

/**
 * Every image this one geometry produces, in page order.
 *
 * Upstream's exporter loops `for (int num = 0; num < getNbPages(); num++)`
 * and calls `getTextBlock(num, …)`; `TitledDiagram#addChrome(index, …)` then
 * substitutes the page's own title for `index > 0`. Both halves are here.
 *
 * An engine that declares no `getNbPages` -- every engine but sequence --
 * takes the single-page path, which is byte-for-byte what this function did
 * before pagination existed: `plugin.render(geo, theme)` and the diagram's
 * own AST.
 */
function assemblePagesUnscoped(ctx: PageContext, geo: unknown, ast: unknown): string[] {
  const { plugin } = ctx;
  const count = plugin.getNbPages?.(geo) ?? 1;
  if (count <= 1 || plugin.renderPage === undefined)
    return [assembleOnePage(ctx, plugin.render(geo, ctx.theme, ctx.measurer), ast)];

  const pages: string[] = [];
  for (let index = 0; index < count; index++) {
    const page = { ...ctx, ...ctx.laterPages[index - 1] };
    const fragment = plugin.renderPage(geo, page.theme, index, ctx.measurer);
    pages.push(assembleOnePage(page, fragment, plugin.pageAst?.(ast, index) ?? ast));
  }
  return pages;
}

/** {@link assemblePagesUnscoped} with the caller's `allowJavascriptInLink`
 *  installed for the (synchronous) emission -- `svg.ts#linkWrap` reads it. */
function assemblePages(ctx: PageContext, geo: unknown, ast: unknown, options?: RenderOptions): string[] {
  return withAllowJavascriptInLink(options?.allowJavascriptInLink === true, () => assemblePagesUnscoped(ctx, geo, ast));
}

/** {@link prepareBlock}'s result: the page context every page of the block
 *  shares, plus the AST that {@link prepareBlock}'s caller feeds to layout. */
interface PreparedBlock {
  readonly ctx: PageContext;
  readonly ast: unknown;
}

/**
 * The prepare sequence shared by {@link renderPagesSync} and
 * {@link renderBlockPages} before they diverge on sync-vs-async layout and
 * error wrapping: resolve its diagram plugin (the parse happens HERE: upstream
 * picks a factory by attempting the parse, and D0 forbids a second parse
 * path; a failing `skin` line cuts it, unwind2-S8, and so does a failing `<style>` sheet, smc T1b), build the theme from the
 * plugin's `styleInput` when jar-compatible (unwind-U1, D9), resolve its measurer, extract its AST (or throw the block's
 * `DiagramRefusal`), and surface any sprite/parse warnings. Neither caller's
 * try/catch nor sync-vs-async `layout` call belongs here.
 */
function prepareBlock(block: BlockUmlOk, source: UmlSource, options: RenderOptions | undefined): PreparedBlock {
  const previous = takePendingPrevious();
  // Served remote images (`options.assetStore`, `remote-image:<url>`) become the data URIs creole decodes; see `remote-image-store.ts`.
  const umlSource = { ...source, lines: inlineRemoteImageLines(source.lines, options?.assetStore) };
  const cuts = commandCutsOf(block.preprocessed, umlSource);
  const resolution = registry.resolve(umlSource, parseOptionsOf(options), cuts, isBlockEmpty(block));
  const plugin = resolution.plugin;
  // sdd3-T8h: a nested `{{ }}` diagram starts from the enclosing diagram's skinparams (`nested-previous.ts`).
  // D9 (lad Amendment 1): `styleInput` is the jar-compatible normalisation, applied only when conformance asks for it.
  // ddd-T5a, csq T2: description's and class's `newpage` is a fresh diagram (`CommandNewpage.java:68-73`); sequence's is a page break.
  const ownPreprocessed = FRESH_PAGE_PLUGINS.has(plugin.type) ? firstPageOf(block.preprocessed) : block.preprocessed;
  const styled = isJarCompatibleStyleInput(options) ? plugin.styleInput?.(ownPreprocessed, umlSource) : undefined;
  const preprocessed = withPrevious(styled ?? ownPreprocessed, previous);
  const { theme, styleMap } = buildTheme(preprocessed, options, plugin.type);
  const measurer = resolveMeasurer(plugin.type, options);
  const ast = astOf(resolution);
  const laterPages = laterPageStarts(ast).map((start) => {
    const page = withPrevious(laterPage(block.preprocessed, start), previous); // `getPrevious()`, `CommandNewpage.java:85-86`
    return { preprocessed: page, ...buildTheme(page, options, plugin.type) };
  });
  surfaceSpriteWarnings(ast, options?.onWarning);
  // CDD T27FU/B7FU-R2: (re-)registers the class-body AND chrome `{{ }}`-embed renderers with THIS call's own
  // `options` -- a nested diagram measures text through the SAME bounder as its enclosing one (upstream's nested
  // `Diagram#exportDiagram` shares the enclosing `FileFormatOption`), not a fixed default. See
  // `class-nested-diagram-renderer.ts`'s doc comment for why this cannot be a plain import instead.
  // sdd3-T8h: and hands THIS diagram's skinparams (inherited ones included, as `skinParam.values()` holds them,
  // `EmbeddedDiagram.java:91`) to the diagram each `{{ }}` renders. The nested source is preprocessed, as the
  // constructor's `BlockUml` runs `TimLoader` (`EmbeddedDiagram.java:89-103`, `BlockUml.java:149-160`), and its
  // lines are labelled "block", as `EmbeddedDiagram.from` -> `BlockUml.convert` labels them (`BlockUml.java:119-127`).
  const nestedOptions = nestedRenderOptions(options, SOURCE_BLOCK_DESCRIPTION);
  registerNestedDiagramRenderers(
    inheritingRenderFn(preprocessed.skinparam, (nested) => renderSync(nested, nestedOptions)),
  );
  return {
    ctx: { plugin, theme, styleMap, preprocessed, measurer, seed: seedOfUmlSource(umlSource), laterPages },
    ast,
  };
}

/**
 * Every PAGE of the FIRST diagram in `source`, in page order.
 *
 * Distinct from {@link renderAll}, which returns one SVG per `@startuml`
 * BLOCK. This returns one SVG per page of one block, which is what the jar
 * writes as `f.svg`, `f_001.svg`, `f_002.svg`, … Only `newpage` in a sequence
 * diagram produces more than one today (`plans/sequence-newpage-pagination`);
 * every other engine returns a one-element array, and so does any error path.
 * A source with no closed `@start…@end` block returns the no-valid-start image (`SourceStringReader.java:174-177`),
 * as do {@link render} and {@link renderPages}; {@link renderAll} returns `[]` for it.
 *
 * {@link renderSync} is this function's first element.
 */
export function renderPagesSync(source: string, options?: RenderOptions): string[] {
  try {
    const config = callerConfigOf(options);
    // renderSync cannot fetch. With no store there is nothing to resolve an
    // !include against, so say so here rather than let the interpreter raise a
    // per-path IncludeNotFoundError the caller cannot act on. With a store, the
    // interpreter resolves includes exactly as render() does.
    if (options?.includeStore === undefined && /^!include\s/m.test(source)) {
      throw new Error(
        '!include directives are not supported in renderSync without options.includeStore — ' +
          'use render(), or prefetch the includes and pass options.includeStore',
      );
    }
    const seams = { config, includeStore: options?.includeStore, sourceDescription: sourceDescriptionOf(options) };
    const block = firstBlockOf(source, options, seams);
    return typeof block === 'string' ? [block] : renderBlockPagesSync(block, options);
  } catch (err) {
    return [errorSvg(source, err, options)];
  }
}

function withPageThemes(services: LayoutServices, ctx: PageContext): LayoutServices {
  return { ...services, laterPageThemes: ctx.laterPages.map((page) => page.theme) };
}

/** {@link renderBlockPages}, with the sync layout. */
function renderBlockPagesSync(block: BlockUml, options?: RenderOptions): string[] {
  if (!block.ok) return [preprocessorErrorSvg(block.failure, options)];
  if (isBlockEmpty(block) && registry.isEmptyDescription(umlSourceOfBlock(block))) return [emptySvg(block, options)];

  try {
    const { ctx, ast } = prepareBlock(block, umlSourceOfBlock(block), options);
    if (!('layoutSync' in ctx.plugin))
      throw new Error('renderSync() is not supported for this diagram type — use render()');

    const geo = ctx.plugin.layoutSync(
      ast,
      ctx.theme,
      ctx.measurer,
      withPageThemes(layoutServicesSync(ctx.plugin, ast, options, ctx.preprocessed), ctx),
    );
    return assemblePages(ctx, geo, ast, options);
  } catch (err) {
    return [blockErrorSvg(block, err, options)];
  }
}

/** Page 1 of the first diagram in `source` — see {@link renderPagesSync} for
 *  the rest of a `newpage`-paginated sequence diagram, and {@link renderAll}
 *  for the other `@startuml` blocks. */
export function renderSync(source: string, options?: RenderOptions): string {
  // Non-empty on every path, error paths included.
  return renderPagesSync(source, options)[0]!;
}

/** Page 1 of the first diagram in `source`, its `!include`s fetched: the async
 *  {@link renderSync}. No closed block draws the no-valid-start image. */
export async function render(source: string, options?: RenderOptions): Promise<string> {
  try {
    // Code review: prepareIncludeStore walks the WHOLE source, lines outside any block too, before readBlockUmls,
    // so `!include nosuch.puml` + `hello there` draws a "Failed to fetch" error page; the jar's string API draws
    // the no-valid-start image (blocks=0, measured 2026-12-15). D2's raw-split gap. Revisit if that gap is ported.
    const config = callerConfigOf(options);
    const includeStore = await prepareIncludeStore(source, options);
    const block = firstBlockOf(source, options, { config, includeStore });
    return typeof block === 'string' ? block : await renderBlock(block, options);
  } catch (err) {
    return errorSvg(source, err, options);
  }
}

/**
 * Every PAGE of the FIRST diagram in `source` — the async sibling of
 * {@link renderPagesSync}, and the one to use when the source has
 * `!include` directives to fetch.
 */
export async function renderPages(source: string, options?: RenderOptions): Promise<string[]> {
  try {
    const config = callerConfigOf(options);
    const includeStore = await prepareIncludeStore(source, options);
    const block = firstBlockOf(source, options, { config, includeStore });
    return typeof block === 'string' ? [block] : await renderBlockPages(block, options);
  } catch (err) {
    return [errorSvg(source, err, options)];
  }
}

/**
 * Every `@startuml` BLOCK in `source`, rendered independently.
 *
 * {@link prepareIncludeStore} walks whatever text it is given for
 * `!include`s and rejects the whole call on the FIRST one that fails.
 * `render()`/`renderPages()` call it once on the WHOLE document, which is
 * fine there because they only ever consume the first block — but doing the
 * same here would let one block's bad include discard every block's output.
 * Scoping the prefetch to each block's OWN raw text (via {@link rawBlocksOf},
 * before that block is preprocessed) keeps a bad include local to its own
 * page: sibling blocks whose includes resolve still render normally.
 * A source with no closed block returns `[]`: no upstream every-block API draws the no-valid-start image.
 */
export async function renderAll(source: string, options?: RenderOptions): Promise<string[]> {
  // This outer catch is for a document-level failure, before any block exists to attribute it to (a non-string
  // `source`): `renderRawBlock` catches its own block's.
  try {
    const blocks = configuredBlocksOf(source, () => callerConfigOf(options));
    if (blocks.length === 0) callerConfigOf(options); // no block reports what is refused
    const storeOf = blockIncludeStores(options);
    return await Promise.all(blocks.map((block) => renderRawBlock(block, storeOf, options)));
  } catch (err) {
    return [errorSvg(source, err, options)];
  }
}

/** The first block of `source`, or (an SVG string) the string API's no-valid-start image when no block closed:
 *  `if (blocks.size() == 0) noValidStartFound(...)` (`SourceStringReader.java:174-177`). */
function firstBlockOf(source: string, options: RenderOptions | undefined, seams: PreprocessOptions): BlockUml | string {
  const read = readBlockUmls(source, {
    filename: options?.filename,
    ...injectedSeamsOf(options),
    ...seams,
  });
  return read.blocks[0] ?? noValidStartSvg(read.unclosedDiagramType, options);
}

/** The includes and an error page are read off the block as written, as in {@link render}: without a theme's lines. */
async function renderRawBlock(block: ConfiguredBlock, storeOf: StoreOf, options?: RenderOptions): Promise<string> {
  const text = block.written.lines.map((s) => s.getString()).join('\n');
  try {
    const configured = block.configured();
    const includeStore = await storeOf(text);
    return await renderBlock(buildBlockUml(configured, { includeStore, ...injectedSeamsOf(options) }), options);
  } catch (err) {
    return errorSvg(text, err, options);
  }
}

/**
 * One block, end to end. Every block carries its OWN theme now: `!theme`,
 * `skinparam` and `<style>` live inside the `@start...@end` pair, and upstream
 * scopes them to it (each `BlockUml` runs its own `TimLoader`).
 */
async function renderBlock(block: BlockUml, options?: RenderOptions): Promise<string> {
  // Non-empty on every path, error paths included.
  return (await renderBlockPages(block, options))[0]!;
}

/** {@link renderBlock}, but every page — see {@link renderPagesSync} for what
 *  a "page" is and why only the sequence engine produces more than one. */
async function renderBlockPages(block: BlockUml, options?: RenderOptions): Promise<string[]> {
  if (!block.ok) return [preprocessorErrorSvg(block.failure, options)];
  if (isBlockEmpty(block) && registry.isEmptyDescription(umlSourceOfBlock(block))) return [emptySvg(block, options)];

  const umlSource = umlSourceOfBlock(block);
  try {
    // The only await of the remote-image path: the sync pipeline below just reads the store it returns.
    const withImages = await withRemoteImages(umlSource.lines.join('\n'), options);
    const { ctx, ast } = prepareBlock(block, umlSource, withImages);
    const geo =
      'layoutSync' in ctx.plugin
        ? ctx.plugin.layoutSync(
            ast,
            ctx.theme,
            ctx.measurer,
            withPageThemes(await layoutServices(ctx.plugin, ast, withImages, ctx.preprocessed), ctx),
          )
        : await ctx.plugin.layout(ast, ctx.theme, ctx.measurer);
    return assemblePages(ctx, geo, ast, withImages);
  } catch (err) {
    return [blockErrorSvg(block, err, options)];
  }
}
