/**
 * A `stdlibRegistry` over every bundle vendored under `assets/stdlib/` (#249, sjc T3): one thunk per bundle name,
 * each resolving to a module-like `{ [name]: bundle }` -- the shape the generated packages export. It is how a test
 * renders through `render()`'s registry path what `fixtureIncludeStore()` serves `renderSync`.
 *
 * The bundles are read once per process (`readStdlibAssetsBundles`); each call builds a fresh registry, so no chunk
 * cache is shared between renders.
 */
import { readStdlibAssetsBundles } from '../../scripts/stdlib-assets-store.js';
import { stdlibRegistry, type StdlibRegistry } from '../../src/core/tim/StdlibRegistry.js';
import type { BundleData } from '../../src/core/tim/StdlibStore.js';

let bundles: readonly BundleData[] | undefined;

export function stdlibAssetsRegistry(): StdlibRegistry {
  bundles ??= readStdlibAssetsBundles();
  return stdlibRegistry(
    Object.fromEntries(bundles.map((bundle) => [bundle.name, () => Promise.resolve({ [bundle.name]: bundle })])),
  );
}
