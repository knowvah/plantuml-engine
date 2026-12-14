/**
 * A folder inside a stdlib library, reached by `!include <lib/x>`.
 *
 * The folder of `<lib/x>` is `lib/x` itself, not `lib`: `InputFileStdlib#getParentFolder` returns
 * `getSubfolder(stdlibPath)`. So a relative path in a library file names nothing that a library holds (#228).
 *
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/NFolderStdlib.java
 * @see ~/git/plantuml/src/main/java/net/sourceforge/plantuml/nio/InputFileStdlib.java#getParentFolder
 */
import { normalizeSegments, type InputFile, type NFolder } from './NFolder.js';

export class NFolderStdlib implements NFolder {
  readonly kind = 'stdlib';
  private readonly stdlib: string;
  private readonly pathInsideStdlib: string;

  constructor(stdlib: string, pathInsideStdlib = '') {
    this.stdlib = stdlib;
    this.pathInsideStdlib = pathInsideStdlib;
  }

  get path(): string {
    return `${this.stdlib}/${this.pathInsideStdlib}`;
  }

  /** The folder of `<fullname>`. Upstream lowercases the name first (`PathSystem#getInputFile`). */
  static of(fullname: string): NFolderStdlib {
    const full = fullname.toLowerCase();
    const slash = full.indexOf('/');
    if (slash === -1) return new NFolderStdlib(full);

    return new NFolderStdlib(full.substring(0, slash), normalizeSegments(full.substring(slash + 1)));
  }

  /** `Path#resolve` of an absolute path is that path, which no library holds. */
  getInputFile(path: string): InputFile | undefined {
    if (path.startsWith('/')) return undefined;

    const entry = normalizeSegments(`${this.pathInsideStdlib}/${path}`);
    return {
      keys: [`<${this.stdlib}/${entry}>`],
      identity: undefined,
      parentFolder: new NFolderStdlib(this.stdlib, entry),
    };
  }
}
