# Data flow: how the residue is measured, held and accepted

```plantuml
@startuml
participant "residue.mts" as R
participant "our renderer" as O
database "empty-nested.svg\n(jar oracle)" as J
database "json-family-positional.json" as P
database "accepted-divergences.json" as L
participant "positional test" as T
participant "ledger schema test" as S

R -> O : render empty-nested.puml
R -> J : read
R --> R : 9.375 / 9.901 / 1 / 9
T -> P : ceiling (unchanged)
T --> T : residue may not grow
S -> L : new entry: match, scope,\nacceptedBy, reason
@enduml
```
