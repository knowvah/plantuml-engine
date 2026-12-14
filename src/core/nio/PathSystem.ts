/**
 * Where a path named by `!include`, `!includesub`, `!import`, `!theme` or `puml.read` is looked up: in the current
 * folder, then in each archive that `!import` registered.
 *
 * Upstream opens the first file that exists. Here the search and the read are two steps: {@link candidates} lists the
 * places in order, and {@link getInputFile} takes the first one the store holds. The prefetch walk needs the list, to
 * request the places that the interpreter will look in.
 *
 * A `PathSystem` is immutable, except for the list of archives. Every `PathSystem` derived from the same root shares
 * that list, so that an import stays effective for the rest of the diagram, whatever the include depth
 * (`PathSystem.java`, `importedFolders`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/PathSystem.java
 */
import { isUrlTarget, stdlibPathOf, type IncludeStore } from '../tim/IncludeStore.js';
import { HOME, ROOT, isLibraryFolder, type InputFile, type NFolder } from './NFolder.js';
import { NFolderRegular } from './NFolderRegular.js';
import { NFolderStdlib } from './NFolderStdlib.js';
import { NFolderZip } from './NFolderZip.js';

/**
 * Any other scheme (`repo:x`): a name that only the host's fetcher understands. It is never joined to a folder, and
 * for the rest it is a file, as upstream's last branch takes it. Two letters at least: `c:/x` is a path.
 */
const RE_SCHEME = /^[a-z][a-z0-9+.-]+:(?!:)/iu;

/** Non-standard syntax: from the launch folder of the process. */
const FROM_LAUNCH_FOLDER = '::';

/** A library has no process folder of its own, so this is the folder of the diagram. */
const LAUNCH_FOLDER = new NFolderRegular();

/** What {@link PathSystem.getInputFile} found. */
export interface FoundFile {
  readonly file: InputFile;
  /** The one of `file.keys` that the store holds. */
  readonly key: string;
  readonly content: string;
}

/** The text that `store` holds under `key`, by either of the channels of a stdlib file. */
function contentOf(store: IncludeStore, key: string): string | undefined {
  const stdlib = stdlibPathOf(key);
  return store.get(key) ?? (stdlib === undefined ? undefined : store.getPumlResource?.(stdlib));
}

/** The first of `files` that `store` holds. The interpreter and the prefetch walk both ask here, so they agree. */
export function firstHeld(store: IncludeStore, files: readonly InputFile[]): FoundFile | undefined {
  // Code review: the include lookup calls IncludeStore.get() once per candidate key and never has(), so an expensive
  // get() runs several times per include. Revisit if a store does real work in get().
  for (const file of files)
    for (const key of file.keys) {
      const content = contentOf(store, key);
      if (content !== undefined) return { file, key, content };
    }
  return undefined;
}

/** `File#getName`. */
function fileName(path: string): string {
  return path.substring(path.lastIndexOf(ROOT) + 1);
}

function present(files: readonly (InputFile | undefined)[]): readonly InputFile[] {
  return files.filter((file) => file !== undefined);
}

export class PathSystem {
  readonly currentFolder: NFolder;
  private readonly importedFolders: Map<string, readonly NFolderZip[]>;

  /** @param importedFolders the shared list, by archive name; only {@link withCurrentDir} passes one. */
  constructor(currentFolder: NFolder = LAUNCH_FOLDER, importedFolders = new Map<string, readonly NFolderZip[]>()) {
    this.currentFolder = currentFolder;
    this.importedFolders = importedFolders;
  }

  withCurrentDir(folder: NFolder): PathSystem {
    return new PathSystem(folder, this.importedFolders);
  }

  /** How many archives are registered. It only grows. */
  get importCount(): number {
    return this.importedFolders.size;
  }

  /**
   * Register an archive, as `TContext#executeImport` finds it (`TContext.java:800-801`): like an included file when
   * that is a regular one, and otherwise from the launch folder. The store cannot tell which of the two exists, so
   * both are registered. A stdlib file and a url are never archives.
   *
   * An archive whose file name is already registered is left out, whatever its folder: upstream compares
   * `zipFile.getName() + "!" + pathInsideZip` (`PathSystem.java:446-452`, `NFolderZip.java#toString`).
   */
  addImportFile(path: string): void {
    // Code review: a scheme path such as `repo:x` returns silently from addImportFile, where upstream throws `Cannot
    // import`. Revisit if the store can tell whether an archive exists (D3, import-missing).
    if (stdlibPathOf(path) !== undefined || RE_SCHEME.test(path)) return;

    const found = this.candidates(path).map((file) => file.identity);
    if (path.startsWith(FROM_LAUNCH_FOLDER)) return this.register(found);

    this.register([...found, LAUNCH_FOLDER.getInputFile(path)?.identity]);
  }

  /**
   * The search, before anything is opened: every place `path` may live, in the order they are tried.
   * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/PathSystem.java#getInputFile
   */
  candidates(path: string): readonly InputFile[] {
    if (path.startsWith(FROM_LAUNCH_FOLDER)) return this.fromLaunchFolder(path);

    const stdlib = stdlibPathOf(path);
    if (stdlib !== undefined) return [{ keys: [path], identity: undefined, parentFolder: NFolderStdlib.of(stdlib) }];
    if (isUrlTarget(path)) return [{ keys: [path], identity: undefined, parentFolder: undefined }];
    if (RE_SCHEME.test(path)) return [{ keys: [path], identity: path, parentFolder: undefined }];

    // The home branch returns before the archives are searched.
    if (path.startsWith(HOME)) return present([LAUNCH_FOLDER.getInputFile(path)]);

    const here = this.currentFolder.getInputFile(path);
    // A library folder never answers null, so upstream returns before the archives there too.
    if (isLibraryFolder(this.currentFolder)) return present([here]);
    return present([here, ...[...this.importedFolders.values()].flat().map((zip) => zip.getInputFile(path))]);
  }

  /** The first place that `store` holds. */
  getInputFile(store: IncludeStore, path: string): FoundFile | undefined {
    return firstHeld(store, this.candidates(path));
  }

  /** @param places where the one archive may be. */
  private register(places: readonly (string | undefined)[]): void {
    const zipFiles = [...new Set(places.filter((place) => place !== undefined))];
    const [first] = zipFiles;
    if (first === undefined || this.importedFolders.has(fileName(first))) return;

    this.importedFolders.set(
      fileName(first),
      zipFiles.map((zip) => new NFolderZip(zip)),
    );
  }

  private fromLaunchFolder(path: string): readonly InputFile[] {
    const written = path.substring(FROM_LAUNCH_FOLDER.length);
    const file = LAUNCH_FOLDER.getInputFile(written.startsWith(ROOT) ? written.substring(1) : written);
    return file === undefined ? [] : [{ ...file, keys: [file.identity, path] }];
  }
}
