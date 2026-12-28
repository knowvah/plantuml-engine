/**
 * The walk that fills the {@link IncludeStore} before the synchronous interpreter runs (`include-resolver.ts`).
 *
 * It scans a text for the files that it names, fetches them, and scans those. Each text is scanned in the folder it
 * will run in, through the {@link PathSystem} that the interpreter uses, so the two look in the same places under the
 * same keys (#237).
 *
 * The scan evaluates nothing. It cannot tell which branch is live, which procedure is called from where, or whether an
 * archive is imported before the line that needs it. So no failure ends the walk: each is kept as a {@link Miss}, the
 * misses are tried again once everything else has settled, and only then is one of them reported.
 *
 * It goes level by level: it finds every target of one level, at the same time, and then scans their texts in document
 * order. So what it asks for and what it reports do not depend on which answer comes first.
 */
import type { BackedIncludeStore } from './backed-include-store.js';
import { CircularIncludeError, noFileError, tooDeepError, tooManyFilesError } from './include-resolver-errors.js';
import { isComputed, isRelative, networkUrlOf, scanText, type Target } from './include-targets.js';
import { isLibraryFolder, type InputFile, type NFolder } from './nio/NFolder.js';
import { firstHeld, PathSystem, type FoundFile } from './nio/PathSystem.js';
import { stdlibContentFor } from './stdlib-content.js';
import { jsonBundlesFor, loadJsonStdlibNames } from './stdlib-json-prefetch.js';
import {
  DIRECTIVE,
  EMPTY_INCLUDE_STORE,
  StdlibNotBundledError,
  stdlibPathOf,
  type IncludeStore,
} from './tim/IncludeStore.js';
import type { StdlibRegistry } from './tim/StdlibRegistry.js';

/** What the host supplies to a walk. */
export interface WalkSources {
  /** Ask the host's fetcher for one target, within the security profile. */
  readonly request: (target: string) => Promise<string>;
  /** Content the host already has. Never fetched again. */
  readonly base: IncludeStore | undefined;
  readonly registry: StdlibRegistry | undefined;
  /** si11b ADR-5b: `RenderOptions.sprites`, for a stdlib file at any level. */
  readonly extraSpriteNames: readonly string[] | undefined;
}

/**
 * The state of one walk. Its collections are shared by every target of a level, which are looked up at the same time.
 * Each change is made between two `await`s, on the one thread, so none needs a lock; and each is either a request,
 * which is the same whoever makes it, or is made while the texts of a level are scanned, which awaits nothing.
 */
interface Walk extends WalkSources {
  readonly base: IncludeStore;
  readonly store: BackedIncludeStore;
  /** One request per file, whoever names it. A failure stays: the same walk would only meet it again. */
  readonly requests: Map<string, Promise<string>>;
  /** What the host's fetcher was asked for, against {@link MAX_FILES}. */
  readonly asked: Set<string>;
  /** Each target that no place served, by the folder and the target as written. */
  readonly failures: Map<string, Failure>;
  /** The texts already scanned, each in one folder and one {@link Mode}. Without it two files that include each other never end. */
  readonly scanned: Set<string>;
  /** Those of `scanned` that are not of a stdlib bundle, against {@link MAX_FILES}. */
  readonly texts: Set<string>;
  /** Every folder that a text was scanned in. */
  readonly folders: Map<string, NFolder>;
  /** Every word that a scanned text defines, and every argument of an `!import`. */
  readonly names: Set<string>;
  readonly imports: Set<string>;
  /** The de-bracketed stdlib names that a scanned text passes to `%load_json` (#249). */
  readonly jsonNames: Set<string>;
}

/** Why a search failed. It stands until another archive is imported. */
interface Failure {
  readonly importCount: number;
  readonly error: unknown;
}

