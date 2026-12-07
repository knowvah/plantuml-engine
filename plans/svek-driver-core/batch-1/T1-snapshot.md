# T1: the SVG + DOT-input snapshot (D4)

**Writes:** `plans/svek-driver-core/measurements/svek-snapshot.mts`.

**Model on:** `plans/state-style-queries/measurements/svg-snapshot.mts` (render setup, routing, capture/compare CLI)
and `plans/cuca-model-state/measurements/ast-snapshot.mts` (fixture routing). Reuse their imports; do not import
from another plan's directory at runtime (copy what you need, citing the source file).

## Steps

1. Inputs, each tagged with its engine:
   - `oracle/goldens/activity-legacy/*/input.puml`, `oracle/goldens/cheneer/*/input.puml`,
     `oracle/goldens/{state,description,class}/*/input.puml`;
   - `test-results/dot-cache/{activity,state,class,object,component,usecase,unknown}/*/in.puml`, kept when its first
     block routes to one of the five engines (the dispatcher's registry, as `svg-snapshot.mts` routes);
   - every `.puml` under `tests/fixtures/` whose first block routes to one of the five engines.
   De-duplicate by content hash; keep the first path as the key.
2. Per input, render as the survey renders a row (deterministic measurer, `withJarCompatibleStyleInput`, the survey
   asset store, ELK loaded) with a `setLayoutInputObserver` installed that records every `DotInputGraph` in call order.
   Store `{ svg, dots: [...] }` as stable JSON (sorted keys; `Map`/`Set` as sorted arrays). Clear the observer after
   each render.
3. `capture <dir>` writes one file per input plus `index.json` (engine, kind, path). `compare <dir> [--engines a,b]`
   re-renders the selected engines, prints `DIFF <engine> <key> <first differing path>` per input, a total per engine,
   and exits 1 on any difference or any missing/extra input.
4. Run `capture /tmp/sdc-base` on the clean base, then `compare /tmp/sdc-base` twice: 0 differences both times (the
   render is deterministic). Journal the counts per engine and the wall time of a full and a two-engine compare.

## Acceptance

- Given the base tree, when `compare /tmp/sdc-base` runs right after `capture`, then it prints 0 differences for every
  engine and exits 0.
- Given a deliberate one-character change to a legacy activity edge label constant (reverted after), when
  `compare --engines activity-legacy` runs, then it exits 1 and names at least one input with a `svg` or `dots` path.
- Given `--engines cheneer`, then only Chen EER inputs render (the printed totals name one engine).

Observability: N/A. Rollback: Reversible (a plans/ file).
