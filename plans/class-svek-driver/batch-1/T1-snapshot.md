# T1: the base snapshot

**Writes:** `plans/svek-driver-core/measurements/svek-snapshot.mts`: also list `oracle/goldens/object/*/input.puml`
(it lists `class` but not `object`), and take a `--shard i/n` flag so that a class run splits over three processes.

**Read:** the module comments of that script and of `plans/state-svek-driver/measurements/jar-ward.mts`;
`plans/class-svek-driver/measurements/list-inputs.mts` (its `--shard`).

## Steps

1. Change the script, then prove the shards: their inputs together equal one unsharded run's.
2. With a clean `src/`, capture `/tmp/csd-base` (README). Journal the input count per engine and kind. Run `compare`
   twice: both must show 0 diffs.
3. Prove `jar-ward.mts` on class. Temporarily change `DEGENERATE_NEAR_MARGIN`
   (`src/diagrams/class/class-geo-builders-degenerate-note.ts`), run `compare`, then `jar-ward` over 30 of its rows: it
   must print `AWAY` rows and exit 1. Revert. Journal the run.
4. Run `spike-core-dot.mts` over every input (README) and journal the totals. They must match [../gaps.md](../gaps.md):
   1,570 EQUAL, 684 with no graph, 102 not laid out as class, 170 in the table's rows and notes.

## Acceptance
- Given the base, when `compare` runs twice, then both report 0 diffs in all five engines.
- Given the 79 object goldens, then each is in the snapshot's index, or has a cache input with the same content.
- Given a deliberate regression, when `jar-ward.mts` reads the compare output, then it names class rows `AWAY` and exits
  1; reverted, it exits 0 on an empty compare.

Observability: N/A. Rollback: Reversible.
