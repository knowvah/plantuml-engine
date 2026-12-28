/**
 * The ASYNC half of the include seam.
 *
 * Provides:
 *   - prefetchIncludes()  — async pass that walks !include / !theme targets transitively
 *                           and fills an IncludeStore for the SYNC interpreter
 *                           (the walk itself: `include-prefetch-walk.ts`)
 *   - fetchInclude()      — built-in browser fetcher with CORS/CSP error differentiation
 *   - CspIncludeError     — CSP connect-src violation with actionable directive hint
 *   - CorsIncludeError    — CORS failure with explanation and workaround suggestions
 *   - IncludeResolveError — generic resolution failure
 *   - CircularIncludeError — cycle detected in !include chain
 *
 * Batch SI5a-5 REPLACEMENT: `resolveIncludes()` — a TEXTUAL pre-pass that
 * spliced fetched content into the source BEFORE the preprocessor ran — is
 * gone. It was a structural divergence from upstream, which resolves includes
 * inside the interpreter: a pre-pass cannot see conditionals (an `!include`
 * inside a false `!ifdef` was fetched AND inlined anyway), cannot expand a
 * variable-built include path, and cannot express `!includesub` at all. The
 * interpreter now resolves includes itself (`tim/IncludeExecutor.ts`), reading
 * content from a sync `IncludeStore`; this module's job is to FILL that store.
 *
 * PLANTUML-TS DIVERGENCE — the prefetch OVER-FETCHES. It is a text scan, not an
 * evaluation: it cannot know which branch of an `!ifdef` will be taken, so it
 * fetches include targets in BOTH branches. The interpreter then executes only
 * the live one. Consequence: a file named by a dead branch is fetched (a wasted
 * request), and a fetch error there is still an error -- except for a relative
 * target inside a stdlib file. Upstream, single-pass and
 * synchronous, never issues that request. Accepted: the alternative is either an
 * async interpreter (forbidden — `renderSync` is public API) or a re-run loop
 * that fetches, interprets, discovers new includes, and repeats.
 *
 * The converse limit: the scan computes nothing. A target that the interpreter
 * may substitute (`!include $path`) is requested as it is written, because it
 * may be a plain path, and its failure is left to the interpreter. Supply what
 * it names through `options.includeStore`. The scan also reads the quoted
 * literal argument of `%load_json('<bundle/x.json>')` and resolves that bundle
 * through the registry (`stdlib-json-prefetch.ts`, #249). A computed
 * `%load_json($file)` is not prefetched, and neither is a computed
 * `!include <bundle/$x>`. With a registry alone, a JSON-driven stdlib `all.puml`
 * draws an error page (#374).
 *
 * CSP and CORS failures are distinct and require different remediation:
 *   - CSP: update the page's Content-Security-Policy connect-src directive.
 *   - CORS: the remote server must send Access-Control-Allow-Origin; CSP changes won't help.
 */

import type { IncludeStore } from './tim/IncludeStore.js';
import { BackedIncludeStore } from './backed-include-store.js';
import type { StdlibRegistry } from './tim/StdlibRegistry.js';
import { DEFAULT_SECURITY_PROFILE, getTimeout, type SecurityProfile } from './security/SecurityProfile.js';
import { isFetchOk } from './security/fetch-gate.js';
import { withIncludeTimeout } from './include-resolver-timeout.js';
import { walkIncludes, type IncludeMiss, type WalkSources } from './include-prefetch-walk.js';
import { networkUrlOf } from './include-targets.js';
import type { RenderOptions } from './render-options.js';
import { configLinesOf } from './theme-config.js';
import {
  CspIncludeError,
  CorsIncludeError,
  IncludeResolveError,
  blockedUrlError,
  includeTimeoutError,
} from './include-resolver-errors.js';

export {
  MapIncludeStore,
  IncludeNotFoundError,
  StdlibNotBundledError,
  EMPTY_INCLUDE_STORE,
  type IncludeStore,
} from './tim/IncludeStore.js';

/**
 * Supplies the text of one include target. `url` is the url as it is written, or else the path of the file from the
 * folder of the diagram: `!include b.puml` in `lib/a.puml` asks for `lib/b.puml`. Each target may have several places,
 * and a rejection only means that this one does not have it.
 *
 * Such a path may climb out of the folder of the diagram (`../x.puml`), or start at the root (`/etc/x`). It comes from
 * the source, so a fetcher that reads files must refuse what lies outside the folder that it serves
 * (`makeNodeFsFetcher` does).
 */
export type IncludeFetcher = (url: string) => Promise<string>;

