# T2: the SVG snapshot in five modes (decisions.md D5)

**Writes:** `plans/state-style-queries/measurements/svg-snapshot.mts`.

## Steps

1. Inputs: every `in.puml` under `test-results/dot-cache/state/`, and every `.puml` under `tests/fixtures/` whose first
   block routes to the state engine. Reuse the routing in `plans/cuca-model-state/measurements/ast-snapshot.mts`
   (import or copy its helper; it is a plans script). Print both counts.
2. Render each input with the survey's options in five modes: (1) as the survey does; (2) `theme: 'dark'`;
   (3) `theme: 'monochrome'`; (4) `theme: 'sketchy'`; (5) a `Partial<Theme>` that sets `colors.border`,
   `colors.text`, the `state` element bucket's `background`, and `colors.graph.stateBorderColorByStereo` for a
   stereotype that appears in at least one fixture (pick it from `tests/fixtures`, journal which).
3. `capture <dir>` writes `<dir>/<mode>/<source-kind>/<slug>.svg`. `compare <dir>` re-renders, prints
   `DIFF <mode> <slug> <first differing element path> <base> <new>` per input and mode and a total per mode, and exits
   1 on any difference. Reuse `compareSvg` for the path if it gives one; a byte compare plus the first differing
   line is acceptable.
4. Capture to `/tmp/ssq-svg-base` from the T1 tree, run `compare` once to prove 0, and journal the counts per mode.

## Acceptance

- Given the T1 tree, when `capture` then `compare` run, then `compare` prints 0 differences in every mode and exits 0.
- Given a throwaway edit that changes the default state border colour in the renderer (reverted after), when
  `compare` runs, then it exits 1 and names a path in mode 1. Journal that you ran it.
- Given mode 2 at capture, then a state box stroke is `#CCC` (the caller theme reaches state today, D4).

Observability: N/A. Rollback: Reversible.
