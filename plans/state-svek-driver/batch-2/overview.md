# Batch 2: what core lacks for state

Port into `src/core/` what state needs from the driver, each unit-tested against values state's copies produce today
for the same input. No state layout calls the driver yet, so the state snapshot stays at 0. Only T6 changes a path
other engines take (the link-note merge): it runs the five-engine snapshot and the jar-ward check.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T3 | Leaf image and extent seams (D2, D4); state's `StateLeafImage` adapter; skin param gaps | orchestrator or `typescript-pro` | `src/core/svek/{svek-driver-seams,GraphvizImageBuilder,SvekResult}.ts`, `src/diagrams/state/state-leaf-image.ts` (new) | T2 | [x] |
| T4 | `InnerStateAutonom`, `ConcurrentStates` | same | `src/core/svek/{InnerStateAutonom,ConcurrentStates}.ts` (new) | T3 | [x] |
| T5 | `CucaDiagramSimplifierState`, `GroupMakerState`, the maker's `STATE` arm | same | `src/core/dot/CucaDiagramSimplifierState.ts`, `src/core/svek/GroupMakerState.ts` (new), `CucaDiagramFileMakerSvek.ts`, `GraphvizImageBuilder.ts` | T4 | [x] |
| T6 | Upstream's `note on link` merge in core `svek-edge-texts.ts` (D6) | same | `src/core/svek/svek-edge-texts.ts` (+ sibling) | T2 | [x] |
| T7 | Kermor cluster notes: `Entity#addNote`/`getNotes`, cluster DOT, `solve` arm | same | `src/core/abel/Entity.ts`, `src/core/svek/{cluster-dot-string,cluster-layout,DotStringFactory}.ts` | T2 | [x] |

Run the tasks serially in this order (one writer at a time). T6 and T7 do not depend on T3-T5, but they share
`GraphvizImageBuilder`'s neighbours and the snapshot. Tests go under `tests/unit/core/svek/` and
`tests/unit/core/dot/`, one file per class.

Close: the task contract's batch close, survey included.
