## Observation: `!undefine` is a Python statement at the pin, and the unwind-U3 oracle was stale
- **Context**: T22 made `getFromLineInternal` the one classifier (upstream's, TLineType.java:149-269), so `PYTHON` lines run.
- **Finding**: `!undefine FOO` matches no directive (`PATTERN_UNDEF` is `!undef\b`) and is a statement line (`PythonLine.isStatementLine`, TLineType.java:266): the jar at the pin answers `Python syntax error: expected end of line but found 'FOO' (column 10)` at line 3. `tests/fixtures/unwind-U3/undefine-alias-error.svg` came from a pre-Python jar (a plain text line, "Syntax Error?"). Re-rendered with `scripts/oracle-render.sh`; the two tests that pinned the old text were rewritten.
- **Impact**: any other fixture captured before 0537b558644 may carry the same stale expectation for a `!` line that is now Python.
- **Confidence**: High

## Observation: 12 known-misroute pins are stale before and after T22
- **Context**: running `routing-conformance.part-{1..4}` after T22 to see which pins moved.
- **Finding**: besides zoriso-46 and zarelu-57 (both walks, the #214 rows), the parts print `[FIXED]` for 12 `dot-cache unknown/*` rows (xeseve-00, revosa-68, tezofo-39, fegafi-82, nojeru-23, zixuta-02, nekote-79, zinano-86, dobido-76, kibilo-60, nixaro-94, tadabe-21). None has a line that classifies as `PYTHON` (nojeru `!theme`, zinano `!pragma` classify as before), so T22 did not move them; the `[FIXED]` note never fails the gate ("A fall never fails").
- **Impact**: pins 18 -> 14 at T22 is the four #214 rows only; the 12 are for a re-pin by whoever owns the unknown ledger.
- **Confidence**: Medium (no HEAD baseline run of the parts was made: the classification of their `!` lines is unchanged)

## Observation: the routing gate's pins live in the baseline JSON, not in the test file
- **Context**: re-pinning zoriso/zarelu.
- **Finding**: `pinnedMisroutes`/`pinnedAgree` come from `oracle/goldens/svg-conformance/routing-baseline.json`; a flip edits the entries (status, ourType, measuredAt, drop `reason`) and the three counts in `routing-conformance.test.ts`. The error page reads NONE on both sides (the page's version signature sits past the 4096-byte head window, see the pegali entry).
- **Impact**: the same edit applies to any later #214 row.
- **Confidence**: High
