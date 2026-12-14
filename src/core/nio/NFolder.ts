/**
 * A folder that paths are looked up in, and the file that such a lookup names.
 *
 * Upstream opens files. Here a lookup answers with the keys of the synchronous {@link IncludeStore}, because the I/O
 * happened before the interpreter ran (`tim/IncludeStore.ts`).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/NFolder.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/InputFile.java
 */

/** One place where a path may live, whether or not the store holds it. */
export interface InputFile {
  /** Store keys that name this one place, in order. The first is the one a fetcher is asked for. */
  readonly keys: readonly [string, ...string[]];
  /**
   * What an include is remembered by: the normalised path (`SFile#getCanonicalFile`, `TContext.java:1112-1114`), or
   * the name as written for a scheme of the host's own (`repo:x`). Undefined for a url, an archive entry and a stdlib
   * file: none is an `SFile`, so none is ever remembered.
   */
  readonly identity: string | undefined;
  /** Where the relative paths of this file resolve. Undefined for a url or a host's own name, neither of which moves the folder. */
  readonly parentFolder: NFolder | undefined;
}

export interface NFolder {
  readonly kind: 'regular' | 'zip' | 'stdlib';
  /** The path of the folder; with `kind`, it tells two folders apart. */
  readonly path: string;
  /** The place `path` names from here, or undefined when it can name no file. */
  getInputFile(path: string): InputFile | undefined;
}

/** A relative path names nothing that a library holds (#228), so its folder is left out of each search for one. */
export function isLibraryFolder(folder: NFolder): boolean {
  return folder.kind === 'stdlib';
}

/** How a path from the root, and one from the home folder, begin. */
export const ROOT = '/';
export const HOME = '~/';

export const PARENT_SEGMENT = '..';

/** Whether a normalised path starts above the folder it is relative to. */
export function climbsOut(normalized: string): boolean {
  return normalized === PARENT_SEGMENT || normalized.startsWith(`${PARENT_SEGMENT}/`);
}

/**
 * No empty or "." segment, ".." removing the segment before it, no leading slash.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/NFolderZip.java#normalize
 */
export function normalizeSegments(path: string): string {
  const result: string[] = [];
  for (const segment of path.split('/')) {
    if (segment === '' || segment === '.') continue;

    const last = result[result.length - 1];
    if (segment === PARENT_SEGMENT && last !== undefined && last !== PARENT_SEGMENT) result.pop();
    else result.push(segment);
  }
  return result.join('/');
}

/**
 * Everything before the last slash, or the empty string.
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/InputFileZip.java#getParentFrom
 */
export function parentFrom(entryName: string): string {
  const idx = entryName.lastIndexOf('/');
  return idx <= 0 ? '' : entryName.substring(0, idx);
}
