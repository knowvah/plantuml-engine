## Observation: the full suite can run as shards and still check coverage
- **Context**: csp batch closes, on a machine shared with other projects' runs (load 100 to 340 on 12 cores).
- **Finding**: `npm test` in one piece took 20 to 77 minutes, and one test past its limit makes the whole run red with no
  coverage report. `vitest run --coverage --shard=i/6 --reporter=blob` for each shard, then `--merge-reports`, gives the
  same totals and applies the thresholds once. Only the late shard has to run again.
- **Impact**: run the shards one after another. `tests/helpers/build-stdlib-globalsetup.ts` rebuilds
  `packages/*/generated` at each start, so two shards starting together race. Set `COVERAGE_ISOLATE=1`.
- **Confidence**: High

## Observation: four listsprite rows have a budget that load can break
- **Context**: `tests/unit/core/tim/stdlib-json-fixtures.test.ts`, the material `T18.05` and `T18.08` pages.
- **Finding**: each page is 6.6 MB of SVG and costs about 24 CPU seconds. The 120 s budget is set with `vi.setConfig`, so
  `--testTimeout` does not raise it.
- **Impact**: a timeout there is load, not a regression, when the file passes alone.
- **Confidence**: High
