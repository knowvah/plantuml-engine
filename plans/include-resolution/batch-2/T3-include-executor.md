# T3: folder, identity, selector and line filters

Decisions: D2, D3, D4, D5.

## Read-set (at `b066ee08c`)

- `tim/TContext.java`: `executeImport` `:783-813`, `executeIncludesub` `:850-898`, `readResource` `:945-967`,
  `executeInclude` `:1056-1175`
- `preproc/DiagramDetector.java`, `preproc/UncommentReadLine.java`, `preproc/ReadLineWithYamlHeader.java`,
  `utils/StartUtils.java#beforeStartUml`
- `src/core/tim/{IncludeExecutor,DiagramExtractor,StartUtils,ReadFilterMergeLines}.ts`;
  `EaterTheme.ts#readThemeWithYamlHeader`, the ported header reader

## Interface

Consumes T2's `PathSystem`. Produces `IncludeExecutor#pathSystem: PathSystem` (read-only to others), the current one,
for T4 and `readResource`.

## Task

1. Extend `IncludeExecutor.test.ts` and `DiagramExtractor.test.ts` first, with a case per cell of D5's table.
2. `executeInclude`: three branches, in upstream's order (D5). Replace `filesUsedCurrent` with (identity, selector). Add
   the pair before the lines run, as upstream does, or a file that includes itself never ends.
3. `executeIncludesub`: the file's folder holds for `Sub.fromLines` and for the replay. A bare name keeps the caller's.
4. `executeImport`: expand functions and variables, then register (D3). Remove `importedPaths`.
5. Port `UncommentReadLine` and `beforeStartUml`, and apply the filters of D5.
6. `readResource` reads through the current folder.
7. Restore the folder in `finally`: `err-in-frag` and `restore` depend on it.
8. `TContext.ts` is at 493 of 500 lines. Keep the state in `IncludeExecutor`. Correct the two comments that the README
   names.
9. Move the `sync` rows that now agree. Commit: `fix(include): resolve a nested include in its file's folder`, footer
   `Refs: #237`.

## Acceptance

- Given the gate, when it runs, then every `sync` row that the prototype has at agreement agrees, except the theme rows
  that T4 names.
- Given `lib.iuml!0` then `lib.iuml!1`, when rendered, then both blocks draw at 0 diffs. Given `lib.iuml!5`, then the
  page says `cannot include lib.iuml!5`.
- Given a url or `<lib/x>` with an unmatched selector, when rendered, then no error page draws.
- Given `<lib/x>` that includes `x.puml` beside it, when rendered, then it fails as #228's fixtures hold, with the
  target as written in the message.
- Given a raw fragment, when rendered, then its trailing `\` is not merged by the executor (S2 stays `OPEN`).

Observability: N/A. Rollback: Reversible.
