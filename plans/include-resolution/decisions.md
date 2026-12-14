# Decisions

Java citations are to `b066ee08c`, under `src/main/java/net/sourceforge/plantuml/`. Probe names are the case names in
`measurements/make-probes.py`.

**D1. Port `PathSystem` and its folders to `src/core/nio/`, under their upstream names.**

- _Context:_ the interpreter, the theme loader, `puml.read` and the walk all need the same lookup. Upstream has one
  class for it, `nio/PathSystem.java`, over `NFolderRegular`, `NFolderZip` and `NFolderStdlib`.
- _Decision:_ port those four over the `IncludeStore`. The search yields an ordered list of places, each with its store
  keys, its identity and its parent folder. `getInputFile` takes the first place the store holds. The walk uses the same
  list to decide what to request. A `PathSystem` is immutable, except for the archive list, which every derived one
  shares, as upstream documents (`PathSystem.java`, `importedFolders`).
- _Consequences:_ the interpreter and the walk cannot disagree on a key. `IncludeExecutor` holds the current
  `PathSystem`.

**D2. Store keys are paths from the diagram's folder.**

| Named in | Written | Keys, in order | Upstream |
|---|---|---|---|
| the diagram | `./a.iuml` | `./a.iuml`, then `a.iuml` | `NFolderRegular#getInputFile` |
| `lib/a.iuml` | `../c.iuml` | `c.iuml` | same, after `withCurrentDir` |
| anywhere | `/x`, `~/x` | as written, then normalised | `PathSystem.java`, the `~/` branch |
| anywhere | `::x`, `::/x` | `x`, then as written; archives are not searched | the `::` branch |
| anywhere | `https://…`, `repo:x` | as written, never joined to a folder | the url branch; other schemes are our fetcher seam |

- The identity is the normalised path, so `./a.iuml` and `a.iuml` are one file (`ident-dot`, `ident-nested`).
- There is no fallback to the old flat key. `nest-root-only` (the file is only beside the diagram) is an error in the
  jar. Today we draw it.
- The url test ignores case, as today (`HTTPS://…`), because `fetch` does.

**D3. An archive is a prefix, and nothing leaves it.**

- `!import arch.zip` registers `arch.zip`, resolved in the current folder first and then from the root
  (`TContext.java:800-803`). Its argument is expanded (`import-computed`).
- Entry names are normalised as `NFolderZip#normalize` does, and `/x` is the archive's root (`zip-abs`). A name that
  still starts with `..` has no key. Without that rule the prototype read `arch.zip/../outside.iuml` as a local file
  (`zip-escape`).
- Inside an archive: that archive at the current folder, then each archive's root (`zip-root-relative`), never a local
  file (`zip-no-local`).
- A file from an archive is never remembered, because it is no `SFile` (`TContext.java:1112-1114`): including it twice
  draws it twice, and `!include_once` does not complain (`zip-twice`, `zip-once`).
- `!import` of a missing file or of a folder still does not throw: the store cannot tell. That is the existing entry in
  `DIVERGENCES.md`.

**D4. What moves the folder.**

