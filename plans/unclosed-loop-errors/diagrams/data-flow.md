# Data flow: an open loop at end of body

```plantuml
@startuml
participant "preprocessOrError" as P
participant "outer iterator" as O
participant "CodeIteratorForeach" as F
participant "source" as S
P -> O : peek()
O -> F : peek()
F -> S : peek()
S --> F : null (body ended)
alt opened stack is not empty
  F -> F : logs.add(last opened line)
  F --> P : throw EaterException("!foreach without !endfor")
  P -> P : error page on the line left open
else opened stack is empty
  F --> O : null
end
@enduml
```
