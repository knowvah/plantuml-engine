# Data flow

How a bumped upstream year reaches the port after this mission.

```plantuml
@startuml
participant "oracle re-pin" as Repin
participant "cov-licen*.svg" as Jar
participant "License.test.ts" as Test
participant "License.ts" as License
Repin -> Jar : re-capture with the new jar
Test -> Jar : read the year range
Test -> License : read the Ported from line
Test --> Repin : fail while the ranges differ
Repin -> License : update the literal
Test --> Repin : pass
@enduml
```