| Text | Its folder | Upstream |
|---|---|---|
| a file reached by `!include` or `!includesub file!X` | its parent | `TContext.java:1141`, `:865` |
| a url | the caller's | the url branch leaves `pathSystem` alone; measured |
| a theme, from any place | the caller's | `EaterTheme#getNewImportedFiles`, `TContext.java:995` |
| `<lib/x>` | `lib/x` itself, not its parent (#228) | `InputFileStdlib#getParentFolder` |
| a procedure body or a replayed `!startsub` block | the folder where it runs | `proc-caller`, `sub-replay-folder` |

The theme file itself is looked up through the `PathSystem` (`theme/ThemeUtils.java:191`, `:231`), and so is `puml.read`
(`TContext.java:947`).

**D5. `executeInclude`'s three branches differ, and so do ours.**

| | local file | url | `<lib/x>` |
|---|---|---|---|
| selector | used | used | ignored (`getReaderStdlibInclude` passes none) |
| selector finds no block | `cannot include what!suf` | includes nothing | — |
| remembered | yes | no | no |

- Measured with the jar: a url with `!zz` draws the rest of the diagram, and `<C4/C4_Context>!7` draws.
- The remembered pair keeps "no selector" apart from every selector: `sel-none-then-0` draws the block twice.
- A file with an `@start` line is read through `ReadFilterMergeLines`, then `UncommentReadLine`
  (`DiagramDetector.java:111-113`): `block-merge`, `block-uncomment`. `!includesub` reads in the other order
  (`TContext.java:871-873`).
- `ReadLineWithYamlHeader` drops a leading `---` header from any included text (`yaml-frag`, `yaml-block`).

**D6. The walk scans each text in the folder it will run in.**

- It carries a `PathSystem`. This replaces `TextOrigin`: a stdlib folder is the old `stdlib`, and a theme body runs in
  the caller's folder.
- For each target it looks for any key the store holds. Otherwise it requests each place in order, and the first error
  is the one it reports.
- In a procedure, function or `!startsub` body it requests the target in the text's own folder and in each caller's, and
  fails only if all of them do.
- Text from a url or a theme depends on the caller's folder, so it is scanned once per folder, and fetched once.
- A text that the host supplied is scanned for names, imports and other texts the host supplied. Nothing is fetched for
  it, as today.
- After the targets of one text settle, a failed relative target is tried again if an included file registered an
  archive in the meantime (`zip-nested-import`).
- Relative targets of stdlib text stay tolerated (#228). So do those of a stdlib theme.

**D7. A computed target is requested as written, and its failure is left to the interpreter (#352).**

- A target is computed when it contains `$name`, `%name(`, or a whole word that a scanned text defines (`!define LIB x`,
  `!lib = "x"`). `%20` is none of these.
- _Why not skip it,_ as the issue suggests: `!include a$b.iuml` and `!lib = "lib"` with `!include lib/a.iuml` are
  literal paths that the jar draws and we draw today (`dollar-file`, `bare-var`). A text scan cannot tell. Skipping
  lost both.
- _Cost:_ one wasted request for a name that is really computed, as today.
- A relative miss is also tolerated when an `!import` argument is computed (`import-computed`).

**D8. A selector that names a file above it is not a cycle.** `self.iuml!0` may include `self.iuml!1` (`sel-self`): they
are two includes. `CircularIncludeError` stays for a target without a selector (S3).

**D9. Findings that are filed, not fixed.**

| Id | Finding | Evidence | Label |
|---|---|---|---|
| S1 | `DiagramExtractor#checkUid` uses the selector as a regular expression. Ours escapes it | `sel-regex`. `[` is an error on both sides | `queue:ready` |
| S2 | A line ending in `\` in an included file without `@start` is merged after preprocessing, by `UmlSource#loadInternal`. Ours is a syntax error | `frag-merge` | `queue:ready` |
| S3 | `render()` rejects a file that includes itself with `CircularIncludeError`. The jar skips the second include, and `renderSync` draws it. The error is public API | `self-plain` | `needs-ruling` |
| S4 | `!includesub https://…!X`: the jar always ends in `Fatal parsing error` (`InputFileUrl#getParentFolder` throws). We draw it | a local server and `-DPLANTUML_SECURITY_PROFILE=INSECURE` | `needs-ruling` |
| S5 | Sequence: a `skinparam` in an included file does not colour a participant that the same file declares | `theme-body`, 2 diffs. Without a folder: `!include zz`, with `skinparam participantBackgroundColor #FF0000` and `participant R` in `zz` | `queue:ready` |

## Rows that stay open

| Row | Ways | Why |
|---|---|---|
| `computed-root`, `computed-nested`, `define-path`, `define-in-include`, `import-computed` | async | a text scan cannot compute a name; supply the file in `includeStore` |
| `proc-param` (added 2026-12-13, T5) | async | the same: only the call computes it |
| `python-read` | async | the walk does not see `puml.read` |
| `import-missing`, `import-folder` | all | D3, the existing divergence |
| `sel-regex`, `frag-merge`, `theme-body`, `skin-before-block` (added 2026-12-13, T3) | all | S1, S2, S5, S5 |
| `self-plain` | async | S3 |

`import-folder` agrees today in `hosted` and `async` only because the walk fails first. That is not a loss.

## Operational readiness

- **Observability:** N/A. A library with no service. A failure shows as the include error page, which names the path.
- **Rollback:** the code is reversible: revert the squash commit. The keys are not. `IncludeStore` is public, so a host
  that moved its store to the new keys breaks again on a revert. The compatibility record is the `BREAKING CHANGE:`
  footer and the note "Changed in 0.3" in `docs-site/guide/api.md`.
- **Scale:** a path is normalised once per include line. Fetches per diagram stay bounded by targets times folders times
  archives, and more than one is tried only after a miss. Amended 2026-12-14 by the review: they are also bounded by
  1000 for each walk, because a server that answers every path has no last target.
- **Failure modes:** a host whose store holds nested files under flat keys gets `Cannot resolve !include 'b.iuml'`.
  The fix is to key the file by its path from the diagram. The message keeps the target as written, because #228's
  `arch-local` fixture holds it. T7 documents the key rule.
- **Security:** the url gate judges each requested key (`networkUrlOf`), and D3's `..` rule keeps an archive closed.
  `makeNodeFsFetcher` still confines reads to its base folder.
- **Backwards compatibility:** D2 changes the key of a nested relative include. The squash commit says so in a
  `BREAKING CHANGE:` footer, which `.releaserc.json` maps to a minor release.

## Auto-confirmed (unattended)

Planned with `/plan-mission --unattended #237 --branch feature/parity-queue` on 2026-12-13.

- **Plannable, not parked:** the maintainer approved the umbrella on 2026-12-13. It names the current folder, the
  (file, selector) identity and the walk as what the port lacks, so D2's key change is inside the approval. The jar
  defines done. S3 and S4 would need a ruling, so they are filed.
- **D1:** rejected adding a `currentDir` string to `IncludeExecutor`. The walk and the theme loader would each need a
  copy, and an archive folder is not a path prefix (`zip-escape`).
- **D2:** rejected trying the flat key after a miss, to spare existing stores. It draws `nest-root-only`, which the jar
  refuses, and hides a wrong path. Evidence: the existing include tests pass without it.
- **D3:** rejected reading zip files. A host expands them into the store. #241 asks for the same tree in the store.
- **D5:** rejected filing the line filters and the header. They are lines of the method being ported, and the prototype
  fixes the four probes in 20 lines.
- **D6:** one existing unit test changes, "stay fetched in the text of a url the stdlib file names"
  (`tests/unit/stdlib-registry-prefetch.test.ts`). The jar resolves that relative target in the library, because a url
  does not move the folder. No fixture of #228 covers it.
- **D7:** rejected the issue's own direction, for the two rows above. All of its "Done when" holds.
- **D9:** rejected widening the mission. S2 and S5 are other layers.
- **Gate location:** an integration test over case folders. Rejected corpus rows: a case is several files, and a new
  corpus tree trips the routing and refusal gates.
- **Blast radius, decomposition and stop conditions:** as the README and the batch overviews state them.
