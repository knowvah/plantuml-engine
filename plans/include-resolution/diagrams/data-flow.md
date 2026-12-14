# Data flow: `render()` of a diagram with a nested include

```plantuml
@startuml
participant "render" as R
participant "prefetch walk" as W
participant "PathSystem" as P
participant "fetcher" as F
participant "IncludeStore" as S
participant "IncludeExecutor" as I

R -> W : diagram text, folder = root
W -> P : candidates("lib/a.iuml")
P --> W : keys [lib/a.iuml]
W -> F : lib/a.iuml
F --> W : text
W -> S : set lib/a.iuml
W -> W : scan that text, folder = lib
W -> P : candidates("b.iuml")
P --> W : keys [lib/b.iuml], then each archive's root
W -> F : lib/b.iuml
W -> S : set lib/b.iuml
R -> I : interpret
I -> P : getInputFile(store, "lib/a.iuml")
I -> I : folder = lib, remember (path, selector)
I -> P : getInputFile(store, "b.iuml")
P -> S : get lib/b.iuml
I -> I : restore the folder
@enduml
```
