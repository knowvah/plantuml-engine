# Data flow: an archimate include through the walk

```plantuml
@startuml
title Proposed: relative targets in bundle text are skipped
participant "render()" as R
participant "prefetch walk" as W
participant "stdlibRegistry" as REG
participant "IncludeStore" as S
participant "TIM interpreter" as TIM

R -> W : source
W -> REG : look up archimate / archimate
REG --> W : Archimate.puml text
W -> S : set the bracketed key
W -> W : scan both branches of the if
note right of W
  themes/shared_style.puml
  is relative, in bundle text:
  skipped, never fetched
end note
W -> REG : look up archimate / themes/shared_style
REG --> W : shared_style text
W -> S : set the bracketed key
W --> R : filled store
R -> TIM : source and store
TIM -> S : read the live branch only
S --> TIM : shared_style text
TIM --> R : preprocessed lines
@enduml
```
