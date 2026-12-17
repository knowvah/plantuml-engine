/**
 * The sync include seam.
 *
 * Upstream resolves `!include` / `!includesub` / `!includedef` / `!import`
 * DURING interpretation, through a `PathSystem` that does blocking file I/O
 * (`TContext#executeInclude` -> `InputFile#getReader`). This port has the same
 * `PathSystem`, and cannot do the I/O: `src/`
 * must stay browser-safe and `renderSync` must stay synchronous (CLAUDE.md).
 *
 * So the I/O is split in two, and this is the boundary:
 *
 *   - ASYNC, outside the interpreter: `include-resolver.ts#prefetchIncludes`
 *     walks the source transitively and fetches every include target it can see
 *     into an `IncludeStore`.
 *   - SYNC, inside the interpreter: `TContext` reads content back out of that
 *     store, exactly where upstream would have hit the filesystem.
 *
 * A host may also hand-build a store (that is how `renderSync` gets includes at
 * all, and how a caller supplies stdlib bundles for the `<bundle/thing>` form --
 * see {@link StdlibNotBundledError} and `StdlibStore.ts`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/TContext.java#executeInclude
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/PathSystem.java
 */

import type { PackagedTheme } from './ThemeStore.js';

/**
 * A pre-populated, synchronous path -> content map.
 *
 * A key is the path from the folder of the diagram, after TIM variable/function
 * substitution and without any `!suffix`: `b.puml` named in `lib/a.puml` is
 * `lib/b.puml`. A target of the diagram itself is looked up as written first
 * (`./a.puml`), then normalised (`a.puml`). An entry of an imported archive is
 * `arch.zip/<entry>`. A url and a `<C4/C4_Context.puml>` are their own keys.
 * The places and their order: `nio/PathSystem.ts`.
 */
export interface IncludeStore {
  /** Content for `path`, or `undefined` when the store cannot serve it. */
  get(path: string): string | undefined;
  has(path: string): boolean;
  /**
   * The `<bundle/thing>` stdlib resolution seam (SI5b, `StdlibStore.ts`).
   * Optional because most `IncludeStore`s (`MapIncludeStore`, the store
   * `prefetchIncludes` builds) carry no vendored stdlib bundles at all --
   * `IncludeExecutor` resolves the `<bundle/thing>` form the OLD way first (an
   * exact-key `get()` hit, e.g. a host keying `'<c4/c4.puml>'` directly), and
   * consults this only on that miss, right before it would otherwise throw
   * `StdlibNotBundledError`. `fullname` is the de-bracketed path
   * (`stdlibPathOf`'s result), e.g. `'C4/C4_Context.puml'`. Build one with
   * `stdlibStore()` and combine it with an ordinary store via `withStdlib()`
   * (both in `StdlibStore.ts`).
   *
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/preproc/Stdlib.java#getPumlResource
   */
  getPumlResource?(fullname: string): string | undefined;
  /**
   * The stdlib JSON channel seam (#249, `StdlibStore.ts#getJsonResource`):
   * `%load_json('<bundle/file.json>')` reads it through the preprocessor's
   * `TimEnvironment#getStdlibJsonResource`. `fullname` is the de-bracketed
   * path as written. Answers the raw JSON text, or `undefined` for the
   * function's default; throws `NullPointerException` where the jar crashes
   * (a bundle with a JSON channel but not the key). Any other throw is
   * unspecified: it reaches the interpreter as a "Fatal parsing error".
   * Optional for the same reason as `getPumlResource`; `withStdlib()` supplies
   * it. The stdlib wrappers (`withStdlib`, `withThemes`) always define the
   * member, so it is `undefined` from the method, not a missing member, that
   * means "no such JSON resource".
   *
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/preproc/Stdlib.java#getJsonResource
   */
  getJsonResource?(fullname: string): string | undefined;
  /**
   * The registered theme-package seam (#180, `ThemeStore.ts`). Optional
   * because only a store wrapped by `withThemes()` carries packages.
   * `loadBundledOrLocalTheme` consults it after core's bundled themes and
   * before the local `puml-theme-<name>.puml` key, so a registered theme
   * resolves as one of upstream's jar resources does
   * (`plans/themes-opt-in-packages/decisions.md` D2).
   *
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/theme/ThemeUtils.java#loadBundledOrLocalTheme
   */
  getPackagedTheme?(name: string): PackagedTheme | undefined;
  /**
   * Every registered packaged theme name, for `help themes` (D3).
   *
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/theme/ThemeUtils.java#getAllThemeNames
   */
  packagedThemeNames?(): readonly string[];
}

