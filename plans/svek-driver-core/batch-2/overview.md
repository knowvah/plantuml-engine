# Batch 2: the core driver

Port the layer into `src/core/` from the leaves up. Each class is unit-tested against values the engine copy produces
today for the same input, so batch 3 swaps in a class already shown equal. Nothing in an engine calls the new classes
yet, except where a task says so; the five-engine snapshot must stay at 0.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T3 | `DotData`, `Bibliotekon` (real class), `ClusterManager`, `ColorSequence` | orchestrator or `typescript-pro` | `src/core/dot/DotData.ts`, `src/core/svek/{Bibliotekon,ClusterManager,ColorSequence}.ts`, `src/core/abel/{Bibliotekon,Link,LinkBase}.ts` | T2 | [x] |
| T4 | `SvekNode` | same | `src/core/svek/SvekNode.ts` (+ siblings) | T3 | [x] |
| T5 | `SvekEdge` construction half: texts, DOT line, dzetas, solve | same | `src/core/svek/svek-edge-*.ts`, `SvekEdge.ts` (wiring only) | T3, T4 | [x] |
| T6 | `DotStringFactory` | same | `src/core/svek/DotStringFactory.ts` (+ siblings) | T4, T5 | [x] |
| T7 | `GraphvizImageBuilder` | same | `src/core/svek/GraphvizImageBuilder.ts` (+ siblings) | T6 | [x] |
| T8 | `SvekResult` class, `CucaDiagramFileMaker`/`CucaDiagramFileMakerSvek`, `GroupMakerActivity`, `CucaDiagramSimplifierActivity` | same | `src/core/svek/{SvekResult,CucaDiagramFileMaker,CucaDiagramFileMakerSvek,GroupMakerActivity}.ts`, `src/core/dot/CucaDiagramSimplifierActivity.ts` | T7 | [x] |

Tests go under `tests/unit/core/svek/` and `tests/unit/core/dot/`, one file per class.

Every task that adds a class of this layer regenerates `cuca-fork-pin.json` (entries added for class, description and
state files that cite it without importing it, D7) and journals the added entries by engine.

Close: the task contract's batch close, including the survey (core files that other engines import may have moved).
