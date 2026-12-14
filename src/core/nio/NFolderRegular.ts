/**
 * A folder beside the diagram. Its store keys are paths from the folder of the diagram, which is the empty path.
 *
 * Not ported: the folders of the `plantuml.include.path` and `java.class.path` properties, which a library has none of.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/NFolderRegular.java
 */
import {
  HOME,
  PARENT_SEGMENT,
  ROOT,
  climbsOut,
  normalizeSegments,
  parentFrom,
  type InputFile,
  type NFolder,
} from './NFolder.js';

/** A file beside the diagram always has a path to be remembered by. */
export interface RegularFile extends InputFile {
  readonly identity: string;
}

/** `path` with its segments normalised; a path from the root or the home folder stays one. */
function canonicalPath(path: string): string {
  if (path.startsWith(HOME)) return HOME + normalizeSegments(path.substring(HOME.length));
  if (!path.startsWith(ROOT)) return normalizeSegments(path);

  // The parent of the root is the root.
  let rest = normalizeSegments(path);
  while (climbsOut(rest)) rest = rest.substring(PARENT_SEGMENT.length + 1);
  return ROOT + rest;
}

function parentOf(canonical: string): string {
  const parent = parentFrom(canonical);
  return parent === '' && canonical.startsWith(ROOT) ? ROOT : parent;
}

export class NFolderRegular implements NFolder {
  readonly kind = 'regular';
  readonly path: string;

  constructor(dir = '') {
    this.path = dir;
  }

  /** The path as written comes first, so that a target named in the diagram keeps the key it was written with. */
  getInputFile(path: string): RegularFile | undefined {
    const joined = this.path !== '' && !path.startsWith(ROOT) && !path.startsWith(HOME);
    const canonical = canonicalPath(joined ? `${this.path}/${path}` : path);
    if (canonical === '' || canonical === ROOT || canonical === HOME) return undefined;

    return {
      keys: joined || path === canonical ? [canonical] : [path, canonical],
      identity: canonical,
      parentFolder: new NFolderRegular(parentOf(canonical)),
    };
  }
}
