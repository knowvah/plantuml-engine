# Batch 4: retire `scaleK`

The factor is 1 everywhere in class. Remove it from the leaves upward: `ScaledTheme` extends `Theme`, so a function that
asks for `Theme` accepts both, and every step compiles. No drawn byte may change in this batch.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T6](T6-boxes-notes.md) | Classifier boxes, bodies and notes | inline | `src/diagrams/class/renderer-{note,classifier,body,bullet}*.ts`, `class-badge.ts`, tests | T5 | [x] |
| [T7](T7-groups-shapes.md) | Groups, icons, USymbol and state leaves, headers | inline | `src/diagrams/class/class-{namespace,visibility,group,empty}*.ts` and the files T7 lists, tests | T6 | [x] |
| [T8](T8-type.md) | The type itself, the renderer and the document | inline | `src/diagrams/class/{class-scale-geo,renderer,renderer-leaf,renderer-document,class-svek-read}.ts`, tests | T7 | [x] |

Close: the task contract's batch close, plus a capture at the start of the batch: `compare` against it must read
`0 changed`.
