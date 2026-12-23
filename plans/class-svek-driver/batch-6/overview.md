# Batch 6: fitness pin

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T18 | Class joins `ON_CORE`; no engine forks the layer | orchestrator | `tests/architecture/{svek-driver,cuca-forks,cuca-model-class}.test.ts` as needed, `tests/architecture/cuca-fork-pin.json`, `docs/svg-conformance.md` if it names an old path | T17 | [x] |

## T18

1. In `svek-driver.test.ts`: add `class` to `ON_CORE` and `MOVED_BY_STEP`, and remove `STEP_COUNTS` with the test that
   reads it. The rule is now "no engine forks this layer": derive the engine list from `src/diagrams/`, so that a new
   engine is covered. Update the header and the titles. Add a negative case: a class file that cites
   `GraphvizImageBuilder.java` without importing core is reported.
2. Run `npx tsx scripts/update-cuca-fork-pin.ts`. Diff against the base: entries may only go. An added entry means a
   copy that cites a core class; route it, or journal what blocks it and by which issue.
3. `grep -rn "unported" src/core/svek src/core/dot src/core/cucadiagram`: remove each message this mission answered. State
   the issue that owns each one left. Correct the comments that name class as a caller (`PositionableUtils.ts:19`,
   `GraphvizImageBuilder.ts:15, 132`, `SvekNode.ts:410`).
4. Look for exports that nothing imports any more (`npm run lint`, `docs/catalog.md`), in class and in core. Delete them
   after a grep.
5. Lower `THEME_READER_CEILING` in `class-style-queries.test.ts` to the number of theme readers left.

## Acceptance
- Given the final tree, then no engine forks a class of the layer, and `STEP_COUNTS` is gone.
- Given the negative case, then `layerForks` names the file and class.
- Given the base pin, then the final class entries are a subset of its 165.

Observability: N/A. Rollback: Reversible. Close: the task contract's batch close, survey included.
