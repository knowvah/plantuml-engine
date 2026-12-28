import { buildBlockUml, configuredBlocksOf, isBlockEmpty, readBlockUmls } from './core/BlockUmlBuilder.js';
import { withRemoteImages } from './core/remote-image-prefetch.js';
import { inlineRemoteImageLines } from './core/remote-image-store.js';
import type { BlockUml, BlockUmlOk, ConfiguredBlock } from './core/BlockUmlBuilder.js';
import { registry, type AssembledSvg } from './core/dispatcher.js';
import { applyAnnotationChrome } from './annotation-chrome.js';
import { pagesOf, type BlockOutput, type PageContext } from './core/block-output.js';
import { XDOT_OUTPUT, XDOT_PAGES } from './core/xdot-export/xdot-output.js';
import type { XdotResult } from './core/xdot-export/xdot-result.js';
import { commandCutsOf } from './core/style-command.js';
import { buildTheme } from './core/build-theme.js';
import { callerConfigOf } from './core/theme-config.js';
import { laterPage, laterPageStarts } from './core/later-pages.js';
import { firstPageOf } from './core/preprocessor-first-page.js';
import { registerNestedDiagramRenderers } from './diagrams/class/class-nested-diagram-renderer.js';
import { registerPlugins } from './registered-plugins.js';
import type { UmlSource } from './core/block-extractor.js';
import { umlSourceOfBlock } from './core/uml-source-of-block.js';
import { blockPrefetches, prefetchForRender, type IncludeFailure, type PrefetchOf } from './core/include-resolver.js';
import { surfaceSpriteWarnings } from './core/sprite-commands.js';
import type { PreprocessOptions } from './core/preprocessor.js';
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
// ADR-004: the xdot output, beside each SVG function. `DiagramType` is what an `unsupported` result names.
export type { XdotResult, XdotErrorReason } from './core/xdot-export/xdot-result.js';
export type { DiagramType } from './core/block-extractor.js';

// Upstream's factory order (`PSystemBuilder.java:133-200`); the registrations,
// their order rationale and each one's Java line live in `registered-plugins.ts`.
registerPlugins(registry);

/** The engines whose `newpage` is `CommandNewpage`: a fresh diagram, which keeps none of the declarations before it. */
const FRESH_PAGE_PLUGINS: ReadonlySet<string> = new Set(['description', 'class']);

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
 * Every image this one geometry produces, in page order ({@link pagesOf}).
 *
 * An engine that declares no `getNbPages` -- every engine but sequence and class --
 * takes the single-page path, which is byte-for-byte what this function did
 * before pagination existed: `plugin.render(geo, theme)` and the diagram's
 * own AST.
 */
function assemblePagesUnscoped(ctx: PageContext, geo: unknown, ast: unknown): string[] {
  const { plugin, measurer } = ctx;
  return pagesOf(ctx, geo, ast).map((page) => {
    const { theme } = page.ctx;
    const fragment =
      page.index === undefined
        ? plugin.render(geo, theme, measurer)
        : plugin.renderPage!(geo, theme, page.index, measurer);
    return assembleOnePage(page.ctx, fragment, page.ast);
  });
}

/** {@link assemblePagesUnscoped} with the caller's `allowJavascriptInLink`
 *  installed for the (synchronous) emission -- `svg.ts#linkWrap` reads it. */
function assemblePages(ctx: PageContext, geo: unknown, ast: unknown, options?: RenderOptions): string[] {
  return withAllowJavascriptInLink(options?.allowJavascriptInLink === true, () => assemblePagesUnscoped(ctx, geo, ast));
}

/** The SVG side of the block pipeline: every page of a block, and an error page where there is no diagram. */
const SVG_PAGES: BlockOutput<string[]> = {
  noValidStart: (unclosed, options) => [noValidStartSvg(unclosed.unclosedDiagramType, options)],
  sourceError: (source, err, options) => [errorSvg(source, err, options)],
  includeError: (source, failure, options) => [errorSvg(source, failure.error, options)],
  preprocessorError: (failure, options) => [preprocessorErrorSvg(failure, options)],
  empty: (block, options) => [emptySvg(block, options)],
  refuse: () => undefined,
  drawn: assemblePages,
  blockError: (block, err, options) => [blockErrorSvg(block, err, options)],
};

/** {@link prepareBlock}'s result: the page context every page of the block
 *  shares, plus the AST that {@link prepareBlock}'s caller feeds to layout. */
interface PreparedBlock {
  readonly ctx: PageContext;
  readonly ast: unknown;
}

