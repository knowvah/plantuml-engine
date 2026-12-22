# Data flow: a state's colour, before and after

The merged-style path exists today. The mission removes the second path.

```plantuml
@startuml
title A state colour set by a document or a caller
participant "document or\ncaller theme" as D
participant "skinparam and\nstyle passes" as P
participant "Theme\ncolors.graph.state*" as T
participant "entity's merged style" as M
participant "state engine" as S

D -> P : skinparam or style lines
P -> M : declarations in order
S -> M : the image's own query
M --> S : value drawn

group removed by this mission
  P -> T : T3 stops the writes
  S -> T : T2 stops the reads
  T --> S : json leaf, history circle, label link
end
@enduml
```