/**
 * What a failure in a text means.
 *  - `strict`: the diagram needs the file. The walk reports it.
 *  - `tolerated`: the interpreter reports it, if it turns out to be needed, because upstream has an answer of its own
 *    (`Cannot load theme`, `EaterTheme.java:80-83`) or because the branch is most likely dead (#228).
 *  - `offline`: the host supplied the text, so it answers for what the text names. Only other texts of the host are
 *    looked for, and nothing is fetched.
 */
type Mode = 'strict' | 'tolerated' | 'offline';

/** Where a text runs, and how the walk came to it. */
interface TextPlace {
  readonly paths: PathSystem;
  /** The folders of the texts above it: a procedure that it declares may run in any of them (`TContext.java:1141`). */
  readonly callers: readonly NFolder[];
  readonly visited: ReadonlySet<string>;
  readonly chain: readonly string[];
  readonly mode: Mode;
  /** Its place in document order: the index of each target that leads to it. */
  readonly order: readonly number[];
}

/** One target of one text. */
interface Visit {
  readonly target: Target;
  /** The text that names it: `stdlibContentFor` reads the sprites that it uses. */
  readonly source: string;
  readonly from: TextPlace;
  /** The folders that a target in a body is looked up in, besides that of its text. */
  readonly callers: readonly NFolder[];
  readonly order: readonly number[];
}

interface Miss extends Visit {
  readonly error: unknown;
}

interface Found extends FoundFile {
  readonly hosted: boolean;
  /** The folder of the text that names it. */
  readonly caller: NFolder;
}

/** What came of looking for one target in each of its folders. */
interface Located {
  readonly named: Visit;
  /** A folder where there is nothing more to do gives `undefined`. */
  readonly found: readonly (Found | undefined)[];
  /** The failure of the first folder that has one. */
  readonly error: unknown;
}

/** One text that a target names. */
interface FoundText {
  readonly file: Found;
  /** Its index in {@link Located.found}. */
  readonly i: number;
  readonly mode: Mode;
}

/** What one level leaves: the targets of the next one, and the misses. */
interface Level {
  readonly next: Visit[];
  readonly misses: Miss[];
}

/**
 * Port-only guards. Upstream stops at the first file that is missing. A server that answers every path never says that
 * one is: `lib/a.iuml` that names `lib/a.iuml` is a new key at each level, and a text that names two such files doubles
 * the requests at each level. `MAX_FILES` bounds the requests, and the texts that are scanned, apart from those of a
 * stdlib bundle, which holds only so many.
 */
const MAX_DEPTH = 100;
const MAX_FILES = 1000;

const folderId = (folder: NFolder): string => `${folder.kind}:${folder.path}`;
const fileId = (file: InputFile): string => file.identity ?? file.keys[0];
const placesOf = ({ folders }: Walk, paths: PathSystem): number => paths.importCount + folders.size;

/** A file that the diagram needs and that no place served. */
export interface IncludeMiss {
  readonly error: unknown;
  /** The line of the source, from 0, whose target led to the file: the file may be named some texts below it. */
  readonly line: number;
}

/**
 * Fetch into `store` every file that `source` names, transitively.
 * @returns the first failure in document order, if there is one.
 */
export async function walkIncludes(
  source: string,
  store: BackedIncludeStore,
  sources: WalkSources,
): Promise<IncludeMiss | undefined> {
  const walk: Walk = {
    ...sources,
    base: sources.base ?? EMPTY_INCLUDE_STORE,
    store,
    requests: new Map(),
    asked: new Set(),
    failures: new Map(),
    scanned: new Set(),
    texts: new Set(),
    folders: new Map(),
    names: new Set(),
    imports: new Set(),
    jsonNames: new Set(),
  };
  const paths = new PathSystem();
  const root: TextPlace = { paths, callers: [], visited: new Set(), chain: [], mode: 'strict', order: [] };
  const named = visitsOf(walk, source, root);
  const misses = await retryMisses(walk, paths, await walkLevels(walk, named));
  const reported = misses.find(
    (miss) => modeOf(miss.target, miss.from) === 'strict' && !isLeftToInterpreter(walk, miss),
  );
  // `order` starts with the index, in `named`, of the target that led to the miss.
  if (reported !== undefined) return { error: reported.error, line: named[reported.order[0]!]!.target.line };
  // sjc D4: the bundles `%load_json` names, after the includes, whose texts may name more.
  // on-call: if a JSON-driven stdlib `all.puml` (office, awslib14, material7.4.47, azure) draws a
  // "Cannot resolve !include <bundle/...>" page under a registry alone, its computed includes are not
  // prefetched (#374); supply the bundle through `options.includeStore` (`withStdlib`). Runbook:
  // DIVERGENCES.md, the `%load_json` prefetch limit.
  if (walk.registry !== undefined) store.recordJsonBundles(await jsonBundlesFor(walk.registry, walk.jsonNames));
  return undefined;
}