/**
 * The prepare sequence shared by {@link renderPagesSync} and
 * {@link blockAsync} before they diverge on sync-vs-async layout and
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
  return firstBlockSync(source, options, SVG_PAGES);
}

/** The first block of `source` as `out` makes it, with the sync layout. */
function firstBlockSync<T>(source: string, options: RenderOptions | undefined, out: BlockOutput<T>): T {
  try {
    const config = callerConfigOf(options);
    // renderSync cannot fetch. With no store there is nothing to resolve an
    // !include against, so say so here rather than let the interpreter raise a
    // per-path IncludeNotFoundError the caller cannot act on. With a store, the
    // interpreter resolves includes exactly as render() does.
    const include = options?.includeStore === undefined ? /^!include\s/m.exec(source) : null;
    if (include !== null) {
      const error = new Error(
        '!include directives are not supported in renderSync without options.includeStore — ' +
          'use render(), or prefetch the includes and pass options.includeStore',
      );
      return out.includeError(source, { error, line: source.slice(0, include.index).split('\n').length - 1 }, options);
    }
    const seams = { config, includeStore: options?.includeStore, sourceDescription: sourceDescriptionOf(options) };
    return firstBlockOf(source, options, seams, out, (block) => blockSync(block, options, out));
  } catch (err) {
    return out.sourceError(source, err, options);
  }
}

function withPageThemes(services: LayoutServices, ctx: PageContext): LayoutServices {
  return { ...services, laterPageThemes: ctx.laterPages.map((page) => page.theme) };
}

