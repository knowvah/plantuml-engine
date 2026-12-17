/**
 * The stdlib bundles that `%load_json('<bundle/file.json>')` names, for the async prefetch (#249,
 * `plans/stdlib-json-channel/decisions.md` D4).
 *
 * `render()` interprets synchronously after the walk (`include-prefetch-walk.ts`), so a bundle that only
 * `%load_json` names -- no `!include` of it -- must be resolved through the `stdlibRegistry` beforehand. The walk
 * scans each text it reads (the root source, every fetched or hosted text, stdlib files included) with
 * {@link loadJsonStdlibNames}, and hands {@link jsonBundlesFor}'s result to `BackedIncludeStore#recordJsonBundles`.
 *
 * PLANTUML-TS DIVERGENCE (the `!include $path` limit, `include-resolver.ts`): the scan evaluates nothing, so only a
 * quoted literal argument is found. A computed one (`%load_json($file)`) is not prefetched; the interpreter then
 * finds no bundle and answers the default, as the jar does for an unknown bundle. Supply such a bundle through
 * `options.includeStore` (`withStdlib`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/tim/builtin/LoadJson.java#loadJsonData
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/preproc/Stdlib.java#getJsonResource
 */
import { bundlesFor } from './stdlib-content.js';
import type { StdlibRegistry } from './tim/StdlibRegistry.js';
import type { BundleData } from './tim/StdlibStore.js';
import { splitStdlibJsonPath } from './tim/stdlib-path.js';

/** `%load_json(` whose first argument is a quoted literal starting with `<` or `>` (`LoadJson.java:170`). */
const LOAD_JSON_RE = /%load_json\(\s*(?:'([<>][^']*)'|"([<>][^"]*)")/g;

/** The de-bracketed stdlib names `text` passes to `%load_json`, in document order. */
export function loadJsonStdlibNames(text: string): readonly string[] {
  const names: string[] = [];
  for (const match of text.matchAll(LOAD_JSON_RE)) {
    const path = match[1] ?? match[2]!;
    // `path.substring(1, path.length() - 1)` (LoadJson.java:171): the first and the last character, whatever they are.
    names.push(path.substring(1, path.length - 1));
  }
  return names;
}

/**
 * The bundle a de-bracketed name reads, or `undefined` when the jar answers the default before reaching any
 * bundle (`stdlib-path.ts#splitStdlibJsonPath`, the split `StdlibStore.ts#resolveJsonResource` reads with).
 */
export function jsonBundleOf(name: string): string | undefined {
  return splitStdlibJsonPath(name)?.bundle;
}

/**
 * Every `BundleData` of the alias chains of the bundles `names` read. A bundle the registry does not know adds
 * nothing (the jar's unknown bundle answers the default).
 *
 * @throws StdlibChunkLoadError a bundle is registered but its chunk failed to load.
 */
export async function jsonBundlesFor(
  registry: StdlibRegistry,
  names: Iterable<string>,
): Promise<readonly BundleData[]> {
  const bundles = new Set<string>();
  for (const name of names) {
    const bundle = jsonBundleOf(name);
    if (bundle !== undefined) bundles.add(bundle);
  }
  // Code review: the %load_json prefetch scan is textual and Promise.all rejects
  // the whole render if any named bundle chunk fails, even when the literal
  // sits in dead code. Revisit if chunk loads become flaky or diagrams routinely
  // carry %load_json literals in untaken branches.
  const chains = await Promise.all([...bundles].map((bundle) => bundlesFor(registry, bundle)));
  return chains.flat();
}
