# Component map

```plantuml
@startuml
package "src/diagrams/activity" {
  [swimlane-dispatch.ts\nboth commands, one executor] as L #LightGreen
  [node-dispatch.ts] as N #LightYellow
  [dispatch-support.ts] as D #LightYellow
  [parser.ts] as P #LightYellow
  [ast.ts] as A #LightYellow
  [swimlane-strategy.ts] as S
  [dispatch-newline-sentinels.ts] as W
  [layout/swimlane-title.ts] as T
}
package "src/core/klimt/color" {
  [ColorParser.ts\nCOLOR_REGEXP] as C #LightYellow
  [HColorSet.ts\ncolorOrNeutral] as H
}
package "tests/oracle/svg-conformance" {
  [activity-swimlane-keyword.authored] as G #LightGreen
}
package "tests/unit/activity" {
  [swk-swimlane-dispatch.test.ts] as U #LightGreen
}
N --> L
P --> N
P --> A : swimlaneDisplays
L --> D
L --> S
L --> W
L --> C
L --> H
T ..> A : lane displays, through layout
G ..> S : its message
U ..> L
legend
  green: created
  yellow: modified
  plain: read only
endlegend
@enduml
```
