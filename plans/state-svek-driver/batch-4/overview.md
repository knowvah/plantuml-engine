# Batch 4: composites onto the driver

Every state diagram lays out through the core maker. `CucaDiagramSimplifierState` turns each autarkic composite into
a leaf carrying an `InnerStateAutonom` (or `ConcurrentStates`); the rest stay nested clusters of whichever pass reaches
them (`ClusterManager`). The composite-pass pipeline (`state-composite-pass*.ts`, `-autonom.ts`, `-concurrent.ts`
passes, `-drawn-rects.ts`, `-edge-label.ts`, `-geo*.ts` mapping, `state-leaf-node.ts`) retires. After T10c,
`layoutGraph` has no caller in `src/diagrams/state/`.

The state size backlog (`oracle/goldens/state/size-backlog.json`) carries most of what this pipeline learned. Read its
`_doc` before T10a. Each mechanism it names must hold on the core path, or be found in core already.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T10a | Non-autarkic composites as core clusters on the root pass; the cluster read-back | orchestrator or `typescript-pro` | `src/diagrams/state/{layout,state-svek-geometry}.ts`, retire `state-composite-cluster.ts` (layout half), `state-composite-drawn-rects.ts` | T9 | [x] |
| T10b | Autarkic composites through `CucaDiagramSimplifierState`/`GroupMakerState`; nested read-back in absolute coordinates | same | the same two, retire `state-composite-autonom.ts`, `state-composite-pass*.ts`, `state-leaf-node.ts`, `state-composite-sizing.ts` | T10a | [x] |
| T10c | Concurrent states (`ConcurrentStates`); composite transitions and notes on the core edge path; remove the old pipeline | same | the same two, retire `state-composite-concurrent.ts` (passes), `state-composite-edge-label.ts`, `state-note-lines.ts`, `state-note-attach.ts`, `state-svek-draw-order.ts`, the flat/composite split in `layout.ts` | T10b | [x] |

T10a-T10c may need to land as one commit, as step 1's T9a+T9b did (sdc journal row 13), if an intermediate state does
not compile. Journal the reason. Each commit still needs green gates.

Close: the task contract's batch close, survey included.
