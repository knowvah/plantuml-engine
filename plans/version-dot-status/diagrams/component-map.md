# Component map

```plantuml
@startuml
package "src/diagrams/version" {
  component "PSystemVersionFactory\n(unchanged)" as factory
  component "PSystemVersion\n(changed: one addDotStatus,\nno probe)" as page
}
package "src/core" {
  component "version.ts\n(comment only)" as constants
  component "dot-engine-messages.ts\n(no longer imported by the page)" as messages
}
package "accounting" {
  component "authored-baseline.json\ncov-version re-pinned" as baseline
  component "accepted-divergences.json\ncov-version signed" as ledger
  component "DIVERGENCES.md\nthree entries" as doc
}

factory --> page
page --> constants : DOT_ENGINE_VERSION
baseline --> page : measures
ledger --> baseline : quotes the score
doc --> ledger : names the rows
@enduml
```
