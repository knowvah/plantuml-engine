# Component map

Green is new, yellow changes, red goes.

```plantuml
@startuml
package "src/core" {
  [diagram-border.ts] #palegreen
  [annotations/coord-shift.ts] #khaki
  [TextBlockExporter.ts] #khaki
  [assemble-svg.ts] #khaki
  [assemble-svg-sequence.ts] #khaki
  [later-pages.ts] #khaki
  [svg-format.ts] #khaki
}
package "src/diagrams/class" {
  [layout.ts] #khaki
  [class-layout-multipage.ts] #khaki
  [renderer.ts] #khaki
  [class-layout-scale-resolve.ts] #salmon
  [class-scale-geo, four files] #salmon
  [30 files that take scaleK] #khaki
}
[state and sequence renderers] #khaki
[layout.ts] ..> [class-layout-scale-resolve.ts] : today
[layout.ts] ..> [class-scale-geo, four files] : today
[renderer.ts] --> [assemble-svg.ts]
[assemble-svg.ts] --> [TextBlockExporter.ts]
[assemble-svg.ts] --> [diagram-border.ts]
[assemble-svg-sequence.ts] --> [diagram-border.ts]
[state and sequence renderers] --> [diagram-border.ts]
[TextBlockExporter.ts] --> [annotations/coord-shift.ts]
@enduml
```
