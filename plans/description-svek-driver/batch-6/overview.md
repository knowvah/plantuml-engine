# Batch 6: fitness pin

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T20 | Description joins `ON_CORE`; no description file calls `layoutGraph` | orchestrator | `tests/architecture/{svek-driver,cuca-model-description}.test.ts`, `tests/architecture/cuca-fork-pin.json`, `docs/svg-conformance.md` if it names the old path | T19 | [x] |

## T20

1. In `svek-driver.test.ts`: move `description` from `STEP_COUNTS` to `ON_CORE`, update the header and the test titles,
   and extend the `layoutGraph` check to `src/diagrams/description/`. Add a negative case: a description file that cites
   `GraphvizImageBuilder.java` without importing core is reported.
2. Run `npx tsx scripts/update-cuca-fork-pin.ts`. Diff against the base: entries may only go. An added entry means a
   copy that cites a core class; route it, or journal what blocks it and by which issue.
3. `grep -rn "unported" src/core/svek src/core/dot`: remove each message that names #335, or state what is left.
4. Look for exports that nothing imports any more (`npm run lint`, `docs/catalog.md`). Delete them after a grep.

## Acceptance
- Given the final tree, then `STEP_COUNTS` holds only `class`, and description forks no class of the layer.
- Given the negative case, then `layerForks` names the file and class.
- Given the base pin, then the final description entries are a subset of its 17.

Observability: N/A. Rollback: Reversible. Close: the task contract's batch close, survey included.
