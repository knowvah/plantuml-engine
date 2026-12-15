# Component map

No component changes; the new test rows exercise the existing iterator chain.

```plantuml
@startuml
component "TContext body executor" as T
component "CodeIteratorIf" as I
component "CodeIteratorWhile" as W
component "CodeIteratorForeach" as F
component "preprocessOrError" as P
component "PSystemError (error page)" as E
component "unclosed-loops.test.ts (extended)" as G #LightYellow
T --> I : builds the chain
I --> W : pulls lines
W --> F : pulls lines
P --> T : runs the body
P --> E : unclosed block error
G ..> P : authored and upstream rows
G ..> E : first error position and message
@enduml
```
