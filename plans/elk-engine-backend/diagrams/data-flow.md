# Data flow — one ELK render through `render()`

`renderSync` follows the same path from `layoutSync` on, with the backend the caller passed as `options.elk`.

```plantuml
@startuml
participant "render()" as R
participant "layout-services" as S
participant "load-elk" as L
participant "elk-engine-backend" as B
participant "CucaDiagramFileMakerElk" as M
participant "@knowvah/elk-engine" as E
R -> S : layoutServices(plugin, ast, options)
S -> L : loadElk(), only when the diagram requires ELK
L -> E : import('@knowvah/elk-engine')
E --> L : module namespace
L -> B : createElkEngineBackend(module)
B --> S : ElkBackend
S --> R : services with elk
R -> M : layoutSync(..., services)
M -> B : createGraph / createNode / createLabel / createSimpleEdge
B -> E : ElkGraphUtil factories, one wrapper per true object
M -> B : setProperty(key, proxy value)
B -> E : CoreOptions field, real enum, ElkPadding or the equivalent set
M -> B : layout(root)
B -> E : register LayeredMetaDataProvider once, then RecursiveGraphLayoutEngine.layout
E --> M : positions, sizes, sections read through the wrappers
@enduml
```