/** What an include directive is called in an error. */
export const DIRECTIVE = { include: '!include', includesub: '!includesub', theme: '!theme' } as const;
export type IncludeDirective = (typeof DIRECTIVE)[keyof typeof DIRECTIVE];

/**
 * Upstream's url branch. `PathSystem.java:342` matches `http://` and `https://` with their case; this does not,
 * because `fetch` opens `HTTPS://x` too (decision D2 of `plans/include-resolution`).
 */
const RE_URL_TARGET = /^https?:\/\//iu;

export function isUrlTarget(what: string): boolean {
  return RE_URL_TARGET.test(what);
}

/** A `<bundle/path>` reference (PlantUML's bundled-stdlib form), or `undefined`. */
export function stdlibPathOf(what: string): string | undefined {
  if (what.startsWith('<') && what.endsWith('>') && what.length > 2) return what.substring(1, what.length - 1);

  return undefined;
}

/** `c4` from `<c4/C4_Context.puml>` -- the bundle a host would have to supply. */
export function stdlibBundleOf(stdlibPath: string): string {
  const idx = stdlibPath.indexOf('/');
  return idx === -1 ? stdlibPath : stdlibPath.substring(0, idx);
}

/** Map-backed {@link IncludeStore}; what `prefetchIncludes` fills and a host hand-builds. */
export class MapIncludeStore implements IncludeStore {
  private readonly entries = new Map<string, string>();

  constructor(initial?: Iterable<readonly [string, string]> | Readonly<Record<string, string>>) {
    if (initial === undefined) return;

    const pairs =
      Symbol.iterator in Object(initial)
        ? (initial as Iterable<readonly [string, string]>)
        : Object.entries(initial as Readonly<Record<string, string>>);
    for (const [path, content] of pairs) this.entries.set(path, content);
  }

  /**
   * Exact key first; then, for the `<bundle/thing>` form, the de-bracketed
   * spelling. Both are accepted so a host can key its bundles either way --
   * `{'<c4/c4.puml>': ...}` or `{'c4/c4.puml': ...}` -- without having to know
   * which spelling the diagram used.
   */
  get(path: string): string | undefined {
    const exact = this.entries.get(path);
    if (exact !== undefined) return exact;

    const stdlib = stdlibPathOf(path);
    if (stdlib !== undefined) return this.entries.get(stdlib);

    return undefined;
  }

  has(path: string): boolean {
    return this.get(path) !== undefined;
  }

  set(path: string, content: string): void {
    this.entries.set(path, content);
  }

  get size(): number {
    return this.entries.size;
  }

  keys(): readonly string[] {
    return [...this.entries.keys()];
  }
}

/** The default store: resolves nothing. `renderSync` with no `includeStore` uses this. */
export const EMPTY_INCLUDE_STORE: IncludeStore = new MapIncludeStore();

/**
 * Base class for every unresolvable-include failure.
 *
 * It exists so `TContext#executeOneLineSafe` can let these through: that method
 * wraps any non-`EaterException` into `EaterException('Fatal parsing error')`
 * (upstream does the same for `RuntimeException`), which would erase the one
 * thing the seam promises -- an error that NAMES the path or bundle the caller
 * has to supply.
 */
export abstract class IncludeError extends Error {
  /** The include target that could not be resolved: the store key to supply, when there is one. */
  readonly path: string;

  protected constructor(message: string, path: string, name: string) {
    super(message);
    this.name = name;
    this.path = path;
  }
}

/**
 * A cache miss: the interpreter reached an include the {@link IncludeStore}
 * cannot serve. Upstream would have opened the file here.
 */
export class IncludeNotFoundError extends IncludeError {
  /** @param what the target as written. */
  constructor(what: string, directive: IncludeDirective = DIRECTIVE.include, lookup: FailedLookup = { keys: [what] }) {
    const [key] = lookup.keys;
    super(
      `Cannot resolve ${directive} '${what}': it is not in the IncludeStore.\n${hintFor(lookup)}`,
      key ?? what,
      'IncludeNotFoundError',
    );
    if (lookup.failure !== undefined) this.cause = lookup.failure;
  }
}

/** Where an include was looked up, for the message of {@link IncludeNotFoundError}. */
export interface FailedLookup {
  /** Each store key that would have served it, in order. Empty for a path that names no file where it stands. */
  readonly keys: readonly string[];
  /** Whether it is a relative path in a stdlib file. */
  readonly inLibrary?: boolean;
  /** Whether `render()` filled the store, so that calling it is no remedy. */
  readonly prefetched?: boolean;
  /** Why the prefetch could not read one of `keys`. */
  readonly failure?: unknown;
}

