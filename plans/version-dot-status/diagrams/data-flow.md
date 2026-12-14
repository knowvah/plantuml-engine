# Data flow: the two pages after this mission

`version` and `testdot` reach the same function, as upstream's do (D1). No layout runs on either page.

```plantuml
@startuml
participant "PSystemVersionFactory" as factory
participant "PSystemVersion" as page
participant "addDotStatus" as status
participant "core/version.ts" as constants

factory -> page : createShowVersion
page -> page : four label lines, blank
page -> status : addDotStatus(strings)
status -> constants : DOT_ENGINE_VERSION
status --> page : one line, the engine and its version
page -> page : blank, port credit

factory -> page : createTestDot
page -> constants : fullDescription()
page -> status : addDotStatus(strings)
status -> constants : DOT_ENGINE_VERSION
status --> page : the same line
@enduml
```
