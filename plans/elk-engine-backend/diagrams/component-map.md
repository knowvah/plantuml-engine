# Component map — after the mission

Components touched by the mission, and how a `!pragma layout elk` render reaches elk-engine. elkjs and its four
modules are gone; the proxy layer and the maker are unchanged.

```plantuml
@startuml
skinparam componentStyle rectangle
package "src/core/elk" {
  [CucaDiagramFileMakerElk] as Maker
  [proxy layer] as Proxy
  [elk-backend.ts seam] as Seam
  [elk-engine-backend.ts] as Backend
  [load-elk.ts] as Load
}
[layout-services.ts] as Services
[index.ts render / renderSync] as Index
[@knowvah/elk-engine 1.2.3] as Engine
Index --> Services : asks for layout services
Services --> Load : render() only, when the diagram needs ELK
Load --> Engine : dynamic import
Load --> Backend : createElkEngineBackend(module)
Backend ..|> Seam : implements
Maker --> Proxy : builds the graph through
Proxy --> Seam : factories and layout
Backend --> Engine : ElkGraphUtil, RecursiveGraphLayoutEngine
@enduml
```
