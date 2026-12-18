# Batch 2: the exact index

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T3](T3-index-plumbing.md) | `traceIndexes`, `traceIndex`, cuts, page uses it | inline | see task | T2 | [x] |
| [T4](T4-line-factories.md) | Factories that loop over `source.lines` or `seedSourceLines` | inline | see task | T3 | [x] |
| [T5](T5-cuca-sequence-activity.md) | Class, description, state, sequence, activity | inline | see task | T3 | [x] |
| [T6](T6-score.md) | Score by trace size | inline | see task | T4, T5 | [x] |

Serial, one session: T4 and T5 have disjoint write-sets, but each is a short mechanical pass over the same contract, so
two agents would cost more than they save. T6 must be last (D7).

Batch close: full gates, then `listing-probe` (at least 644 `same`, no row lost). Observability N/A. Rollback Reversible.
