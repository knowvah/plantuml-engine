# Batch 2: the three builders

Serial: both tasks write `conditional-builder-long.ts`.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T2](T2-two-branch.md) | `Branch#getInColor` in one function; two-branch and horizontal builders | inline | `conditional-builder-arrows.ts`, `conditional-builder.ts`, `conditional-builder-long.ts`, unit test, both gates, `docs/catalog.md` | T1 | [x] |
| [T3](T3-vertical.md) | The vertical builder | inline | `conditional-builder-long.ts`, unit test, the new gate | T2 | [x] |

Close: the README gates, the probe measurer, `render-hash.mts` against `/tmp/ewc-base.json`, the journal, the ticks.
