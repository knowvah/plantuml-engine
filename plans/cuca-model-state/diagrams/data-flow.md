# Data flow after the state move

The three passes drive one `StateDiagram`; the projection feeds the unchanged layout. The projection goes when the
svek umbrellas (#301, #303) move layout onto core.

```plantuml
@startuml
skinparam componentStyle rectangle
component "state-commands*.ts\n(regex grammar, kept until #300)" as cmds
component "StateDiagram\n(extends CucaDiagram)" as sd
component "core Entity / Link / Quark\nHideOrShow" as core
component "state-ast-from-diagram.ts\n(projection, transitional)" as proj
component "layout.ts" as layout
component "renderer.ts" as render
cmds --> sd : actions on passes ONE, TWO, THREE
sd --> core : quarkInContext, reallyCreateLeaf,\ngotoGroup, addLink, hideOrShow2
sd --> proj : groups, leafs, links,\nlink scope (D5)
core --> proj : isHidden, isRemoved, uids
proj --> layout : StateDiagramAST\n(State.entity, Transition.link)
layout --> render : StateGeometry
layout ..> core : isAutarkic, getEntityPosition\n(through State.entity)
@enduml
```
