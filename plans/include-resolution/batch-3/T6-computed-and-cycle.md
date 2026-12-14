# T6: computed targets, and a selector above its own file

Decisions: D7, D8. Closes #352's part.

## Read-set

- `src/core/include-targets.ts` (`RE_COMPUTED`, `themeTargetOf`), and the walk from T5
- `tests/unit/include-resolver.test.ts`, the cycle and typed-error cases

## Interface

`Target` gains whether it names a selector. The set of defined names lives in the walk, not in a module variable.

## Task

1. Unit tests first: `isComputed` on `$p`, `lib/$p.iuml`, `%string("x")`, `https://h/a%20b.iuml`, `a$b.iuml`, and
   `LIB/a.iuml` with and without `!define LIB`.
2. A computed target is requested as written, and its failure is dropped. The interpreter then reports a missing key.
3. A relative miss is dropped too when an `!import` argument is computed.
4. A target with a selector that names a file above it is already in the store, so it ends there. Without a selector,
   `CircularIncludeError` stays.
5. Keep the patterns linear: `npm run codeql` reads them.
6. Move the rows: `computed-root`, `computed-nested`, `define-path`, `define-in-include` and `import-computed` in
   `hosted`, and `sel-self` in `hosted` and `async`.
   Commit: `fix(include): leave a computed target to the interpreter`, footer `Refs: #352`.

## Acceptance

- Given `!$p = "lib.iuml"` and `!include $p` with `lib.iuml` in `includeStore`, when `render()` runs with a failing
  fetcher, then it draws at 0 diffs.
- Given `!include https://h/a%20b.iuml`, when `render()` runs, then that url is requested.
- Given `bare-var` and `dollar-file`, when `render()` runs with no store, then both still draw.
- Given `self.iuml!0` that includes `self.iuml!1`, when `render()` runs, then it draws. Given a file that includes
  itself without a selector, then `CircularIncludeError` is thrown.
- Given the gate, when it runs, then 88, 88 and 81 rows agree, and each `OPEN` row is one that `decisions.md` lists.

Observability: N/A. Rollback: Reversible.
