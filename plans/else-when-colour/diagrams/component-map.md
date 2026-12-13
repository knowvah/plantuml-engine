# Component map

```plantuml
@startuml
package "src/diagrams/activity/layout" {
  [conditional-builder-arrows.ts\nwithBranchInColor (new)] as A #LightGreen
  [conditional-builder.ts\ntwo-branch] as C #LightYellow
  [conditional-builder-long.ts\nhorizontal, vertical] as L #LightYellow
  [tile-layout-inlabel.ts\nwithEmptyBranchInColor] as I
  [walk-if-*.ts\napplyInColor] as K
}
package "tests/oracle/svg-conformance" {
  [activity-branch-colour.authored] as G #LightGreen
  [unresolved-colour.authored] as U #LightYellow
}
C --> A
L --> A
A --> I
K --> I
G ..> C
G ..> L
U ..> C
legend
  green: created or gains the port
  yellow: modified
  plain: read only
endlegend
@enduml
```
