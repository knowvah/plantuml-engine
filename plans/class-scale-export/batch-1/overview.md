# Batch 1: the shared exporter layer

Two fixes that class needs from core before it can scale there. Each stands alone.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T1](T1-tag-only-edits.md) | The string passes edit tag attributes, never text | inline | `src/core/{annotations/coord-shift,TextBlockExporter}.ts`, tests | T0 | [x] |
| [T2](T2-diagram-border.md) | One `maybeDrawBorder`; state background untruncated | inline | `src/core/{diagram-border,assemble-svg,assemble-svg-sequence}.ts`, `src/diagrams/{class,sequence}/renderer-document.ts`, `src/diagrams/state/renderer.ts`, tests | T1 | [x] |

Close: the task contract's batch close. The snapshot must show 0 further.
