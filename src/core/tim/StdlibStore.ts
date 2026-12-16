/**
 * The `<bundle/thing>` stdlib resolution seam.
 *
 * `IncludeExecutor#open` reaches `IncludeStore#getPumlResource` (the optional
 * method declared in `IncludeStore.ts`) only once a plain `get()` key lookup
 * has already missed for a `<bundle/thing>` target -- this module is what
 * builds that optional method faithfully, from the vendored bundle data the
 * SI5b `@knowvah/plantuml-stdlib*` packages carry.
 *
 * Mirrors `Stdlib.getPumlResource` (Stdlib.java:98-114) EXACTLY: lowercase the
 * full request, strip every `.puml` occurrence (Java's `String#replace`
 * removes ALL occurrences of the literal substring, not just a trailing one --
 * `"a.puml/b.puml".replace(".puml", "")` is `"a/b"`), split on the FIRST `/`
 * to get the bundle name, follow `link:` alias chains (`Stdlib#retrieve`,
 * Stdlib.java:166-179) to the bundle that actually holds the files, then look
 * up the remainder (which may still contain further `/`s, e.g. AWS's
 * `awslib14/Storage/SimpleStorageService`) as the file key.
 *
 * `<bundle>` alone (no `/` at all) resolves to nothing -- upstream returns
 * `null` before ever calling `retrieve` (Stdlib.java:101-102).
 *
 * PLANTUML-TS DIVERGENCE: `Stdlib#retrieve` (Stdlib.java:166-179) follows the
 * `link:` chain with no cycle guard -- a malformed manifest would infinite-loop
 * the JVM (`ConcurrentHashMap#computeIfAbsent` recursing into itself). This
 * port tracks visited bundle names and treats a cycle as a miss (`undefined`)
 * rather than hanging.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/preproc/Stdlib.java#getPumlResource
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/preproc/Stdlib.java#retrieve
 */

import type { IncludeStore } from './IncludeStore.js';
import type { PackagedTheme } from './ThemeStore.js';
import { splitStdlibJsonPath, splitStdlibPath } from './stdlib-path.js';
import { NullPointerException } from '../real/AbstractReal.js';

/**
 * One vendored stdlib bundle (a folder under `~/git/plantuml-stdlib/stdlib/`,
 * `plans/si5b-stdlib/decisions.md` D1/D2).
 *
 * `files` keys mirror the jar's PUML-channel map (Stdlib.java:150:
 * `map.put(name.toLowerCase(), data)`): lowercase, with the `.puml` extension
 * already stripped.
 */
export interface BundleData {
  /** Folder name, e.g. `'c4'`, `'awslib14'` -- matched case-insensitively. */
  readonly name: string;
  /**
   * `link:` redirect target read from the bundle README's metadata (Stdlib.java's
   * `info.get("link")`, Stdlib.java:181). When set, `files` is ignored and every
   * lookup for this bundle resolves through the aliased bundle instead --
   * `awslib` -> `awslib14`, `bootstrap` -> `bootstrap1.13.1`, `material*` -> its
   * target.
   */
  readonly aliasOf?: string | undefined;
  /** PUML file content, keyed lowercase with the `.puml` extension stripped. */
  readonly files: Readonly<Record<string, string>>;
  /**
   * The bundle's JSON channel (`SpmChannel.JSON`, SpmChannel.java:55): raw UTF-8
   * text of every `.json` file outside a skipped `_x_` folder, keyed by the
   * bundle-relative path LOWERCASED with `.json` KEPT. The encoder writes the
   * relative path with its extension (`plantuml-stdlib` SpmBuilder.java:102-110,
   * `processSingleJsonFile`) and the jar lowercases it on load
   * (Stdlib.java:170, `initMapIfNeeded`). Absent exactly when the jar has no
   * `json.spm` for the bundle (SolidFolderWriter.java:25-27): such a bundle
   * answers `%load_json`'s default (`plans/stdlib-json-channel/decisions.md` D1).
   */
  readonly json?: Readonly<Record<string, string>> | undefined;
}

/** The bundle-resolution API a caller supplies for the `<bundle/thing>` include form. */
export interface StdlibStore {
  /**
   * `fullname` is the de-bracketed stdlib path, e.g. `'C4/C4_Context.puml'` or
   * `'awslib/General/User'` (case, `.puml` extension, and slash count are all
   * exactly as written in the source -- this method normalizes them). Returns
   * the file's content, or `undefined` when the bundle (after alias
   * resolution) or the file within it is not present.
   *
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/preproc/Stdlib.java#getPumlResource
   */
  getPumlResource(fullname: string): string | undefined;
  /**
   * `%load_json`'s `<bundle/file.json>` / `>bundle/file.json>` lookup.
   * `fullname` is the de-bracketed path exactly as written (NOT normalized:
   * upstream lowercases neither half). Returns the JSON file's raw text, or
   * `undefined` (the caller's default) when there is no `/`, no such bundle
   * folder, or a bundle without a JSON channel.
   *
   * @throws NullPointerException when the bundle HAS a JSON channel but not
   *   the key -- the jar's uncaught `new String(null, UTF_8)` (Stdlib.java:131-132).
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/preproc/Stdlib.java#getJsonResource
   */
  getJsonResource?(fullname: string): string | undefined;
}

