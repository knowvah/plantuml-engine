# T13: tests onto the new engine, delete the old one, pin it

**Writes:** the 54 test files that import the old engine (`grep -rlE "StyleSignatureBasic|StyleStorage|StyleKey|
style/parser/(StyleParser|Context|CssVariables)" tests --include=*.ts`); deletions under `src/core/style/`;
`tests/architecture/style-engine.test.ts` (new); `docs/catalog.md`.

Steps:
1. Rewrite each test to build `StyleQuery`s and call `builder.getMergedStyle`. A test that existed only to pin an old
   class (`StyleStorage.test.ts`, `StyleKey.test.ts`, `StyleSignatureBasic.test.ts`, `style-signature-tobechanged
   .test.ts`, `style-parser.test.ts`) is deleted when an upstream-derived test from T1-T8 covers the same behaviour;
   otherwise port its cases onto the new classes. Journal each deletion with the replacing test.
2. Delete `src/core/style/{StyleSignature,StyleSignatureBasic,StyleStorage,StyleKey}.ts` and
   `src/core/style/parser/{StyleParser,Context,CssVariables}.ts`. Move `parser/StyleScheme.ts` only if upstream's
   `style/StyleScheme.java` location matters to an import rule; otherwise leave it and journal.
3. `tests/architecture/style-engine.test.ts`: fails if any file under `src/` or `tests/` imports a removed module, or
   if `src/core/style/` contains a file named after a class upstream removed in `c9d62097ff5`
   (`StyleStorage`, `StyleSignature`, `StyleSignatureBasic`, `StyleSignatures`, `StyleKey`, `StyleParser`, `Context`,
   `CssVariables`, `StyleToken`, `StyleTokenType`). Cite the commit in its header.
4. Regenerate `cuca-fork-pin.json` if `npx vitest run tests/architecture` asks for it; `npm run catalog`.

## Acceptance
- Given the tree after T13, then `grep -rlE "StyleSignatureBasic|StyleStorage" src tests --include=*.ts` lists only the
  fitness test.
- Given the fitness test, when a scratch import of `StyleSignatureBasic` is added (and reverted), then it fails.
- Given the README gates and the batch close survey, then all pass with 0 lost.

Observability: N/A. Rollback: Reversible.
