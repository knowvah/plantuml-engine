# T11: the svek-driver fitness test

**Model on:** `tests/architecture/cuca-model-state.test.ts` (pins one engine's count of a layer and names its exemption).

**Writes:** `tests/architecture/svek-driver.test.ts`.

## Steps

1. Assert, over `findCucaForks` (`tests/helpers/cuca-forks.ts`):
   - no fork under `src/diagrams/activity-legacy` or `src/diagrams/cheneer` of `GraphvizImageBuilder`,
     `CucaDiagramFileMakerSvek`, `CucaDiagramFileMaker`, `DotStringFactory`, `SvekNode`, `SvekEdge`, `SvekResult`,
     `Bibliotekon`, `DotData`, `ClusterManager`, `ColorSequence`, `GroupMakerActivity`, `CucaDiagramSimplifierActivity`;
   - the per-engine counts of those classes under `src/diagrams/{state,description,class}` equal a pinned table (today's
     numbers, journaled), so a step mission sees its target and the count can only fall (the general pin already
     forbids growth).
2. Assert that `src/core/` has exactly one module exporting each of those classes (no second core copy).
3. Assert that no file under `src/core/` imports from `src/diagrams/` among the new modules (D5).

## Acceptance

- Given the final tree, then the test passes, and adding a `@see GraphvizImageBuilder.java` line to an activity-legacy
  file without importing core makes it fail (check once, revert).

Observability: N/A. Rollback: Reversible.
