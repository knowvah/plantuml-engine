# Batch 3: flat state onto the driver

Flat state diagrams (`layout.ts:443-444`, `hasAnyComposite` false) lay out through `CucaDiagramFileMakerSvek` and draw
their transitions through core `SvekEdge` (D3). Composites keep the old path until batch 4. From here on, the state
snapshot may move, and only toward the jar (`jar-ward.mts`).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| T8 | Flat layout through the core maker; `StateGeometry` read back from the solved `Bibliotekon`; retire the flat forks | orchestrator or `typescript-pro` | `src/diagrams/state/{layout,state-svek-geometry}.ts` (new), retire `state-dot-graph.ts`, `state-hidden.ts`, `state-note-attach.ts` (flat use) | T3, T5, T6 | [x] |
| T9 | Flat transitions drawn through core `edgeInputsOf`/`drawEdges`; labels from core texts (#201, #254) | same | `src/diagrams/state/{renderer,state-renderer-transitions,state-transition-label}.ts`, retire `state-link-note-merge.ts`, `state-svek-draw-order.ts` (flat) | T8 | [x] |

Close: the task contract's batch close, survey included. Journal the state verdict counts (conformant before/after)
and every `jar-ward.mts` row.
