# T1: upstream's copyright year

**Context.** The page prints `Ported from PlantUML, (C) Copyright 2009-2024, Arnaud Roques`; upstream prints
`2009-2027` (`License.java:133`). Decision:
[D1](../decisions.md#d1-the-year-is-upstreams-literal-tied-to-the-jar-captures-by-a-test).

**Write-set.** `src/diagrams/version/License.ts:52-64` (`COPYRIGHT_AND_PROJECT` and its JSDoc),
`tests/unit/version/License.test.ts`.

**Read-set.** `License.java:131-137`; those lines; `License.test.ts:55-63` (`HEADER2`) and the page literal in
"is the ruling page, 64 lines, line for line"; `tests/fixtures/utility/cov-licen*.svg` (the copyright text only).

## Steps

1. **Red.** In `License.test.ts`, change both `2009-2024` strings to `2009-2027`. Add a test, one case per capture
   (`cov-license`, `cov-licence`, `cov-license-upper`), that reads the SVG with `readFileSync`, matches
   `/\(C\) Copyright (\d{4}-\d{4}), Arnaud Roques/`, and expects the page's lines that start with
   `Ported from PlantUML` to equal `` [`Ported from PlantUML, (C) Copyright ${range}, Arnaud Roques`] ``. A capture with
   no match must fail with a message naming the file. Run it and watch it fail on the old literal.
2. **Green.** Change the literal in `License.ts`. Its JSDoc says the range is upstream's literal (`License.java:133`),
   by the ruling of 2026-11-24 (#290), held to the jar captures by `License.test.ts`.
3. **Measure.** `npx vitest run tests/unit/version`, then the authored ratchet. Journal both. The year is one string
   inside an already-differing line, so the rows are not expected to move; record what they do.
4. **Commit** `fix(version): print upstream's copyright year on the license page`, footer `Refs: #290`.

## Interface contract (consumed by T2)

The page is still 64 lines; only line index 7 (0-based) changed.

## Acceptance

- Given the NONE licence, when the page is built, then line index 7 is exactly
  `Ported from PlantUML, (C) Copyright 2009-2027, Arnaud Roques`.
- Given each of the three jar captures, when its year range is read, then the port's line carries the same range.
- Given a capture with a bumped range (try it on a string in the test run, then discard), then the test fails.
- Given `grep -rn "2009-2024" src tests`, then nothing matches.

Observability N/A — no new observable operations. Rollback Reversible (revert the commit).
