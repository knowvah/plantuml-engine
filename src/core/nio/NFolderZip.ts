/**
 * A folder inside an archive that `!import` registered. The port has no zip reader: the host puts the entries of
 * `arch.zip` in the store under the keys `arch.zip/<entry>`.
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/NFolderZip.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/InputFileZip.java
 */
import { climbsOut, normalizeSegments, parentFrom, type InputFile, type NFolder } from './NFolder.js';

export class NFolderZip implements NFolder {
  readonly kind = 'zip';
  private readonly zipFile: string;
  /** Relative, forward slashes, no leading slash. */
  private readonly pathInsideZip: string;

  constructor(zipFile: string, pathInsideZip = '') {
    this.zipFile = zipFile;
    this.pathInsideZip = pathInsideZip;
  }

  get path(): string {
    return `${this.zipFile}/${this.pathInsideZip}`;
  }

  /**
   * No archive holds an entry above its root, so such a path names no file. Joined to a key it would name a file
   * beside the archive.
   */
  getInputFile(path: string): InputFile | undefined {
    const entry = this.toZipEntryName(path);
    if (entry === '' || climbsOut(entry)) return undefined;

    return {
      keys: [`${this.zipFile}/${entry}`],
      identity: undefined,
      parentFolder: new NFolderZip(this.zipFile, parentFrom(entry)),
    };
  }

  /** @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/NFolderZip.java#toZipEntryName */
  private toZipEntryName(child: string): string {
    const slashed = child.replaceAll('\\', '/');
    return normalizeSegments(slashed.startsWith('/') ? slashed : `${this.pathInsideZip}/${slashed}`);
  }
}
