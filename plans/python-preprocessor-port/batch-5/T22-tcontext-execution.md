# T22: re-mirror `TContext` execution (D7)

**Read** (pin): `TContext.java:209-290` (`collapsePython`, `buildCodeIterator`, `withPythonHint`), `:340-386`
(the `PYTHON` arm), `:404-660` (state, `python()`, `legacyLines`, `isPythonDiagram`, `isInText`, `isLegacyCall`,
`executeLegacyAffectation`, `executePython`, `addPlain`, `interpolatePython`, `addExpandingMacros`). The port:
`src/core/tim/TContext.ts`, `TContextPython.ts`, `EaterAffectation.ts` (`ranAsPython`),
`iterator/CodeIteratorAffectation.ts:89`, `TLineType.ts:189-200`. `.agent-notes/py3032-legacy-assignment-2026-11.md`.

## Steps
1. Red first: rewrite `AffectationWithoutDollar.test.ts`'s "routing only" assertions to upstream's full
   expectations (`AffectationWithoutDollarTest.java`, 100 lines, case for case), and add the vega `legacy/` fixtures
   that need Python. They fail now.
2. `buildCodeIterator` iterates the collapsed body. `TLineType` executes `PYTHON` (drop the "never sees" split if
   `getFromLineWithPython` becomes the one classifier, as upstream has one). Retire `chunkOfLine`, `ranAsPython`,
   the `CodeIteratorAffectation` Python arm.
3. Port `executePython`, `addPlain` (with `unescapeBang`), `interpolatePython`, `addExpandingMacros`,
   `withPythonHint` into `TContextPython.ts`, called from `TContext.ts` at the Java's call sites.
4. Measure: tim unit tests, routing conformance, the vega ratchet (remove what passes), then the survey + verdict-diff
   (0 lost).

## Acceptance
- Given `!ijk = 'foo'` then `!if ijk == "foo"` … (femixi-54's shape), then the jar's preprocessed output (from its
  oracle).
- Given every `AffectationWithoutDollarTest.java` case, then the same warnings and output.
- Given the #3032 observations (inner comment at a chunk's end, JSON continuation), then behaviour unchanged.
- Given the survey, then 0 conformant rows lost.

Observability: N/A. Rollback: Reversible.
