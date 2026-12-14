# T1: the base snapshot

**Writes:** nothing, unless `plans/state-svek-driver/measurements/jar-ward.mts` cannot find a description jar SVG.

**Read:** `plans/svek-driver-core/measurements/svek-snapshot.mts` and `plans/state-svek-driver/measurements/jar-ward.mts`
(module comments).

## Steps

1. With a clean `src/`, capture `/tmp/dsd-base` (README). Journal the input count per engine and kind. Run `compare`
   twice: both must show 0 diffs.
2. Prove `jar-ward.mts` on description. Temporarily change `LAYOUT_MARGIN` (`layout-helpers-types.ts:400`), run
   `compare`, then `jar-ward` over the first 30 rows: it must print `AWAY` rows and exit 1. Revert. Journal the run.
3. Run `spike-core-dot.mts --list` over every input (README) and journal the totals. They must match the planning run:
   913 EQUAL, 148 with no graph, 41 not laid out as description, 192 that differ.

## Acceptance
- Given the base, when `compare` runs twice, then both report 0 diffs.
- Given a deliberate regression, when `jar-ward.mts` reads the compare output, then it names description rows `AWAY` and
  exits 1; reverted, it exits 0 on an empty compare.

Observability: N/A. Rollback: Reversible.
