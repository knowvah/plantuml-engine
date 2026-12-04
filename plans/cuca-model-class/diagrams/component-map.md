# Component map: what each task retires

Each class copy on the left is replaced by the core method on the right. Arrows name the task. Rendered through
`scripts/oracle-render.sh` at planning with no error page.

```plantuml
@startuml
left to right direction
package "src/diagrams/class (retired or reduced)" {
  component "class-parse-state.ts, class-ensure-classifier.ts\nclass-namespace-resolve.ts (index, counter, names)" as ps
  component "class-container.ts, class-together.ts\nclass-namespace-pack.ts" as groups
  component "class-assoc-*.ts, class-lollipop.ts\nnormalizeSameConnectionLengths" as links
  component "class-notes.ts, class-note-*.ts\ntipGroupsSeen" as notes
  component "class-directives*.ts, class-member-portion.ts\nnote-hidden.ts (parse-end and layout folds)" as hide
  component "ast.ts, class-edge-geo.ts\nrenderer-note-connector.ts" as down
}
package "src/core and the new ports" {
  component "ClassDiagram\nquarkInContext, reallyCreateLeaf, cpt1, Plasma" as cq
  component "AbstractEntityDiagram\ngotoGroup, gotoTogether, packSomePackage" as cg
  component "AbstractClassOrObjectDiagram\nassociationClass, insertBetween, addLink" as cl
  component "NOTE and TIPS leaves + Link\nLink.addNote" as cn
  component "HideOrShow, showPortion\nisHidden, isRemoved" as ch
  component "Entity / Link getters\nuid, isInverted" as ce
}
ps --> cq : T4a
groups --> cg : T4b, T7
links --> cl : T1, T5
notes --> cn : T7
hide --> ch : T8, T9
down --> ce : T10
@enduml
```