/** Build a {@link StdlibStore} from vendored bundles. @see Stdlib.java#getPumlResource */
export function stdlibStore(...bundles: readonly BundleData[]): StdlibStore {
  const byName = new Map<string, BundleData>();
  for (const bundle of bundles) byName.set(bundle.name.toLowerCase(), bundle);

  return {
    getPumlResource: (fullname: string): string | undefined => resolvePumlResource(byName, fullname),
    getJsonResource: (fullname: string): string | undefined => resolveJsonResource(byName, fullname),
  };
}

/**
 * Combines an ordinary {@link IncludeStore} with a {@link StdlibStore} into one
 * `IncludeStore`: `get`/`has` delegate to `base`, and the `<bundle/thing>`
 * fallback `IncludeExecutor` calls (`getPumlResource`) delegates to `stdlib`.
 * This is how a host hands `options.includeStore` both ordinary file content
 * and a vendored stdlib bundle set in a single value. `getJsonResource` is
 * always defined: it answers `undefined` (the `%load_json` default) when
 * `stdlib` has no JSON channel method.
 */
export function withStdlib(base: IncludeStore, stdlib: StdlibStore): IncludeStore {
  return {
    get: (path: string): string | undefined => base.get(path),
    has: (path: string): boolean => base.has(path),
    getPumlResource: (fullname: string): string | undefined => stdlib.getPumlResource(fullname),
    getJsonResource: (fullname: string): string | undefined => stdlib.getJsonResource?.(fullname),
    // #180 D1: forward the packaged-theme seam, so `withStdlib(withThemes(...))`
    // keeps the registered themes (`ThemeStore.ts#withThemes`).
    getPackagedTheme: (name: string): PackagedTheme | undefined => base.getPackagedTheme?.(name),
    packagedThemeNames: (): readonly string[] => base.packagedThemeNames?.() ?? [],
  };
}

/** @see Stdlib.java#getPumlResource (the lowercase/strip/split/alias/lookup pipeline) */
function resolvePumlResource(byName: ReadonlyMap<string, BundleData>, fullname: string): string | undefined {
  // The lowercase/strip/split half lives in `stdlib-path.ts` -- si11a's
  // per-RESOURCE path needs the identical key and a second copy is how this
  // port drifts from the jar. Alias resolution and the file lookup stay here.
  const split = splitStdlibPath(fullname);
  if (split === undefined) return undefined;

  const bundle = resolveBundle(byName, split.bundle);
  if (bundle === undefined) return undefined;

  // Own keys only: `files` is a plain object, so `<c4/constructor>` would
  // otherwise read `Object.prototype.constructor`; the jar's map answers `null`.
  return Object.hasOwn(bundle.files, split.key) ? bundle.files[split.key] : undefined;
}

/**
 * `Stdlib.getJsonResource` (Stdlib.java:117-138), with the jar's crash.
 *
 * - No `/`, or a bundle segment that is not lowercase: the default before any
 *   bundle (`stdlib-path.ts#splitStdlibJsonPath`).
 * - A bundle without a JSON channel: `initMapIfNeeded` fails to open
 *   `json.spm`, the `IOException` is caught -- the default.
 * - Channel present, key missing: `json.get(file)` (the file part is NOT
 *   lowercased, unlike the stored keys) is `null`, and
 *   `new String(null, UTF_8)` throws an uncaught `NullPointerException`.
 */
function resolveJsonResource(byName: ReadonlyMap<string, BundleData>, fullname: string): string | undefined {
  const split = splitStdlibJsonPath(fullname);
  if (split === undefined) return undefined;

  const json = resolveBundle(byName, split.bundle)?.json;
  if (json === undefined) return undefined;

  const text = Object.hasOwn(json, split.file) ? json[split.file] : undefined;
  // Stdlib.java:131: `new String(folder.loadJsonResource(file), UTF_8)` on the `null` of a missing key.
  if (text === undefined) {
    throw new NullPointerException(`no JSON resource '${split.file}' in stdlib bundle '${split.bundle}'`);
  }
  return text;
}

/** Follows `aliasOf` (`Stdlib#retrieve`'s `link:` redirect), guarding against cycles. */
function resolveBundle(byName: ReadonlyMap<string, BundleData>, name: string): BundleData | undefined {
  const visited = new Set<string>();
  let current = name;
  for (;;) {
    if (visited.has(current)) return undefined;
    visited.add(current);

    const bundle = byName.get(current);
    if (bundle === undefined) return undefined;
    if (bundle.aliasOf === undefined) return bundle;

    current = bundle.aliasOf.toLowerCase();
  }
}
