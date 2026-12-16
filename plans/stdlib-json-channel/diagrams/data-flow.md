# Data flow: `%load_json('<office/all.json>')`

```plantuml
@startuml
participant "LoadJson" as L
participant "preprocessor env" as E
participant "include store" as I
participant "stdlibStore lookup" as S
L -> E : getStdlibJsonResource("office/all.json")
E -> I : getJsonResource("office/all.json")
I -> S : same name
alt no slash, or bundle segment not lowercase, or unknown bundle
  S --> E : undefined
  E --> L : undefined, so the default JSON is parsed
else bundle has no json channel
  S --> E : undefined
else channel present, key missing
  S -> S : throw NullPointerException
  note right : the jar crashes here too (Stdlib.java:131)
else hit
  S --> E : raw JSON text
  E --> L : JSON.parse(text)
end
@enduml
```

Under `render()`, the prefetch walk first scans every text for these literals and records the registry bundles they
name on the `BackedIncludeStore`, which answers from its base store first (decisions.md D4).