export {
  CspIncludeError,
  CorsIncludeError,
  IncludeResolveError,
  CircularIncludeError,
} from './include-resolver-errors.js';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

const GITHUB_RAW_PATTERN =
  /^https?:\/\/(?:raw\.githubusercontent\.com|gist\.githubusercontent\.com|raw\.github\.com)\//;

function isGithubRawUrl(url: string): boolean {
  return GITHUB_RAW_PATTERN.test(url);
}

function originOf(url: string): string {
  try {
    return new URL(url).origin;
  } catch {
    return url;
  }
}

// ---------------------------------------------------------------------------
// Built-in browser fetcher with CORS/CSP error differentiation
// ---------------------------------------------------------------------------

/**
 * Fetch a URL for !include resolution, with differentiated CORS and CSP error messages.
 *
 * In browser environments, listens for `securitypolicyviolation` events so that a
 * CSP-blocked fetch produces a message with the exact connect-src directive needed,
 * rather than the opaque "Failed to fetch" TypeError that both CSP and CORS produce.
 *
 * GitHub raw URLs (raw.githubusercontent.com, gist.githubusercontent.com,
 * raw.github.com) are detected and always reported as CORS errors, because those
 * servers do not send Access-Control-Allow-Origin headers.
 *
 * The request is aborted after `timeoutMs` (default: the default profile's
 * `getTimeout()`, SecurityProfile.java:170), failing as
 * {@link includeTimeoutError}.
 */
export async function fetchInclude(
  url: string,
  timeoutMs: number = getTimeout(DEFAULT_SECURITY_PROFILE),
): Promise<string> {
  const inBrowser = typeof window !== 'undefined' && typeof window.addEventListener === 'function';

  let cspViolationOrigin: string | null = null;

  const cspHandler = (evt: Event): void => {
    const secEvt = evt as SecurityPolicyViolationEvent;
    const blocked = secEvt.blockedURI ?? '';
    if (originOf(url) === originOf(blocked) || url.startsWith(blocked)) {
      cspViolationOrigin = originOf(url);
    }
  };

  if (inBrowser) {
    window.addEventListener('securitypolicyviolation', cspHandler);
  }

  const controller = new AbortController();
  const timer = setTimeout(() => {
    controller.abort(includeTimeoutError(url, timeoutMs));
  }, timeoutMs);
  try {
    const response = await fetch(url, { signal: controller.signal });
    if (!response.ok) {
      throw new IncludeResolveError(
        `Failed to fetch !include ${url}: HTTP ${response.status} ${response.statusText}`,
        url,
      );
    }
    return await response.text();
  } catch (err) {
    // Yield the microtask queue so any synchronously queued CSP violation events can fire.
    await Promise.resolve();

    if (cspViolationOrigin !== null) {
      throw new CspIncludeError(url, cspViolationOrigin);
    }

    if (err instanceof IncludeResolveError) throw err;

    if (isGithubRawUrl(url)) {
      throw new CorsIncludeError(url);
    }

    // #lizard forgives -- pre-existing violation (36 NLOC / 9 CCN vs. this
    // repo's caps), unrelated to si8-stdlib-registration; surfaced only because
    // T1 edits a different function in this file. Each branch is one distinct,
    // differentiated failure mode (CSP / CORS / HTTP / generic) whose whole
    // point is a separate remediation message.
    throw new IncludeResolveError(
      `Failed to fetch !include ${url}: ${err instanceof Error ? err.message : String(err)}`,
      url,
    );
  } finally {
    clearTimeout(timer);
    if (inBrowser) {
      window.removeEventListener('securitypolicyviolation', cspHandler);
    }
  }
}

// ---------------------------------------------------------------------------
// !include prefetch pass
// ---------------------------------------------------------------------------

/** How one walk may reach the network. */
interface FetchConfig {
  readonly fetcher: IncludeFetcher;
  /** `RenderOptions.securityProfile`: gates url targets, bounds every fetch. */
  readonly profile: SecurityProfile;
  /** `RenderOptions.urlAllowlist` (upstream `plantuml.allowlist.url`). */
  readonly allowlist: readonly string[];
}

/**
 * Fetch one non-stdlib target: refused if it is a url the profile does not
 * allow (`SURL#isUrlOk`, SURL.java:200-230), otherwise bounded by the
 * profile's `getTimeout()` (SecurityProfile.java:158-176).
 */
