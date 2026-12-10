# T1: fixtures, oracles, ratchets, progress tool

**Read:** `git -C ~/git/knowvah/plantuml show b066ee08c:src/test/java/sanskrit/PyScriptsTest.java` (how scripts run and
compare), `PyUncaughtTest.java`, `PyCasesTest.java` (the `.cases` format, `python/cases/README.md`),
`src/test/java/test/vega/VegaChecker*.java` (front matter, `output:` keys). The existing pattern:
`tests/unit/core/tim/AffectationWithoutDollar.test.ts:147-170` and `tests/fixtures/py-legacy-3032/`.

## Steps

1. Write `plans/python-preprocessor-port/measurements/import-fixtures.mjs`: for every path under
   `src/test/resources/python/` and `src/test/resources/vega/python/` at `b066ee08c`
   (`git ls-tree -r --name-only` + `git show`, through `execFileSync`), write it under
   `tests/fixtures/python/scripts/` and `tests/fixtures/python/vega/` keeping the relative path. Run it with `node`.
   Journal the file counts (expect 358 and 758).
2. Write `.../measurements/render-vega-oracles.mjs`: for each vega `.puml` whose front matter `output:` lists `svg`,
   strip the front matter to a temp dir and run `scripts/oracle-render.sh` (via `spawnSync`, batches of ~40 files per
   call); copy each `.svg` to `tests/fixtures/python/vega-oracle/<same relative path>.svg`; delete stray `svek-N.dot`.
   A fixture the jar errors on keeps the error-page SVG (that is the oracle). Journal how many rendered.
3. `tests/helpers/python-fixtures.ts` (interface in the batch overview).
4. `tests/unit/core/sanskrit/scripts.ratchet.test.ts`: one test per script (as `PyScriptsTest.scriptsMatchCPython`:
   every `.py` outside `deviations/` and `uncaught/`; a script with a `.out` must print exactly it, any other must
   run without a Python exception). Until T12, the runner is a stub that throws `not ported`; every script starts on
   `scripts.ratchet.expected-failures.json`. The test asserts: not listed ⇒ passes; listed ⇒ fails (so the list stays
   exact). `uncaught/` and `cases/` join in T18a.
5. `tests/unit/core/tim/python-vega.ratchet.test.ts`: per fixture, (a) preprocessed lines equal `.preproc` (compare
   as the existing test does: `preprocess(source).lines`, blank lines and `@` lines dropped, unless the `.preproc`
   format shows they are kept: read `VegaCheckerPreproc.java` and match it); (b) `compareSvg(ours, oracle,
   'deterministic').diffs` is `[]` (`tests/oracle/svg-conformance/compare.js`). Each `(fixture, aspect)` pair that
   fails today goes on `python-vega.ratchet.expected-failures.json`. Some legacy fixtures pass today; they must stay
   passing.
6. `.../measurements/py-status.mts`: prints `scripts a/b`, `vega preproc c/d`, `vega svg e/f`, and both list sizes.
7. Keep CI time in check: run both ratchets and journal their wall time. If the vega ratchet exceeds 120 s under
   `--maxWorkers=4`, split it into shards by fixture directory.

## Acceptance
- Given the import script, when it runs twice, then the second run changes no file (`git status` clean).
- Given the scripts ratchet before T12, then every script is listed and the test passes (all listed ones fail).
- Given the vega ratchet, then every currently-passing `(fixture, aspect)` is off the list and passes.
- Given `py-status.mts`, then it prints the four counts and two sizes, matching the JSON lists.

Observability: N/A. Rollback: Reversible.
