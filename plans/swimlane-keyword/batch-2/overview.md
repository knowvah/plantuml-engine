# Batch 2: the two commands

Serial: both tasks write `swimlane-dispatch.ts` and `node-dispatch.ts`.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T2](T2-shared-lane.md) | One executor; the pipe form's colour, `;` and `\n` | inline | `swimlane-dispatch.ts`, `node-dispatch.ts`, `dispatch-support.ts`, `parser.ts`, unit test, the gate, `docs/catalog.md` | T1 | [x] |
| [T3](T3-keyword.md) | `CommandSwimlane2` | inline | `swimlane-dispatch.ts`, `node-dispatch.ts`, unit test, the gate, `DIVERGENCES.md`, `docs/catalog.md` | T2 | [x] |

Close: the README gates, the probe measurer, `render-hash.mts` against `/tmp/swk-base.json`, the journal, the ticks.

Observability and rollback: in each task file.
