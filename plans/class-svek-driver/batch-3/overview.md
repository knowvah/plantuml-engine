# Batch 3: the model core reads

Class still lays out through its own path. These tasks make its core diagram carry what upstream's commands put there,
until the spike shows no gap. The class snapshot must show 0 diffs, except where a task names a member it closes.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T8](T8-skin-param.md) | The skin param: direction, sprites | orchestrator or `typescript-pro` | `src/diagrams/class/{ClassDiagram,class-skin-param,class-command-directives}.ts` | T7 | [x] |
| [T9](T9-link-model.md) | The link: labels, arrow, roles, qualifiers, constraint, note | same | `src/diagrams/class/{class-relationship-field-builder,class-link-entities,class-note-on-link}.ts`, `src/core/` for the shared `Labels` | T8 | [x] |
| [T10](T10-groups-notes.md) | Groups, pragmas, kermor notes, ports, hexagon | same | `src/diagrams/class/{class-group-entities,class-command-directives,class-note-entities,class-command-notes,class-shape-leaf}.ts` | T9 | [x] |
| [T11](T11-leaf-image.md) | The leaf-image adapter; the spike at 0 gaps | same | `src/diagrams/class/class-leaf-image.ts` (new), `measurements/spike-core-dot.mts` | T10 | [x] |

Close: the task contract's batch close, survey included. The spike must read: no `DIFF`, no `THROW`.
