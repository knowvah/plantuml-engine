import { BUILTIN_SKINS } from '../skins-builtin.js';
import { BlocLines } from '../utils/BlocLines.js';
import { LineLocationImpl } from '../tim/LineLocationImpl.js';
import type { AutomaticCounter } from './AutomaticCounter.js';
import { flatten } from './LegacyStyleFlattener.js';
import { MergedStyleNode } from './parser/MergedStyleNode.js';
import { RawStyleParser } from './parser/RawStyleParser.js';
import { StyleParsingException } from './parser/StyleParsingException.js';
import { PNAMES, type PName } from './PName.js';
import { PLANTUML_SKIN, STRICTUML_SKIN } from './skins/plantuml-skin.js';
import type { Style } from './Style.js';
import { StyleBuilder } from './StyleBuilder.js';
import { StyleQueries } from './StyleQueries.js';
import type { Value } from './Value.js';
import { ValueImpl } from './ValueImpl.js';

/**
 * `NoStyleAvailableException` — no `.skin` text for the requested name.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/NoStyleAvailableException.java:38-40
 */
export class NoStyleAvailableException extends Error {
  constructor() {
    super('No .skin file seems to be available');
    this.name = 'NoStyleAvailableException';
  }
}

/** `cache.size() >= 30` clears the whole cache. @see StyleLoader.java:68-69 */
const CACHE_LIMIT = 30;

/**
 * Parsed skins by filename (StyleLoader.java:61). Module-level, as
 * upstream's static `ConcurrentHashMap`: every entry is a fully built
 * builder that is only ever handed out through `cloneMe()`, so no caller
 * can reach (or mutate) a cached one — the cache changes cost, never
 * results.
 */
const cache = new Map<string, StyleBuilder>();

/**
 * A clone of the builder parsed from `filename` (cached).
 * @throws NoStyleAvailableException when there is no text for `filename`.
 * @throws StyleParsingException when the text defines no style.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleLoader.java:66-87
 */
export function loadSkin(filename: string): StyleBuilder {
  if (cache.size >= CACHE_LIMIT) cache.clear();
  let builder = cache.get(filename);
  if (builder === undefined) {
    builder = loadSkinSlow(filename);
    cache.set(filename, builder);
  }
  return builder.cloneMe();
}

/**
 * A fragment of `.skin`/`<style>` text as flat `Style`s, each property's priority drawn from
 * `counter` (almost always the builder the result is loaded or muted into, so an overlay
 * outranks what that builder holds): `RawStyleParser` → `MergedStyleNode#mergeAll` →
 * `LegacyStyleFlattener.flatten`.
 * @throws StyleParsingException when the text does not parse.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleLoader.java:93-121
 */
export function parseStyleText(lines: BlocLines, counter: AutomaticCounter): Style[] {
  if (lines.size() === 0) return [];

  const raw = RawStyleParser.parse(lines);
  const root = MergedStyleNode.newTopLevelContainer();
  root.mergeAll(raw, counter);
  return flatten(root);
}

/** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleLoader.java:123-141 */
function loadSkinSlow(filename: string): StyleBuilder {
  const styleBuilder = new StyleBuilder();

  const internalIs = getInputStreamForStyle(filename);
  if (internalIs === undefined) throw new NoStyleAvailableException();

  const lines2 = BlocLines.load(internalIs, new LineLocationImpl(filename, undefined));
  const styles = parseStyleText(lines2, styleBuilder);
  // A text that parses but defines no style is not a style sheet (java:131-135).
  if (styles.length === 0) throw new StyleParsingException(`No style found in ${filename}`);

  for (const newStyle of styles) styleBuilder.loadInternal(newStyle.getQuery(), newStyle);

  return styleBuilder;
}

const SKIN_SUFFIX = '.skin';

/**
 * The text `/skin/<filename>` names. Upstream tries a local file, then the
 * jar resource (java:112-142); a browser-safe library has no file system,
 * so only embedded resources answer: the drift-gated jar text of
 * `plantuml.skin`/`strictuml.skin`, then the port's `skin <name>` registry,
 * whose every entry is byte-identical to the oracle jar's `skin/<name>.skin`
 * (`unzip -p` + compare, unwind2-S8). `undefined` where upstream's
 * `getResourceAsStream` returns `null` -- `reddress.skin` among them, since
 * the jar no longer bundles it.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleLoader.java:112-142
 */
export function getInputStreamForStyle(filename: string): string | undefined {
  if (filename === 'plantuml.skin') return PLANTUML_SKIN;
  if (filename === 'strictuml.skin') return STRICTUML_SKIN;
  if (!filename.endsWith(SKIN_SUFFIX)) return undefined;
  const name = filename.substring(0, filename.length - SKIN_SUFFIX.length);
  return Object.hasOwn(BUILTIN_SKINS, name) ? BUILTIN_SKINS[name] : undefined;
}

/**
 * Root properties any complete style sheet defines; a sheet missing one is
 * a fragment (`strictuml.skin`).
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleLoader.java:157-158
 */
const MANDATORY_ROOT_PROPERTIES: readonly PName[] = [
  'FontName',
  'FontSize',
  'FontStyle',
  'FontColor',
  'LineColor',
  'LineThickness',
  'BackGroundColor',
  'HorizontalAlignment',
];

/**
 * The mandatory root properties `styleBuilder` does not define; empty for
 * a complete sheet. A missing builder misses them all.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleLoader.java:166-176
 */
export function getMissingRootProperties(styleBuilder: StyleBuilder | undefined): readonly PName[] {
  const root = styleBuilder?.getMergedStyle(StyleQueries.ROOT);
  return MANDATORY_ROOT_PROPERTIES.filter((property) => root === undefined || !root.hasValue(property));
}

/**
 * Every value's specificity set to require `count` stereotypes, into a new
 * map in PName order (an `EnumMap`) -- upstream c9d62097ff5's replacement for
 * the flat `DELTA_PRIORITY_FOR_STEREOTYPE` (+1000) lift.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/style/StyleLoader.java:211-217
 */
export function addStereotypeCount(tmp: ReadonlyMap<PName, Value>, count: number): Map<PName, Value> {
  const result = new Map<PName, Value>();
  for (const key of PNAMES) {
    const value = tmp.get(key);
    if (value === undefined) continue;
    if (!(value instanceof ValueImpl)) throw new Error(`ClassCastException: ${key} is not a ValueImpl`);
    result.set(key, value.withStereotypeCount(count));
  }
  return result;
}
