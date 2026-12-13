# Component map: what changes and what only reads

```plantuml
@startuml
rectangle "Changed" {
  file "DIVERGENCES.md" as D
  file "accepted-divergences.json" as L
  file "next-missions.md" as N
}
rectangle "Unchanged" {
  file "json-family-positional.json" as P
  component "docs site" as W
  component "emitter.golden.test.ts" as E
}
D --> L : names the signed id
L --> P : scope cites the pin key
W --> D : publishes
E --> L : checks shape
@enduml
```
