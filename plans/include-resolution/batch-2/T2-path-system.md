# T2: port `PathSystem` and its folders

Decisions: D1, D2, D3. Nothing calls the new code yet.

## Read-set (at `b066ee08c`)

- `nio/PathSystem.java`, whole: `getInputFile`, `withCurrentDir`, `addImportFile`, and the comments on the shared list
- `nio/NFolderRegular.java`, `NFolderZip.java` (`normalize`), `NFolderStdlib.java`, `InputFileStdlib.java`
- `src/core/tim/IncludeStore.ts` (`stdlibPathOf`, `getPumlResource`)
- `measurements/prototype.patch`, `src/core/nio/PathSystem.ts`: the rules are right, the form is not

## Interface outputs (names may change within the size limits)

```ts
interface InputFile {
  /** Store keys that name this one place, in order. The first is the one a fetcher is asked for. */
  readonly keys: readonly string[];
  /** The normalised path; undefined for a url, an archive entry and a stdlib file, which are never remembered. */
  readonly identity: string | undefined;
  /** undefined for a url, which does not move the folder. */
  readonly parentFolder: NFolder | undefined;
}
class PathSystem {
  readonly currentFolder: NFolder;
  withCurrentDir(folder: NFolder): PathSystem; // shares the archive list
  addImportFile(path: string): void;
  candidates(path: string): readonly InputFile[]; // the search, before anything is opened
  getInputFile(store: IncludeStore, path: string): FoundFile | undefined; // { file, content }
}
```

## Task

1. Write the unit tests first, one per row of D2's table and per rule of D3.
2. Port the classes, each with its `@see`. Browser-safe: no `node:path`.
3. Run `npm run catalog`. Commit: `feat(nio): port PathSystem over the include store`, footer `Refs: #237`.

## Acceptance

- Given the folder `lib`, when `../c.iuml` is resolved, then its key is `c.iuml`, and `./a.iuml` at the root has the
  keys `./a.iuml` and `a.iuml` with one identity.
- Given the folder `lib`, when `https://h/x`, `HTTPS://h/x`, `repo:x`, `/x` or `~/x` is resolved, then no key starts
  with `lib/`. Given `::x`, then the key is `x` and no archive is searched.
- Given an archive folder, when a path climbs past its root, then that archive offers no key, and no candidate is a
  local file. Given the store key `arch.zip/../x`, then nothing finds it.
- Given a `PathSystem` derived by `withCurrentDir`, when it registers an archive, then the original sees it.

Observability: N/A. Rollback: Reversible.