/**
 * Whether only the interpreter can tell what a target names (#352): its text is substituted, or it may live in an
 * archive whose own name is. Asked at the end of the walk, because any text may define a name. The interpreter's own
 * error then gives the reason that the walk met (`BackedIncludeStore#failureOf`).
 */
function isLeftToInterpreter({ names, imports }: Walk, { target }: Miss): boolean {
  if (target.takesParameter || isComputed(target.url, names)) return true;
  return isRelative(target.url) && [...imports].some((path) => isComputed(path, names));
}

/**
 * Try the misses again, until that opens no new place. An archive imported anywhere serves the whole diagram
 * (`PathSystem.java:253`, `importedFolders`), and the interpreter runs a body in the folder of whoever calls it.
 */
async function retryMisses(walk: Walk, paths: PathSystem, first: readonly Miss[]): Promise<readonly Miss[]> {
  let misses = first;
  let places: number;
  do {
    places = placesOf(walk, paths);
    const callers = [...walk.folders.values()];
    misses = await walkLevels(
      walk,
      misses.map((miss) => ({ ...miss, callers })),
    );
  } while (placesOf(walk, paths) > places);
  return misses;
}

/**
 * Walk the texts that `first` name, and all those below them. The targets of one level are looked up at the same time.
 * Unbounded: measured 2026-07-31, the widest vendored stdlib fan-out is 38 nested includes (k8s/OSS/all.puml).
 * @returns the misses, in document order.
 */
async function walkLevels(walk: Walk, first: readonly Visit[]): Promise<readonly Miss[]> {
  const misses: Miss[] = [];
  let visits = first;
  while (visits.length > 0) {
    const located = await Promise.all(visits.map((visit) => locateAll(walk, visit)));
    const level: Level = { next: [], misses };
    for (const one of located) scanLocated(walk, one, level);
    visits = level.next;
  }
  return misses.sort((a, b) => compareOrder(a.order, b.order));
}

function compareOrder(a: readonly number[], b: readonly number[]): number {
  const at = a.findIndex((index, i) => index !== b[i]);
  return at === -1 ? a.length - b.length : a[at]! - (b[at] ?? -1);
}

/** Note what a text defines and imports, and list what it names. */
function visitsOf(walk: Walk, source: string, from: TextPlace): readonly Visit[] {
  const { targets, imports, names } = scanText(source, walk.store);
  for (const name of names) walk.names.add(name);
  // Only a registry can resolve what `%load_json` names (sjc D4); without one the names are never read.
  if (walk.registry !== undefined) for (const name of loadJsonStdlibNames(source)) walk.jsonNames.add(name);
  for (const path of imports) {
    walk.imports.add(path);
    // Code review: the registration of an `!import` reads `walk.names` before the later texts are scanned, so a name
    // that one of them defines is missed. Revisit if a computed `!import` argument is defined in another file than the
    // one that imports it.
    if (!isComputed(path, walk.names)) from.paths.addImportFile(path);
  }
  return targets.map((target, i) => ({ target, source, from, callers: from.callers, order: [...from.order, i] }));
}