/** A fetcher may reject with anything. */
function reasonOf(failure: unknown): string {
  if (failure instanceof Error) return failure.message;
  return typeof failure === 'string' ? failure : 'the fetcher gave no reason';
}

/** The actionable half of {@link IncludeNotFoundError}. */
function hintFor({ keys, inLibrary, prefetched, failure }: FailedLookup): string {
  const [key] = keys;
  if (key === undefined) return 'From where it is named, this path names no file.';
  const places = `Looked up as: ${keys.join(', ')}.\n`;
  if (inLibrary === true)
    return `${places}render() does not prefetch a relative path named inside a stdlib file: there, use <bundle/path>.`;

  const supply = `pass options.includeStore with an entry for '${key}'`;
  if (failure !== undefined) return `${places}Fetching it failed: ${reasonOf(failure)}`;
  if (prefetched === true)
    return (
      `${places}render() fetched none of these: it computes no name that it reads, ` +
      `and fetches nothing for a text of your own store. For this one, ${supply}.`
    );
  return (
    `${places}Includes are resolved synchronously from a pre-populated store. Either call render() ` +
    `(which prefetches includes for you), or ${supply}.`
  );
}

/** A store that the prefetch walk filled. It knows what the walk could not fetch. */
export interface PrefetchedStore extends IncludeStore {
  /** Why `key` is not here, or `undefined` when nobody asked for it. */
  failureOf(key: string): unknown;
}

export function isPrefetched(store: IncludeStore): store is PrefetchedStore {
  return 'failureOf' in store;
}

/**
 * `!include <bundle/thing>` -- PlantUML's bundled-stdlib form -- with no bundle
 * supplied.
 *
 * plantuml-engine vendors NO stdlib asset (a licensing question the maintainer owns;
 * mission SI5b). Before this seam existed, `include-resolver.ts` SILENTLY DROPPED
 * these lines, so every macro the bundle defines stayed unexpanded and the
 * diagram quietly rendered wrong. Failing loudly, and naming the bundle a host
 * must supply, is the point of this error.
 */
export class StdlibNotBundledError extends IncludeError {
  /** The bundle a host would have to supply -- `aws` from `<aws/common>`. */
  readonly bundle: string;
  /** Whether a `stdlibRegistry` was in play; it changes the remedy entirely. */
  readonly registrySupplied: boolean;

  /**
   * @param registrySupplied A registry WAS supplied and had no entry for this
   *        bundle. Optional and defaulting to `false` so the synchronous
   *        `IncludeExecutor#open` -- which never has a registry -- keeps
   *        constructing this unchanged.
   */
  constructor(what: string, stdlibPath: string, registrySupplied = false) {
    const bundle = stdlibBundleOf(stdlibPath);
    super(
      `Cannot resolve !include ${what}: no stdlib bundle named '${bundle}' is available.\n` +
        remedyFor(what, stdlibPath, bundle, registrySupplied),
      stdlibPath,
      'StdlibNotBundledError',
    );
    this.bundle = bundle;
    this.registrySupplied = registrySupplied;
  }
}

/**
 * The actionable half of {@link StdlibNotBundledError}.
 *
 * The message this replaced said "pass options.includeStore" unconditionally.
 * That became actively misleading once a registry existed (si8 ADR-5): it is
 * the wrong advice for a `render()` caller who has a registry and merely
 * forgot an entry, and it is not the shortest fix for anyone else either.
 */
function remedyFor(what: string, stdlibPath: string, bundle: string, registrySupplied: boolean): string {
  const thunk = `stdlibRegistry({ '${bundle}': () => import('@knowvah/plantuml-stdlib/${bundle}') })`;
  if (registrySupplied) {
    return (
      `A stdlibRegistry WAS supplied, but it has no entry for '${bundle}' -- ` +
      `this is a missing registration, not a failed chunk load (which throws ` +
      `StdlibChunkLoadError instead). Add one:\n  ${thunk}`
    );
  }
  return (
    `plantuml-engine vendors no PlantUML stdlib, so a host must supply the bundle. Either:\n` +
    `  - render(): pass options.stdlibRegistry --\n      ${thunk}\n` +
    `  - renderSync(): it cannot await, so warm the store up first --\n` +
    `      const includeStore = await prepareIncludeStore(source, { stdlibRegistry });\n` +
    `  - or pass options.includeStore with an entry keyed '${what}' (or ` +
    `'${stdlibPath}') whose value is the content of that stdlib file.`
  );
}
