/**
 * The store the async include prefetch fills and `render()` hands to the
 * interpreter (`include-resolver.ts`, `startPrefetchWalk`). Split out of
 * `include-resolver.ts` (500-line limit) when #180 added the packaged-theme
 * forwarding.
 */
import type { PackagedTheme } from './tim/ThemeStore.js';
import { MapIncludeStore, type IncludeStore, type PrefetchedStore } from './tim/IncludeStore.js';
import { stdlibStore, type BundleData, type StdlibStore } from './tim/StdlibStore.js';

/** A {@link MapIncludeStore} that falls back to a read-only base store on a miss. */
export class BackedIncludeStore extends MapIncludeStore implements PrefetchedStore {
  private readonly base: IncludeStore | undefined;
  private readonly failures = new Map<string, unknown>();
  /** The bundles the walk resolved for `%load_json` (`stdlib-json-prefetch.ts`); set once, before the interpreter runs. */
  private jsonBundles: StdlibStore | undefined;

  constructor(base: IncludeStore | undefined) {
    super();
    this.base = base;
  }

  override get(path: string): string | undefined {
    return super.get(path) ?? this.base?.get(path);
  }

  override has(path: string): boolean {
    return this.get(path) !== undefined;
  }

  /** Remember why `key` could not be fetched, for the error of an interpreter that needs it. */
  fail(key: string, reason: unknown): void {
    this.failures.set(key, reason);
  }

  failureOf(key: string): unknown {
    return this.failures.get(key);
  }

  /**
   * Forward the `<bundle/thing>` seam to the base store.
   *
   * This store is not just prefetch's scratch space — it is the value `render()`
   * hands to the interpreter (`src/index.ts`, `prepareIncludeStore` -> `readBlockUmls`).
   * Without this delegation, a `withStdlib` base resolves during prefetch and
   * then `IncludeExecutor#open` throws `StdlibNotBundledError` anyway, because
   * `this.store.getPumlResource?.(...)` finds no such method on the wrapper.
   * Accepting in the walk alone fixes nothing a caller can observe.
   */
  getPumlResource(fullname: string): string | undefined {
    return this.base?.getPumlResource?.(fullname);
  }

  /**
   * Keep the bundles the walk resolved through the registry for `%load_json` (sjc D4). Once per store: the walk
   * calls it after the includes settle (`include-prefetch-walk.ts#walkIncludes`), before the interpreter reads it.
   *
   * @throws Error on a second call, which would silently drop the bundles of the first.
   */
  recordJsonBundles(bundles: readonly BundleData[]): void {
    if (this.jsonBundles !== undefined)
      throw new Error('BackedIncludeStore: the %load_json bundles are already recorded');
    this.jsonBundles = stdlibStore(...bundles);
  }

  /**
   * The JSON channel (#249): the base store's first, as for `getPumlResource`, then the bundles the walk resolved
   * through the registry -- "host's own, then registry" (`include-prefetch-walk.ts#bundledContent`). Both answer
   * with `StdlibStore.ts#resolveJsonResource`, so the jar's crash on a missing key holds either way.
   */
  getJsonResource(fullname: string): string | undefined {
    // Code review: a host bundle's missing-key NPE (StdlibStore.ts#resolveJsonResource)
    // ends the lookup before the registry-resolved bundles are consulted.
    // Revisit if a host store and a stdlibRegistry can both carry the same
    // bundle with different JSON keys.
    return this.base?.getJsonResource?.(fullname) ?? this.jsonBundles?.getJsonResource?.(fullname);
  }

  /** #180 D1: forward the packaged-theme seam (`ThemeStore.ts#withThemes`), for
   *  the same reason as {@link getPumlResource}: this wrapper is what the
   *  interpreter reads. */
  getPackagedTheme(name: string): PackagedTheme | undefined {
    return this.base?.getPackagedTheme?.(name);
  }

  packagedThemeNames(): readonly string[] {
    return this.base?.packagedThemeNames?.() ?? [];
  }
}
