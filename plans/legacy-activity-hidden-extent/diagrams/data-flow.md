# Data flow: how a hidden entity reaches the document size

```plantuml
@startuml
participant "renderSync" as R
participant "SvekResult" as S
participant "ink walk (LimitFinder)" as L
participant "render (UGraphic)" as U
R -> S : calculateDimension
S -> L : drawAll(ug, respectHidden = false)
note right of L : hidden node and line drawn whole,\nas LimitFinder.java:79 measures through UHidden
L --> S : min and max, so the document size
R -> S : drawU
S -> U : drawAll(ug, respectHidden = true)
note right of U : a hidden node draws nothing,\na hidden line writes only its comment
@enduml
```
