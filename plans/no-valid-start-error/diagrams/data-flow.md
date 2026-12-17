# Data flow: a source whose `@startchart` never closes

```plantuml
@startuml
participant Caller
participant "renderSync" as R
participant "readBlockUmls" as B
participant "noValidStartSvg" as N
participant "GraphicStrings" as G
participant "exportTo" as E

Caller -> R : source with an unclosed start line
R -> B : source
B -> B : split loop ends with an open block
B -> B : START_TYPE on the trimmed first line gives chart
B --> R : no blocks, type chart
R -> N : type chart
N -> N : message is "@startchart without @endchart"
N -> G : createForError, red off
G --> N : green bold 14 on black
N -> E : text block, margin none
E --> R : SVG
R --> Caller : the jar's error image
@enduml
```
