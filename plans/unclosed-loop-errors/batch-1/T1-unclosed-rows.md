# T1: pin the upstream and authored unclosed-loop rows

## Context

The behaviour is ported (D1). Upstream reports a loop left open when its source runs dry
(`CodeIteratorForeach.java:72-79`):

```java
if (result == null) {
	if (opened.isEmpty() == false) {
		// the error is reported on the last line of the debug list: the line left open
		logs.add(opened.peekLast());
		throw new EaterException("!foreach without !endfor", opened.peekLast());
	}
	return null;
}
```

`CodeIteratorWhile.java:71-77` is the same with `!while without !endwhile`. `CodeIteratorIf` throws
`<keyword> without !endif` the same way. Which iterator reports first in a mixed case is decided by the chain order
(`src/core/tim/iterator/buildCodeIterator.ts`, upstream `TContext#buildCodeIterator`), and every mixed row below was
measured to agree with the jar at planning. This task makes that agreement a test.

Decisions: [D1](../decisions.md#d1-coverage-only-the-unclosed-loop-errors-are-already-ported),
[D2](../decisions.md#d2-the-rows-extend-testsunitcoretimunclosed-loopstestts),
[D3](../decisions.md#d3-fixture-locations).

## Rows

| Row | Source | Jar answer (planning) |
|---|---|---|
| `nested_inner_open` | authored | `!foreach without !endfor`, line 2 |
| `if_in_foreach_open_foreach` | authored | `!foreach without !endfor`, line 2 |
| `foreach_in_if_open` | authored | `!foreach without !endfor`, line 3 |
| `foreach_in_procedure_open` | authored | `!foreach without !endfor`, line 3 |
| `foreach_in_while_open` | authored | `!foreach without !endfor`, line 4 |
| `if_in_foreach_open_if` | authored | `!if without !endif`, line 3 |
| `while_in_foreach_open` | authored | `!while without !endwhile`, line 4 |
| `foreach_in_false_if_open` | authored | draws (no error) |
| `T03.01-unclosed-foreach` | upstream `vega/preproc` | front matter: line 3, `!foreach without !endfor` |
| `T03.02-unclosed-if` | upstream | line 4, `!if without !endif` |
| `T03.03-unclosed-ifdef-in-procedure` | upstream | line 4, `!ifdef without !endif` |
| `T03.04-unclosed-while` | upstream | line 4, `!while without !endwhile` |

"line N" for authored rows is the page's 1-based `(line N)`; the front matter's `expected-error-line` is the 0-based
`ErrorUml#getPosition()` of the stripped source (`VegaInputFile.java:640-642`).

## Read-set

- `tests/unit/core/tim/unclosed-loops.test.ts` (whole file, 49 lines)
- `tests/unit/core/tim/python-vega.ratchet.test.ts:76-112` (`renderOf`, `errorPageDiffsOf`)
- `tests/helpers/python-fixtures.ts:80-152` (`splitFrontMatter`, `yamlString`, `errorExpectations`)
- `tests/unit/repin-1b659af4e-fixtures.test.ts:14-48` (render + `compareSvg` pattern)
- `~/git/knowvah/plantuml/src/test/java/test/vega/VegaInputFile.java:615-647`
- `plans/unclosed-loop-errors/measurements/fixtures/` and `planning-probe-report.txt`

## Steps

1. **Fixtures.** `git mv plans/unclosed-loop-errors/measurements/fixtures/*.puml tests/fixtures/python/probes/`.
   `mkdir tests/fixtures/vega-preproc` and copy the four `T03.0*.puml` from
   `~/git/knowvah/plantuml/src/test/resources/vega/preproc/` (confirm `git -C ~/git/knowvah/plantuml rev-parse HEAD`
   is the pin `1b659af4e…`, or read them with `git show 1b659af4e:<path>`). Render jar SVGs beside each with
   `scripts/oracle-render.sh` (absolute out-dir), one call per directory; delete any `svek-N.dot`. Journal any
   difference from `planning-probe-report.txt`.
2. **Authored error rows.** Add the seven authored error rows to the existing `it.each` (message from the jar SVG's
   last `<text>`, position from its `(line N)`). Run the file; all pass (D1). A failure is README stop 1.
3. **Drawing row.** `foreach_in_false_if_open`: `preprocessOrError` is `ok`, and `renderSync` with
   `DeterministicMeasurer` has `compareSvg(ours, jar, 'deterministic').diffs` equal to `[]`.
4. **Upstream rows.** A `describe` for `tests/fixtures/vega-preproc/`: for each `.puml`, `splitFrontMatter`, render the
   stripped source with `setErrorPageObserver` collecting `PSystemError`s (restore `undefined` in `finally`, as
   `errorPageDiffsOf` does), and assert `getFirstError().getPosition()` and `.getError()` equal `expected-error-line` /
   `expected-error-message`; also assert the jar SVG's last `<text>` equals that message. Add a rows-on-disk check
   (the directory holds exactly 4 `.puml`) so a deleted fixture cannot pass silently.
5. **Header comment.** Extend the file's JSDoc: issue #248, upstream `0537b558644`, the T03 fixtures'
   origin (`vega/preproc`, renamed in `e75b8a248`), and the false-`!if` row's meaning (the `!if` iterator swallows
   the `!foreach` before the loop iterator sees it). Cite `file:line` for every claim.
6. Run the file, read the count (17), then the README gates.
7. Commit: `test(tim): pin unclosed loop errors in nested and mixed blocks`, body why (the errors were ported in
   `a65806836` with four simple probes only; #248's done-when names nested and mixed cases and upstream's
   `vega/preproc` fixtures), footer `Refs: #248`, the harness `Co-Authored-By` trailer.

## Interface contracts

None consumed or produced by another task. No `src/` export changes.

## Acceptance criteria

- Given each of the seven authored error rows, when `preprocessOrError` runs, then it fails with the jar's message,
  located on the jar's `(line N)`.
- Given `foreach_in_false_if_open`, when rendered, then 0 `compareSvg` diffs against the jar.
- Given each `T03.0*` fixture, when rendered from its stripped source, then the first error's position and message
  equal its front matter, and the jar SVG names the same message.
- Given `unclosed-loops.test.ts`, when run alone, then 17 tests collect and pass.
- Given the final tree, then `git diff <base> -- src/` is empty and `dist/*.d.ts` matches `/tmp/ule-base-dts/`.

## Quality bar

The four gates plus `format:check`. Coverage is unaffected (no `src/` change). Lint applies to the test file
(`no-non-null-assertion` style already used there is fine; match it).

Observability: N/A — no new observable operations. Rollback: Reversible (revert the commit).
