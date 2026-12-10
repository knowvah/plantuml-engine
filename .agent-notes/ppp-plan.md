## Observation: legacy-name fitness test times out under machine load
- **Context**: planning #214 (ppp), `npm test` with default workers while the dot-engine queue ran (load ~75).
- **Finding**: `tests/architecture/legacy-name.test.ts` failed with `TestTimeoutError: Test timed out in 5000ms`
  (5531 ms); alone it passes in 6.4 s wall time. It reads every tracked file under vitest's default 5 s timeout.
- **Impact**: a red baseline under load can be this timeout, not a regression: rerun with `--maxWorkers=4` below
  load ~10 before treating it as a failure.
- **Confidence**: High

## Observation: the upstream checkout is ahead of the oracle pin for the Python files
- **Context**: sizing #214 against `~/git/knowvah/plantuml`.
- **Finding**: HEAD `6f9c35d16b4` is ahead of `oracle/pin.json` `b066ee08c`; `bd8514d8839` (after the pin) changed
  `sanskrit/Interp.java`, `tim/TContext.java` and `tim/PythonChunks.java`. `sanskrit` at the pin equals its
  `0537b558644` version.
- **Impact**: read Python-related Java with `git -C ~/git/knowvah/plantuml show b066ee08c:<path>`, not the working
  tree, until the next re-pin.
- **Confidence**: High

## Observation: upstream vega SVGs are SvgCleaner output
- **Context**: choosing oracles for `src/test/resources/vega/python`.
- **Finding**: `VegaCheckerSvg.java:17` writes `SvgCleaner.clean(rawSvg)` as the expected file; it is
  pretty-printed and not the jar's raw SVG.
- **Impact**: render vega oracles with `scripts/oracle-render.sh`; compare `.preproc` files directly.
- **Confidence**: High
