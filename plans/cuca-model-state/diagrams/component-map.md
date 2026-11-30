# Component map: what each task retires

Each state copy on the left is replaced by the core method on the right. Arrows name the task.

```plantuml
@startuml
left to right direction
package "src/diagrams/state (retired or reduced)" {
  component "state-parse-resolve.ts\nstate-parse-phantom.ts" as resolve
  component "state-parse-state.ts\n(scope stack, counter)" as scope
  component "state-link-add.ts\nstate-check-final.ts" as links
  component "state-directives.ts\nstate-hidden.ts\nstate-orphan-label.ts" as hide
  component "ast-notes.ts\nstate-notes.ts" as notes
  component "state-composite-classify / detect\nstate-entity-position.ts" as down
}
package "src/core and the new port" {
  component "CucaDiagram\nquarkInContextSafe, ensureParentState" as cq
  component "StateDiagram\ngotoGroup, concurrentState, cpt1" as sdc
  component "CucaDiagram.addLink\nLink.getInv, checkFinalError" as cl
  component "HideOrShow\nisHidden, isRemoved" as ch
  component "Entity notes\nNOTE leaf + Link" as cn
  component "Entity\nisAutarkic, getEntityPosition" as ce
}
resolve --> cq : T3a, T3b
scope --> sdc : T3a, T3c
links --> cl : T4
hide --> ch : T5
notes --> cn : T8
down --> ce : T9
@enduml
```
