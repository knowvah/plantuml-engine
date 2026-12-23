# Batch 3: pages

`newpage` exports each page by itself.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T5](T5-pages.md) | Each page keeps its own dimension, margin and scale; `dpi` is handed on | inline | `src/diagrams/class/{class-layout-multipage,class-geo-geometry-types}.ts`, `src/core/later-pages.ts`, tests | T4 | [x] |

Close: the task contract's batch close. Every scaled multi-page input must now be at or below its base distance.
