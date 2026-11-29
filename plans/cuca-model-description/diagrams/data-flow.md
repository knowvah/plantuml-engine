# Data flow after the description move

The parser drives one `DescriptionDiagram` per page; the projection feeds the unchanged layout, ELK and render. The
projection goes when the svek umbrellas (#301, #303) move layout onto core.

```plantuml
@startuml
skinparam componentStyle rectangle
component "command-table*.ts, *-grammar.ts\n(regex grammar, kept until #300)" as cmds
component "DescriptionDiagram\n(extends AbstractEntityDiagram)" as dd
component "core Entity / Link / Quark\nHideOrShow, Plasma" as core
component "description-ast-from-diagram.ts\n(projection, transitional)" as proj
component "layout.ts / description-elk-adapter.ts" as layout
component "renderer.ts" as render
cmds --> dd : actions, one diagram per page
dd --> core : quarkInContext, reallyCreateLeaf,\ngotoGroup, addLink, hideOrShow2
dd --> proj : groups, leafs, links, side records (D6)
core --> proj : isHidden, isRemoved, uids
proj --> layout : DescriptionDiagramAST\n(node.entity, link.link)
layout --> render : DescriptionGeometry
layout ..> core : isAutarkic, isInverted\n(through node.entity)
@enduml
```
