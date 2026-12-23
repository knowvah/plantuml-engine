# Data flow: a scaled class diagram after this mission

The factor is computed once, after the chrome is composed, and applied once.

```plantuml
@startuml
participant "class layout.ts" as L
participant "class renderer.ts" as R
participant "annotations (chrome)" as C
participant "assemble-svg.ts" as A
participant "TextBlockExporter.ts" as E

L -> R : ClassGeometry at 1x, with its ScaleSpec
note over L : svek, ELK and each newpage page alike
R -> R : draw at 1x, numbers not rounded yet
R -> C : fragment with scaleSpec, dpi, numbersDeferred
C -> A : block and chrome, exportedDimension
A -> A : border at exportedDimension
A -> E : exportTo(fragment, content)
E -> E : factor = scale * dpi / 96
E --> A : body, width and height, formatted once
A -> A : background at the exported size
@enduml
```
