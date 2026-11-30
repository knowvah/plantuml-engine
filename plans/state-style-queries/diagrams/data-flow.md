# Data flow after the mission

A state element's style, from source to SVG. The theme still carries the caller's choices (D4) and the note styles
(D1); it no longer carries state styles.

```plantuml
@startuml
skinparam componentStyle rectangle
component "block source\n(skinparam, style lines)" as SRC
component "core style dispatch\n(D2)" as DISP
component "StateDiagram skin param\ngetCurrentStyleBuilder()" as SP
component "Entity / Link\n(stereotype, Colors)" as ENT
component "AST projection\nState.entity, Transition.link" as AST
component "core query sites\nEntityImageStateCommon, PseudoState,\nCluster, SvekEdge (D3)" as Q
component "state layout\n(sizes)" as LAY
component "state renderer\n(paint)" as REN
component "buildTheme\n(caller theme, notes)" as TH
SRC --> DISP : declarations in source order
DISP --> SP : mutes the builder
SP --> ENT : every entity shares it
ENT --> AST : back-pointers
AST --> Q : stereotype, builder
Q --> LAY : merged style (font)
Q --> REN : merged style (colours, stroke)
TH --> REN : caller tier only when the style is the skin default (D4)
@enduml
```