/** Look for one target in each of its folders. */
async function locateAll(walk: Walk, named: Visit): Promise<Located> {
  const settled = await Promise.allSettled(foldersOf(named).map((folder) => locate(walk, named, folder)));
  const found = settled.flatMap((result) => (result.status === 'fulfilled' ? [result.value] : []));
  const failed = settled.find((result) => result.status === 'rejected');
  return { named, found, error: failed?.reason };
}

/** Scan the texts that one target names, and add what they name to the next level. */
function scanLocated(walk: Walk, { named, found, error }: Located, level: Level): void {
  if (found.length === 0) {
    level.misses.push({ ...named, error });
    return;
  }

  // Only one of several is the one that runs, and the scan cannot tell which.
  // Code review: `found` counts the undefined results of locate(), so one real file plus one undefined is treated as
  // ambiguous (tolerated). Revisit if a body include must stay strict when another caller folder is offline, in a
  // library or already visited.
  const mode = found.length > 1 ? 'tolerated' : 'strict';
  for (const [i, file] of found.entries()) if (file !== undefined) scanFound(walk, named, { file, i, mode }, level);
}

/**
 * The folders that a target is looked up in: that of its text, and for a body those of its callers too. No relative
 * path names anything in a library folder (#228), so a caller that is one is left out.
 */
function foldersOf({ target, from, callers }: Visit): readonly NFolder[] {
  const own = from.paths.currentFolder;
  if (!target.inBody || !isRelative(target.url)) return [own];

  return distinct([own, ...callers.filter((folder) => !isLibraryFolder(folder))]);
}

function distinct(folders: readonly NFolder[]): readonly NFolder[] {
  return [...new Map(folders.map((folder) => [folderId(folder), folder])).values()];
}

function modeOf(target: Target, from: TextPlace): Mode {
  if (from.mode !== 'strict') return from.mode;

  const inLibrary = isLibraryFolder(from.paths.currentFolder) && isRelative(target.url);
  return target.directive === DIRECTIVE.theme || inLibrary ? 'tolerated' : 'strict';
}

/** {@link locateNew}, unless the same search has failed and no archive was imported since. */
async function locate(walk: Walk, named: Visit, folder: NFolder): Promise<Found | undefined> {
  // The host answers for an offline text, and its answer costs nothing.
  if (named.from.mode === 'offline') return locateNew(walk, named, folder);

  const { importCount } = named.from.paths;
  const search = JSON.stringify([folderId(folder), named.target.url]);
  const known = walk.failures.get(search);
  if (known?.importCount === importCount) throw known.error;

  try {
    return await locateNew(walk, named, folder);
  } catch (error) {
    // A cycle is a fault of the chain that led here, and another chain may have none.
    if (!(error instanceof CircularIncludeError)) walk.failures.set(search, { importCount, error });
    throw error;
  }
}

/**
 * The file that a target names from `folder`: the first place that the host holds, or else the first that answers.
 * Undefined when there is nothing more to do.
 * @throws the failure of the first place.
 */
async function locateNew(walk: Walk, named: Visit, folder: NFolder): Promise<Found | undefined> {
  const { target, from } = named;
  const files = from.paths.withCurrentDir(folder).candidates(target.url);
  const hosted = firstHeld(walk.base, files);
  if (hosted !== undefined) return { ...hosted, hosted: true, caller: folder };
  if (from.mode === 'offline' || (isLibraryFolder(folder) && isRelative(target.url))) return undefined;
  if (files.length === 0) throw noFileError(target, from.chain, folder.kind === 'zip');

  const file = await fetchFirst(walk, named, files);
  return file === undefined ? undefined : { ...file, hosted: false, caller: folder };
}

/**
 * Ask for each of `files` until one answers. Undefined for a block of a file that is above this text: the text is here.
 * @throws CircularIncludeError the file itself is above this text.
 * @throws the failure of the first file, when none answers.
 */
