# T18a: port the `sanskrit` Java suites

**Read** (pin): `src/test/java/sanskrit/{PyCasesTest,PyUncaughtTest,PyUnitTest,PyClassTest,PyLimitsTest,
PyReviewLimitsTest,PyScriptsTest,PyStrObjectTest,PyStrOpsTest,PyStrProducersTest,PyStrScriptTest}.java`
(~1,400 lines), `python/cases/README.md`, `python/uncaught/README.md`, `python/review/README.md`.

## Steps
1. One vitest file per Java suite under `tests/unit/core/sanskrit/`, case for case (skip none; a case that needs a
   JVM-only facility is journaled with its reason).
2. `PyScriptsTest`'s extra `@Test`s (`integerOverflowRaisesOverflowError`, `callDepthIsLimitedAndCatchable`, ...).
3. Extend the scripts ratchet to `uncaught/` (as `PyUncaughtTest` judges them) and `cases/` (as `PyCasesTest`), with
   failing entries listed.

## Acceptance
- Given each Java suite, then a vitest file with the same number of cases (journal the counts side by side).
- Given `deviations/int_overflow.py`, then `OverflowError` as `PyScriptsTest.integerOverflowRaisesOverflowError`.
- Given the ratchet, then every non-listed script and case passes.

Observability: N/A. Rollback: Reversible.
