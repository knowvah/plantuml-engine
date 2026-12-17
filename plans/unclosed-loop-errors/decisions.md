# Decisions — unclosed-loop-errors (ule)

## Auto-confirmed (unattended)

Planned unattended on 2026-12-15 from issue #248. Each decision took the planner's recommendation; the rejected
options and the evidence are recorded so the maintainer can audit them.

### D1. Coverage only: the unclosed-loop errors are already ported

**Question.** #248 asks the port to report an unclosed `!foreach` / `!while`. Is there behaviour left to port?

- **A (taken).** No. Pin the issue's "done when" cases as tests; change no `src/`.
- **B (rejected).** Re-port `CodeIteratorForeach`/`CodeIteratorWhile`. `a65806836` already did: the port's
  `peek()` (`src/core/tim/iterator/CodeIteratorForeach.ts:45-56`, `CodeIteratorWhile.ts:41-52`) is
  `CodeIteratorForeach.java:68-79` (and `CodeIteratorWhile.java:67-77`) line for line — on `source.peek() == null`, `if (opened.isEmpty() == false)
  { logs.add(opened.peekLast()); throw new EaterException("!foreach without !endfor", opened.peekLast()); }`. The
  `opened` push/pop sites match too (`FOREACH` push; `ENDFOREACH` pop on the skip and fall-through paths). Upstream
  has not touched either file since `0537b558644` (`git log` at the pin `1b659af4e`).
- **C (rejected).** Park the issue for the maintainer to close as already done. The issue's "done when" names nested
  and mixed cases; none is in CI, so closing it would rest on a one-off planning probe.

**Evidence.** Planning probes, 2026-12-15 on `096c7f08f` (`measurements/planning-probe-report.txt`): 12 rows, 11
error rows identical in message and `(line N)` between the oracle jar and ours, the same 11 erroring on the stock
`1b659af4e` jar, and the 12th (`foreach_in_false_if_open`) drawing at 0 `compareSvg` diffs. For `T03.01`-`T03.04`,
`PSystemError#getFirstError()` on the front-matter-stripped source gives position 3/4/4/4 and the front matter's
message, exactly what `VegaInputFile.java:615-647` (`checkErrorExpectations`) asserts.

**Consequences.** A mission with no behaviour change. If T1 finds a row that disagrees, the D1 premise is wrong:
README stop 1.

### D2. The rows extend `tests/unit/core/tim/unclosed-loops.test.ts`

**Question.** Where are the nested, mixed and upstream rows held?

- **A (taken).** Extend `unclosed-loops.test.ts`, which already owns this behaviour and asserts, against the jar's
  SVG, the message (last `<text>`) and the page's `(line N)` via `preprocessOrError`. Authored rows join its
  `it.each`; the drawing row asserts `renderSync` + `compareSvg(…, 'deterministic')` at 0 diffs (the pattern of
  `tests/unit/repin-1b659af4e-fixtures.test.ts:45-48`); the four upstream rows add upstream's VegaTest check
  (`setErrorPageObserver` → `getFirstError()` position and message equal the front matter), as
  `errorPageDiffsOf` does in `tests/unit/core/tim/python-vega.ratchet.test.ts:94-112`.
- **B (rejected).** Add `vega/preproc/` under `tests/fixtures/python/vega/` so `python-vega.ratchet.test.ts` picks the
  T03 rows up. That ratchet is upstream's `vega/python` set at `b066ee08c` (its header, lines 1-2) with its own
  oracle renderer and `MIN_CASES`; `vega/preproc` is a different upstream area, renamed after `b066ee08c`
  (`e75b8a248`). Mixing it in mislabels both.
- **C (rejected).** A new `tests/oracle/svg-conformance/*.authored.test.ts` gate comparing whole SVGs. Error pages are
  not compared beyond message and line (docs/svg-conformance.md "Error pages", ruling 2026-10-10), so an all-zero
  SVG gate would fail on banner and geometry that do not count.
- **D (rejected).** The `error/` group of `tests/unit/repin-1b659af4e-fixtures.test.ts`. Its scope is behaviour new
  between `b066ee08c` and `1b659af4e` (its header); this behaviour came in `0537b558644`, before both.

**Consequences.** The VegaTest first-error check then exists in two test files. Duplicating ~15 lines once is
accepted; extracting it to `tests/helpers/` is a README push-forward, not required.

### D3. Fixture locations

- **Authored rows:** `tests/fixtures/python/probes/<row>.puml` + `<row>.svg` (jar), beside the four probes the test
  already reads (its `DIR`). Names as staged in `measurements/fixtures/`.
- **Upstream rows:** `tests/fixtures/vega-preproc/T03.0N-*.puml`, copied byte for byte from
  `~/git/knowvah/plantuml/src/test/resources/vega/preproc/` at the pin, with their jar SVG beside them, rendered from
  the whole file (front matter included, as the jar reads it). The test strips the front matter with
  `splitFrontMatter` (`tests/helpers/python-fixtures.ts:80`) for the VegaTest check, as `VegaInputFile` does.
- **Rejected:** putting the upstream rows in `probes/`: they are upstream's fixtures with upstream's names, not
  probes, and keeping them apart lets a future re-pin diff them against upstream directly.