async function fetchFirst(
  walk: Walk,
  { target, source, from }: Visit,
  files: readonly InputFile[],
): Promise<FoundFile | undefined> {
  const errors: unknown[] = [];
  for (const file of files) {
    const [key] = file.keys;
    if (from.visited.has(fileId(file))) {
      // `file!0` may include `file!1`: they are two includes (`TContext.java:1114-1120`).
      if (target.selected) return undefined;
      throw new CircularIncludeError(key, [...from.chain]);
    }
    try {
      const content = await requestFor(walk, file, source);
      walk.store.set(key, content);
      return { file, key, content };
    } catch (error) {
      walk.store.fail(key, error);
      errors.push(error);
    }
  }
  throw errors[0];
}

/**
 * The text of one place. A file named twice is requested once, under its normalised path; a target that leaves the
 * page is only ever itself.
 */
function requestFor(walk: Walk, file: InputFile, source: string): Promise<string> {
  const { requests } = walk;
  const [key] = file.keys;
  const asWritten = requests.get(key);
  if (asWritten !== undefined) return asWritten;

  // Code review: sprite-split stdlib content is built from the first text that asks for a file, and shared with later
  // askers. Revisit if two texts use different sprites of one stdlib file.
  const id = networkUrlOf(key) === undefined ? fileId(file) : key;
  const request = requests.get(id) ?? ask(walk, key, source);
  for (const name of [key, id]) requests.set(name, request);
  return request;
}

async function ask(walk: Walk, key: string, source: string): Promise<string> {
  const stdlib = stdlibPathOf(key);
  if (stdlib !== undefined) return bundledContent(walk, key, stdlib, source);
  if (walk.asked.size >= MAX_FILES) throw tooManyFilesError(key, MAX_FILES);

  walk.asked.add(key);
  return walk.request(key);
}

/** The channel that comes after the host's own two, an exact key and `getPumlResource` (si8 ADR-4). */
async function bundledContent(walk: Walk, key: string, stdlib: string, source: string): Promise<string> {
  const { registry, extraSpriteNames } = walk;
  const content =
    registry === undefined ? undefined : await stdlibContentFor(registry, stdlib, source, extraSpriteNames);
  if (content === undefined) throw new StdlibNotBundledError(key, stdlib, registry !== undefined);

  return content;
}

/** Why one more text is not scanned. */
function limitError({ texts }: Walk, key: string, { chain }: TextPlace): Error | undefined {
  if (chain.length >= MAX_DEPTH) return tooDeepError(key, chain, MAX_DEPTH);
  const isFull = stdlibPathOf(key) === undefined && texts.size >= MAX_FILES;
  return isFull ? tooManyFilesError(key, MAX_FILES) : undefined;
}

/** Scan the text of a found file, in the folder that it moves to (decision D4 of `plans/include-resolution`). */
function scanFound(walk: Walk, named: Visit, { file, i, mode: ambiguity }: FoundText, level: Level): void {
  const { target, from } = named;
  const { key, content, caller } = file;
  // A theme runs in the folder of its `!theme` line (`TContext.java:995`), and a url does not move the folder.
  const folder = target.directive === DIRECTIVE.theme ? caller : (file.file.parentFolder ?? caller);
  const mode = file.hosted ? 'offline' : ambiguity === 'strict' ? modeOf(target, from) : ambiguity;
  const scan = JSON.stringify([key, folderId(folder), mode]);
  if (walk.scanned.has(scan)) return;

  const error = limitError(walk, key, from);
  if (error !== undefined) {
    level.misses.push({ ...named, error });
    return;
  }

  walk.scanned.add(scan);
  if (stdlibPathOf(key) === undefined) walk.texts.add(scan);
  walk.folders.set(folderId(folder), folder);
  const place: TextPlace = {
    paths: from.paths.withCurrentDir(folder),
    callers: distinct([caller, ...from.callers]),
    visited: new Set([...from.visited, fileId(file.file)]),
    chain: [...from.chain, key],
    mode,
    order: [...named.order, i],
  };
  for (const visit of visitsOf(walk, content, place)) level.next.push(visit);
}
