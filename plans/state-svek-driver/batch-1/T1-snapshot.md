# T1: snapshot capture and the jar-ward check

**Writes:** `plans/state-svek-driver/measurements/jar-ward.mts`. Reuses step 1's
`plans/svek-driver-core/measurements/svek-snapshot.mts` unchanged; it already covers state (sdc journal row 3).

## Steps

1. With a clean `src/`, run `npx tsx plans/svek-driver-core/measurements/svek-snapshot.mts capture /tmp/ssd-base`.
   Journal the input count per engine and kind, and the `DotInputGraph` count. Run `compare /tmp/ssd-base` twice: both
   must show 0 diffs (determinism).
2. Write `jar-ward.mts <base-dir> <compare-output>`. Unlike step 1, this step is allowed to move state rows, but only
   toward the jar. For each `DIFF <engine> <key> …` line, it prints `key base=<n> now=<m> verdict=<same|closer|AWAY>`,
   where `n` and `m` are `compareSvg` diff counts against the jar SVG, and exits 1 on any `AWAY` row or any
   conformant row (`n = 0`) with `m > 0`.
   - Jar SVG sources: `test-results/dot-cache/<type>/<slug>/in.svg` for golden and cache inputs (goldens share the
     slug). For a fixture, the `.svg` beside the `.puml`, or else a render with `scripts/oracle-render.sh` into
     `/tmp/ssd-oracles/` (cached).
   - Render through the survey's options, as `plans/board-engine-port/measurements/probe-dir.mts` does
     (`jarCompatibleStyleInput`, `DeterministicMeasurer`, the three asset stores, `fixtureIncludeStore`). The base side
     reads the SVG stored in `<base-dir>`.
3. Prove it. Temporarily change one state label constant, then check that `compare` → `jar-ward` prints `AWAY` rows
   and exits 1. Revert. Journal the run.

## Acceptance
- Given the base, when `compare` runs twice, then both report 0 diffs.
- Given a deliberate state regression, when `jar-ward.mts` reads the compare output, then it names the rows `AWAY` and
  exits 1. Reverted, it exits 0 on an empty compare.

Observability: N/A. Rollback: Reversible.
