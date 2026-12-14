# Data flow: one lane line

```plantuml
@startuml
participant "node-dispatch.ts\nparseNodes" as P
participant "trySwimlane\n(pipe form)" as A
participant "trySwimlane2\n(keyword, T3)" as B
participant "lane executor\n(T2)" as E
participant "swimlane-strategy.ts" as S
participant "ParseContext" as C

P -> P : trim; keep a lane line's semicolon
P -> A : line
alt the pipe pattern matches
  A -> E : name, colour, label
else
  P -> B : line
  B -> B : head, colour, split at " as "
  B -> E : name, colour, label
end
E -> S : enterSwimlane
alt an instruction came first
  S --> P : refusal, "must be defined at the start"
else
  E -> C : current lane; its colour, neutral if unknown
  E -> C : its display, split into lines
  E --> P : next line
end
@enduml
```
