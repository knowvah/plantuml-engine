# Decisions (iwb)

## Auto-confirmed (unattended)

The maintainer decided that async `render()` and the playground must draw `archimate`, and that its nested style files
must resolve by name (#228, 2026-11-23). Everything below was decided by the planner on 2026-12-13 and is open to audit.
Java citations are to the pinned sha `b066ee08c` (`oracle/pin.json`), under `src/main/java/net/sourceforge/plantuml/`.

### D1: in bundle text, the walk ignores relative include targets

**Amended below for theme bodies.** Where this section says that the jar resolves none, or that the fetcher is no longer
asked, it speaks of text reached by `!include <…>` only.

- **Decision.** When the walk scans text that came from a registered stdlib bundle, it skips a target that is neither
  `<bundle/…>` nor `http(s)://`. No fetch is made and nothing is stored. All other targets behave as today.
- **Why it is faithful.** The jar moves its current folder into the library when it opens a stdlib include
  (`tim/TContext.java:1091`), but `InputFileStdlib#getParentFolder` (`nio/InputFileStdlib.java`) returns
  `getSubfolder(stdlibPath)`: the file's own path, not its parent. So `themes/shared_style.puml` in `archimate/Archimate`
  is looked up as `archimate/archimate/themes/shared_style`. `Stdlib#newInputStream` (`preproc/Stdlib.java:565-569`)
  wraps the missing data in a `ByteArrayInputStream`, which throws, and the page says `Fatal parsing error`.
- **Evidence.** A census of `assets/stdlib` found 17 relative includes, in `archimate`, `osa2` and `material7.4.47`.
  Under the jar's rule none of them names an existing file. Oracle renders of live ones (`local`, `localseq`, `themelocal`,
  `osa2`) are all error pages.
- **How it meets the ruling.** `<archimate/themes/shared_style>` is looked up as a key in the bundle, never as a path.
  That already works once the walk stops failing, for the root file, the sequence file and all five themes. The ruling also
  allowed breaking some `!if` behaviour. This breaks none: the interpreter still evaluates the `!if`.
- **Consequence.** A caller's `fetcher` is no longer asked for a relative target named by bundle text. Someone who set
  `$ARCH_LOCAL` and served a local `themes/shared_style.puml` through a fetcher now gets an error page, as in the jar. An
  entry in their `includeStore` still works, because the interpreter reads that store directly.
- **Rejected.**
  - (b) Resolve the relative target to its sibling in the bundle (`archimate/themes/shared_style`) and let the interpreter
    use it. It would draw `$ARCH_LOCAL = %true()` diagrams that the jar refuses. The ruling does not ask for that, and the
    project mirrors upstream bugs. It would also pre-empt #247, which owns the current-folder port.
  - (c) Issue option 1, leave every walk miss to the interpreter. It removes the public typed errors for the user's own
    source, which the ruling did not ask for.
  - (d) Keep fetching but tolerate the failure. It sends a pointless request per render, and a server that answers every
    path with an HTML page would put that page in the store.

#### D1 amendment, 2026-12-13 (execution): a stdlib *theme* body resolves in the caller's folder

- **Finding.** D1 holds for text reached by `!include <…>`, but not for text reached by `!theme x from <…>`.
  `EaterTheme#getNewImportedFiles` returns the caller's `pathSystem` unchanged, and `TContext#executeTheme`
  (`tim/TContext.java:995`) evaluates the theme body in it. A relative include in a stdlib theme is therefore looked up
  beside the user's diagram.
- **Evidence.** Oracle render of `!global $ARCH_LOCAL = %true()` / `!theme archimate-saturated from <archimate/themes>` /
  `rectangle B`. With a `shared_style.puml` beside the diagram that draws `rectangle FROM_USER_FOLDER`, the jar draws both
  boxes. Without it, the jar prints an error page. Control: `Archimate.puml` by `!include`, with
  `themes/shared_style.puml` beside the diagram, is an error page either way, as D1 says.
- **Decision.** The walk tracks whose folder a text resolves in. Reached by `!include <…>`: relative targets are skipped
  (D1). Reached by `!theme … from <…>` in the user's own text: relative targets are still requested, as before this
  mission, but a miss is tolerated, so it no longer ends the walk before its siblings. Reached by `!theme` from inside an
  included bundle file: skipped, because the folder is already the library's.
- **Why not skip there too.** It would refuse a diagram that the jar draws and that this port draws today. No library
  forces that divergence, so `CLAUDE.md` says to mirror.
- **Cost.** A render with an archimate theme still sends one request for `shared_style.puml`, as it does today. The
  acceptance lines "the fetcher is never called" (T2) are narrowed to that one request, for theme rows only.
- **Stop conditions 1 and 5** are met by the letter. The execution prompt halts only when there is no way to carry on.

### D2: the interpreter does not change

- **Decision.** `src/core/tim/IncludeExecutor.ts` stays as it is. With `$ARCH_LOCAL = %true()` the render ends on our error
  page, `Cannot resolve !include 'themes/shared_style.puml'`.
- **Why.** The jar also ends on an error page there. Where the stock jar errors and we render our own, the row is conformant
  (project `CLAUDE.md`, ruling 2026-10-10).
- **If the maintainer wants it drawn instead,** that is rejected option (b), and it needs a signed divergence.

### D3: targets in the user's own source keep today's contract

- **Decision.** A missing relative include in the user's source, or in a file fetched for it, still rejects with its typed
  error, even in a dead `!if` branch.
- **Why.** The ruling covers the library's includes. The dead-branch case for user files is a recorded limit
  (`DIVERGENCES.md`, "The prefetch OVER-FETCHES") and has its own test (`tests/unit/include-resolver.test.ts:191`).

### D4: sprite artwork stays with #227

- **Decision.** The playground draws `archimate` boxes and labels without their icons, as its docs already say. T2 measures
  0 diffs with the sprite asset store supplied, so the remaining difference is known to be #227 alone.

## Operational readiness

- **Observability.** N/A: a library with no service. A failure shows as the library's include error page.
- **Rollback.** Reversible: revert the squash commit.
- **Scale.** One string test per include line in bundle text. One request fewer per archimate render, unless it names a
  theme (D1 amendment).
- **Failure modes.** A bundle with a live relative include shows `Cannot resolve !include '<path>'`. The fix is to use the
  bracketed form in the bundle, or to put the file in `includeStore`.
- **Backwards compatibility.** No type or signature changes. See D1, "Consequence".

## Documentation that disagrees with the code

1. `src/core/include-resolver.ts:31-33` and `DIVERGENCES.md` (near line 602) say `!include $path` "is not prefetched" and
   can be supplied through `includeStore`. The code does try to fetch the literal `$path`, and rejects, even when the store
   holds the real file (measured 2026-12-13). Only `!theme` skips computed names. Out of scope here: T4 files it.
2. `src/core/include-resolver-errors.ts` and others cite `~/git/plantuml`. The checkout is `~/git/knowvah/plantuml`. Left
   alone.