function fetchTarget({ fetcher, profile, allowlist }: FetchConfig, url: string): Promise<string> {
  const networkUrl = networkUrlOf(url);
  if (networkUrl !== undefined && !isFetchOk(networkUrl, profile, allowlist))
    return Promise.reject(blockedUrlError(url, profile));
  const timeoutMs = getTimeout(profile);
  return withIncludeTimeout(
    () => fetcher(url),
    timeoutMs,
    () => includeTimeoutError(url, timeoutMs),
  );
}

/** Shared by {@link prefetchIncludes} and {@link prepareIncludeStore} so
 *  ADR-5b's `extraSpriteNames` (and the security options) reach the walk
 *  without adding a parameter to `prefetchIncludes`'s public signature. */
async function startPrefetchWalk(source: string, config: WalkConfig): Promise<IncludeStore> {
  const { store, miss } = await walkToStore(source, config);
  if (miss !== undefined) throw miss.error;
  return store;
}

type WalkConfig = FetchConfig & Omit<WalkSources, 'request'>;

/** The store that a walk of `source` fills, and the first file that the diagram needs and no place served. */
async function walkToStore(
  source: string,
  config: WalkConfig,
): Promise<{ store: IncludeStore; miss: IncludeMiss | undefined }> {
  const store = new BackedIncludeStore(config.base);
  const miss = await walkIncludes(source, store, { ...config, request: (url) => fetchTarget(config, url) });
  return { store, miss };
}

/**
 * Walk `source`'s `!include` / `!includesub` / `!theme` targets transitively and
 * fetch each one into an {@link IncludeStore}, so that the synchronous TIM
 * interpreter can resolve them (see the module header, and `tim/IncludeStore.ts`).
 * A relative target is fetched, and stored, by its path from the diagram:
 * `b.puml` named in `lib/a.puml` is `lib/b.puml`.
 *
 * Circular includes (direct or transitive) throw {@link CircularIncludeError}.
 * A `<bundle/thing>` target resolved by NONE of the three channels — an exact
 * key in `base`, `base`'s `getPumlResource` stdlib seam, or `registry` — throws
 * {@link StdlibNotBundledError}; this port vendors no stdlib.
 *
 * Two exceptions, both the jar's own folder rules:
 *  - A relative target inside a stdlib file reached by `!include <…>` is not
 *    fetched, whichever registry supplied the file. Name it as `<bundle/path>`
 *    in the bundle.
 *  - A `!theme` target that fails, or anything below it that does, is not an
 *    error here: the interpreter reports it if the diagram needs it.
 *
 * @param source   Raw PlantUML source (may contain include directives).
 * @param fetcher  Async function resolving a target to its content.
 *                 Defaults to the built-in {@link fetchInclude}. Called with
 *                 the path from the diagram, or with the url as written.
 * @param base     Content the caller already has; never fetched, never
 *                 mutated — copied into the result.
 * @param registry Lazily-loaded stdlib bundles (si8 ADR-3/ADR-4), consulted
 *                 only after `base` misses. Its resolved text re-enters this
 *                 walk, so a bundle's own `!include <…>` lines are prefetched too.
 *
 * Url targets are gated, and every fetch is bounded, by the DEFAULT security
 * profile; {@link prepareIncludeStore} takes an explicit one.
 * @throws StdlibChunkLoadError a registered bundle's chunk failed to load —
 *         deliberately distinct from `StdlibNotBundledError` (ADR-5).
 */
export async function prefetchIncludes(
  source: string,
  fetcher: IncludeFetcher = fetchInclude,
  base?: IncludeStore,
  registry?: StdlibRegistry,
): Promise<IncludeStore> {
  return startPrefetchWalk(source, {
    base,
    fetcher,
    registry,
    extraSpriteNames: undefined,
    profile: DEFAULT_SECURITY_PROFILE,
    allowlist: [],
  });
}

/** Options for {@link prepareIncludeStore}. A `RenderOptions` satisfies this. */
export interface IncludeWarmupOptions {
  readonly fetcher?: IncludeFetcher | undefined;
  readonly includeStore?: IncludeStore | undefined;
  readonly stdlibRegistry?: StdlibRegistry | undefined;
  /** si11b ADR-5b escape hatch, applied at every walk level (`include-prefetch-walk.ts#Walk`). */
  readonly sprites?: readonly string[] | undefined;
  /** Which `http(s)://` include targets may be fetched, and how long each fetch
   *  may take. Default: LEGACY, upstream's default (`SecurityProfile.java:136`). */
  readonly securityProfile?: SecurityProfile | undefined;
  /** Url prefixes always allowed (except under SANDBOX); the only ones allowed
   *  under ALLOWLIST. Upstream's `plantuml.allowlist.url` (SURL.java:304-310). */
  readonly urlAllowlist?: readonly string[] | undefined;
}

