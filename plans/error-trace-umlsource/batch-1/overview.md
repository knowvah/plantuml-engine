# Batch 1: the located source

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T0 | Commit this brief; record base sha and baseline | inline | `plans/error-trace-umlsource/` | none | [x] |
| [T1](T1-located-source.md) | Located `UmlSource` on `BlockUmlOk` | inline | see task | T0 | [x] |
| [T2](T2-block-error-page.md) | Error pages drawn from the block | inline | see task | T1 | [x] |

Serial: T2 consumes T1's interface.

## T0

1. `git rev-parse HEAD`: journal it as `<base>` unless the execution prompt names one.
2. Run `listing-probe.mts` (README) and `npx jiti plans/error-trace-umlsource/measurements/ambiguous-probe.mts`. Keep
   the base JSON in `/tmp`: every later run is compared with it, row by row. Expect 612 `same`. A different count means
   the tree moved since planning: journal it and use the new count as the base, unless a `same` row was lost.
3. Commit the brief as `docs(plans): brief for error-page trace lines (#287)` with `Refs: #287` and the harness
   `Co-Authored-By` trailer.

Batch close: full gates (README). Observability N/A. Rollback Reversible.
