# Component map: what each task retires

Each description copy on the left is replaced by the core method on the right. Arrows name the task.

```plantuml
@startuml
left to right direction
package "src/diagrams/description (retired or reduced)" {
  component "parse-state.ts\n(indexes, counter, emitNode)" as ps
  component "command-table-containers.ts\nnamespace-pack.ts, together.ts" as groups
  component "parse-state.ts addLink\nensureEndpoint, resolveStillUnknown" as links
  component "parse-state-notes.ts\nnote-grammar.ts" as notes
  component "element-grammar.ts fold\n(effectiveHiddenIds, effectiveRemovedIds)" as hide
  component "description-elk-adapter.ts\nast-link.ts, renderer-uid.ts" as down
}
package "src/core and the new ports" {
  component "DescriptionDiagram\nquarkInContext, reallyCreateLeaf, cpt1" as cq
  component "AbstractEntityDiagram\ngotoGroup, gotoTogether, packSomePackage" as cg
  component "CucaDiagram.addLink, Link.getInv\nmakeDiagramReady (getDummy)" as cl
  component "NOTE leaf + Link\nLink.addNote" as cn
  component "HideOrShow\nisHidden, isRemoved, isAloneAndUnlinked" as ch
  component "Entity / Link getters\nisAutarkic, isInverted, uid" as ce
}
ps --> cq : T4a
groups --> cg : T1, T4b
links --> cl : T5
notes --> cn : T7
hide --> ch : T8
down --> ce : T10
@enduml
```
