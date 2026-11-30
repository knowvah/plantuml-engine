# Component map: what each batch touches

```plantuml
@startuml
skinparam componentStyle rectangle
package "src/core" {
  component "style/ (StyleBuilder, StyleQueries)" as STY
  component "style dispatch (T1)" as DISP
  component "svek/image query sites (T5)" as IMG
  component "D4 caller helper (T5)" as D4
  component "style-cascade-state.ts\n(deleted, T10)" as CAS
}
package "src/diagrams/state" {
  component "StateDiagram + parser (T1)" as SD
  component "commands: Stereogroup (T4)" as CMD
  component "pseudostates (T6)" as PS
  component "boxes (T7a, T7b)" as BOX
  component "composites (T8)" as COMP
  component "transitions (T9)" as TR
}
SD --> DISP : builds the builder
DISP --> STY : executes declarations
CMD --> SD : stereotype and colours on entities
PS --> IMG : pseudostate query
BOX --> IMG : name, description, body zones
COMP --> IMG : group query
TR --> IMG : arrow query
PS --> D4 : caller theme
BOX --> D4 : caller theme
@enduml
```