/** {@link blockAsync}, with the sync layout. */
function blockSync<T>(block: BlockUml, options: RenderOptions | undefined, out: BlockOutput<T>): T {
  if (!block.ok) return out.preprocessorError(block.failure, options);
  if (isBlockEmpty(block) && registry.isEmptyDescription(umlSourceOfBlock(block))) return out.empty(block, options);

  try {
    const { ctx, ast } = prepareBlock(block, umlSourceOfBlock(block), options);
    const refused = out.refuse(ctx.plugin, ast);
    if (refused !== undefined) return refused;
    if (!('layoutSync' in ctx.plugin))
      throw new Error('renderSync() is not supported for this diagram type — use render()');

    const geo = ctx.plugin.layoutSync(
      ast,
      ctx.theme,
      ctx.measurer,
      withPageThemes(layoutServicesSync(ctx.plugin, ast, options, ctx.preprocessed), ctx),
    );
    return out.drawn(ctx, geo, ast, options);
  } catch (err) {
    return out.blockError(block, err, options);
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
  // Non-empty on every path, error paths included.
  return (await renderPages(source, options))[0]!;
}

/**
 * Every PAGE of the FIRST diagram in `source` — the async sibling of
 * {@link renderPagesSync}, and the one to use when the source has
 * `!include` directives to fetch.
 */
export async function renderPages(source: string, options?: RenderOptions): Promise<string[]> {
  return firstBlockAsync(source, options, SVG_PAGES);
}

/** The first block of `source` as `out` makes it, its `!include`s fetched. */
async function firstBlockAsync<T>(source: string, options: RenderOptions | undefined, out: BlockOutput<T>): Promise<T> {
  try {
    // Code review: prepareIncludeStore walks the WHOLE source, lines outside any block too, before readBlockUmls,
    // so `!include nosuch.puml` + `hello there` draws a "Failed to fetch" error page; the jar's string API draws
    // the no-valid-start image (blocks=0, measured 2026-12-15). D2's raw-split gap. Revisit if that gap is ported.
    const config = callerConfigOf(options);
    const fetched = await prefetchForRender(source, options);
    if (!fetched.ok) return out.includeError(source, fetched, options);
    return await firstBlockOf(source, options, { config, includeStore: fetched.store }, out, (block) =>
      blockAsync(block, options, out),
    );
  } catch (err) {
    return out.sourceError(source, err, options);
  }
}

/**
 * The first diagram in `source` as xdot: DOT text with positions and drawing steps, as `dot -Txdot` writes a
 * graph (ADR-004). It takes the options of {@link renderSync} and resolves includes, themes and sprites as it
 * does, and builds no SVG. It never throws for a bad source: the result says what there is.
 */
export function renderXdotSync(source: string, options?: RenderOptions): XdotResult {
  return firstBlockSync(source, options, XDOT_OUTPUT);
}

/** The async {@link renderXdotSync}, its `!include`s fetched: what {@link render} is to {@link renderSync}. */
export async function renderXdot(source: string, options?: RenderOptions): Promise<XdotResult> {
  return firstBlockAsync(source, options, XDOT_OUTPUT);
}

/**
 * Every page of the first diagram in `source` as xdot, in page order: the pages of {@link renderPagesSync}.
 * A diagram that gives no graph is one result. {@link renderXdotSync} is this function's first element.
 */
export function renderXdotPagesSync(source: string, options?: RenderOptions): XdotResult[] {
  return firstBlockSync(source, options, XDOT_PAGES);
}

/** The async {@link renderXdotPagesSync}, its `!include`s fetched: the pages of {@link renderPages}. */
export async function renderXdotPages(source: string, options?: RenderOptions): Promise<XdotResult[]> {
  return firstBlockAsync(source, options, XDOT_PAGES);
}

/**
 * Every `@start…@end` block in `source` as xdot, each on its own: the blocks of {@link renderAll}, in order,
 * with the first page of each. A block that fails is an `error` result and the other blocks are not lost. A
 * source with no closed block returns `[]`.
 */
export async function renderXdotAll(source: string, options?: RenderOptions): Promise<XdotResult[]> {
  return everyBlock(source, options, XDOT_OUTPUT);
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
  // Non-empty on every path, error paths included.
  return (await everyBlock(source, options, SVG_PAGES)).map((pages) => pages[0]!);
}

/** Every block of `source` as `out` makes it, each with its own includes. */
async function everyBlock<T>(source: string, options: RenderOptions | undefined, out: BlockOutput<T>): Promise<T[]> {
  // This outer catch is for a document-level failure, before any block exists to attribute it to (a non-string
  // `source`): `rawBlockAsync` catches its own block's.
  try {
    const blocks = configuredBlocksOf(source, () => callerConfigOf(options));
    if (blocks.length === 0) callerConfigOf(options); // no block reports what is refused
    const prefetchOf = blockPrefetches(options);
    return await Promise.all(blocks.map((block) => rawBlockAsync(block, prefetchOf, options, out)));
  } catch (err) {
    return [out.sourceError(source, err, options)];
  }
}

/** What `run` makes of the first block of `source`, or the string API's no-valid-start image when no block closed:
 *  `if (blocks.size() == 0) noValidStartFound(...)` (`SourceStringReader.java:174-177`). */
function firstBlockOf<T, R extends T | Promise<T>>(
  source: string,
  options: RenderOptions | undefined,
  seams: PreprocessOptions,
  out: BlockOutput<T>,
  run: (block: BlockUml) => R,
): R | T {
  const read = readBlockUmls(source, {
    filename: options?.filename,
    ...injectedSeamsOf(options),
    ...seams,
  });
  const block = read.blocks[0];
  return block === undefined ? out.noValidStart(read, options) : run(block);
}

/**
 * One block of several, end to end. Every block carries its OWN theme: `!theme`, `skinparam` and `<style>` live
 * inside the `@start...@end` pair, and upstream scopes them to it (each `BlockUml` runs its own `TimLoader`).
 * The includes and an error are read off the block as written, as in {@link render}: without a theme's lines.
 */
async function rawBlockAsync<T>(
  block: ConfiguredBlock,
  prefetchOf: PrefetchOf,
  options: RenderOptions | undefined,
  out: BlockOutput<T>,
): Promise<T> {
  const text = block.written.lines.map((s) => s.getString()).join('\n');
  try {
    const configured = block.configured();
    const fetched = await prefetchOf(text);
    if (!fetched.ok) return out.includeError(text, inSourceOf(block, fetched), options);
    const seams = { includeStore: fetched.store, ...injectedSeamsOf(options) };
    return await blockAsync(buildBlockUml(configured, seams), options, out);
  } catch (err) {
    return out.sourceError(text, err, options);
  }
}

/** An include failure of one block, with its line counted in the source that holds the block. */
function inSourceOf(block: ConfiguredBlock, failure: IncludeFailure): IncludeFailure {
  const start = block.written.lines[0]?.getLocation()?.getPosition();
  if (failure.line === undefined || start === undefined) return { error: failure.error };
  return { error: failure.error, line: start + failure.line };
}

/** One block as `out` makes it: prepared and laid out once, whatever the output. */
async function blockAsync<T>(block: BlockUml, options: RenderOptions | undefined, out: BlockOutput<T>): Promise<T> {
  if (!block.ok) return out.preprocessorError(block.failure, options);
  if (isBlockEmpty(block) && registry.isEmptyDescription(umlSourceOfBlock(block))) return out.empty(block, options);

  const umlSource = umlSourceOfBlock(block);
  try {
    // The only await of the remote-image path: the sync pipeline below just reads the store it returns.
    const withImages = await withRemoteImages(umlSource.lines.join('\n'), options);
    const { ctx, ast } = prepareBlock(block, umlSource, withImages);
    const refused = out.refuse(ctx.plugin, ast);
    if (refused !== undefined) return refused;
    const geo =
      'layoutSync' in ctx.plugin
        ? ctx.plugin.layoutSync(
            ast,
            ctx.theme,
            ctx.measurer,
            withPageThemes(await layoutServices(ctx.plugin, ast, withImages, ctx.preprocessed), ctx),
          )
        : await ctx.plugin.layout(ast, ctx.theme, ctx.measurer);
    return out.drawn(ctx, geo, ast, withImages);
  } catch (err) {
    return out.blockError(block, err, options);
  }
}