/**
 * Resolve everything `source` includes and hand back a ready
 * {@link IncludeStore} — the ASYNC half of `render()`, published so a
 * SYNCHRONOUS caller can do the same two steps by hand:
 * `const includeStore = await prepareIncludeStore(source, { stdlibRegistry });`
 * then `renderSync(source, { includeStore })`.
 *
 * `renderSync` cannot await a dynamic `import()` and stays synchronous — public
 * API, and a hard constraint of this port — so lazy registration is
 * `render()`-only and this is the sync path's equivalent (si8 ADR-5).
 *
 * Three failure modes, each with a DIFFERENT fix, deliberately not collapsed
 * into one error: `StdlibNotBundledError` (no bundle of that name is
 * registered — add a thunk for it); `StdlibChunkLoadError` (it IS registered,
 * its chunk failed to load — fix the bundler/CDN, not a plantuml-engine bug);
 * `CircularIncludeError` (the `!include` chain loops — break it in the source).
 */
export async function prepareIncludeStore(source: string, options?: IncludeWarmupOptions): Promise<IncludeStore> {
  const fetched = await prefetchForRender(source, options);
  if (!fetched.ok) throw fetched.error;
  return fetched.store;
}

/** An include that could not be read before the diagram was. */
export interface IncludeFailure {
  /** What the fetcher, or the walk, rejected with. */
  readonly error: unknown;
  /** The line of the source, from 0, that names the include, or that names the text that does. */
  readonly line?: number | undefined;
}

/** What {@link prefetchForRender} resolves to. */
export type RenderPrefetch =
  { readonly ok: true; readonly store: IncludeStore } | ({ readonly ok: false } & IncludeFailure);

/**
 * {@link prepareIncludeStore} with its failure as a value, so that a caller learns which line of `source` it
 * comes from (#427). It never rejects.
 */
export async function prefetchForRender(source: string, options?: IncludeWarmupOptions): Promise<RenderPrefetch> {
  try {
    const { store, miss, configLines } = await walkForRender(source, options);
    if (miss === undefined) return { ok: true, store };
    // A miss above the source is one of the caller's theme, which stands on no line of the source.
    const line = miss.line - configLines;
    return { ok: false, error: miss.error, ...(line < 0 ? {} : { line }) };
  } catch (error) {
    return { ok: false, error };
  }
}

async function walkForRender(
  source: string,
  options: IncludeWarmupOptions | undefined,
): Promise<{ store: IncludeStore; miss: IncludeMiss | undefined; configLines: number }> {
  const profile = options?.securityProfile ?? DEFAULT_SECURITY_PROFILE;
  // A render's caller theme may be `!theme <name>` (#312): its target is walked as if written at the top of the source.
  // `IncludeWarmupOptions` is published without `theme`, so a caller passes the `RenderOptions` that holds it.
  const { theme } = (options ?? {}) as Pick<RenderOptions, 'theme'>;
  const config = configLinesOf(theme);
  const walked = config.length === 0 ? source : [...config, source].join('\n');
  const walk = await walkToStore(walked, {
    base: options?.includeStore,
    fetcher: options?.fetcher ?? ((url: string) => fetchInclude(url, getTimeout(profile))),
    registry: options?.stdlibRegistry,
    extraSpriteNames: options?.sprites,
    profile,
    allowlist: options?.urlAllowlist ?? [],
  });
  return { ...walk, configLines: lineCountOf(config) };
}

/** How many lines `lines` are, once joined: one of them may hold several. */
function lineCountOf(lines: readonly string[]): number {
  return lines.length === 0 ? 0 : lines.join('\n').split('\n').length;
}

/** The store of one block's source, or why it has none. It never rejects. */
export type PrefetchOf = (source: string) => Promise<RenderPrefetch>;

/**
 * {@link prefetchForRender} for each block of one source. What the caller's theme names is walked once, when the first
 * block asks, and is the base of every block's own walk; when it fails, each block fails with it. A failure's
 * line is a line of the block's source.
 */
export function blockPrefetches(options: RenderOptions | undefined): PrefetchOf {
  const { theme, ...own } = options ?? {};
  if (configLinesOf(theme).length === 0) return (source) => prefetchForRender(source, own);
  let themed: Promise<RenderPrefetch> | undefined;
  return async (source) => {
    themed ??= prefetchForRender('', options);
    const base = await themed;
    return base.ok ? prefetchForRender(source, { ...own, includeStore: base.store }) : base;
  };
}
