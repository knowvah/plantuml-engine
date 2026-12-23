# Batch 4: the move

T11 proved that the core driver builds the same graph, so every failure here is in the read-back or the drawing. From
here on the class snapshot may move, and only toward the jar (`jar-ward.mts`).

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T12](T12-layout.md) | Lay out through the core maker; read `ClassGeometry` back | orchestrator or `typescript-pro` | `src/diagrams/class/{layout,class-layout-multipage,class-svek-pass,class-svek-read}.ts`; retire the DOT builders | T11 | [x] |
| [T13](T13-lines.md) | Lines drawn by core `drawEdges`, at scale and per page | same | `src/diagrams/class/{class-svek-lines,renderer,class-scale-geo}.ts`; retire the line files | T12 | [x] |
| [T14](T14-clusters-notes.md) | Clusters, neighbourhoods, notes and the opale choice from the solved pass | same | `src/diagrams/class/{class-svek-read,renderer-group,renderer-note-dispatch,renderer-leaf}.ts`; retire `note-freestanding`, `note-hidden` | T13 | [x] |
| [T15](T15-uids.md) | Uids from the core diagram | same | `src/diagrams/class/renderer-uid.ts`; retire `class-magma`, `class-creation-order` | T14 | [x] |
| [T16](T16-elk.md) | The ELK path reads the core model; the last shared files retire | same | `src/diagrams/class/{class-elk-adapter,class-elk-layout,renderer-elk}.ts` | T15 | [x] |

T12 to T16 run one at a time. In dsd the same five tasks became one commit, because the renderer, the ink walk and the
ELK adapter all read the geometry that the first one replaces. If that happens here, journal it, but still check the
acceptance of each task on its own.

Close: the task contract's batch close, survey included. Journal the class, object and unknown verdict counts (before
and after) and every `jar-ward.mts` row.
