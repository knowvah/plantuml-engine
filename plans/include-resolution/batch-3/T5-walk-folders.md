# T5: the walk carries a `PathSystem`

Decisions: D6, D2, D3.

## Read-set

- `src/core/include-resolver.ts`, whole; `include-targets.ts`; `backed-include-store.ts`
- `tests/unit/{include-resolver,include-resolver-theme,include-security,stdlib-registry-prefetch}.test.ts`,
  `tests/integration/{archimate-includes,public-include-errors}.test.ts`
- `measurements/prototype.patch`, the `include-resolver.ts` part

## Interface

Consumes T2's `candidates()`. `prepareIncludeStore`, `prefetchIncludes` and the error classes keep their signatures.

## Task

1. Move the walk to `src/core/include-prefetch-walk.ts` without changing it, and run its tests. `include-resolver.ts`
   keeps the public entry points, `fetchTarget` and the errors. Re-export nothing new from `src/index.ts`.
2. Replace `TextOrigin` with the `PathSystem`, as D6 says, test first, one rule at a time:
   1. a relative target takes its text's folder;
   2. each place in order, and the first error is reported;
   3. archives from literal `!import` lines, with the second try after the siblings settle;
   4. body targets in each caller's folder;
   5. texts that the host supplied: scanned, never a reason to fetch.
3. Two includes of one file share one request: the in-flight map is keyed by the resolved key. Text from a url or a
   theme is scanned once per folder, so guard that scan on (key, folder).
4. Judge a level's failures only after all its siblings settle. A slower sibling may register the archive or define the
   name.
5. Change the test that D6 names, with the Java line in a comment.
6. Move the rows. Commit: `fix(include): prefetch what the interpreter will open`, footer `Refs: #237`.

## Acceptance

- Given the gate, when it runs, then every `hosted` and `async` row that the prototype has at agreement agrees, except
  those that T6 names.
- Given `lib/a.iuml` that includes `b.iuml`, when `render()` runs, then the fetcher is asked for `lib/a.iuml` and
  `lib/b.iuml`, once each, and never for `b.iuml`.
- Given an archive file that includes `../../outside.iuml`, when `render()` runs, then no request has `..` in it.
- Given a missing literal `!include x.iuml`, when `prepareIncludeStore()` runs, then it rejects with the same typed
  error as before, and `networkUrlOf` has judged every url requested.
- Given two files that include each other, or one theme reached from two folders, when the walk runs, then it ends.

Observability: N/A. Rollback: Reversible.
