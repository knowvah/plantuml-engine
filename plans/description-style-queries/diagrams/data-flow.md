# Data flow after the mission

One element's style, from source line to SVG attribute. Notes (#304) and skinparam-only settings keep their theme path.

```plantuml
@startuml
title dsq: where a description element's style comes from
participant "parser\n(commands)" as P
participant "DescriptionSkinParam\n(dispatch builder)" as SP
participant "core Entity" as E
participant "core query ports\n(EntityImageDescription,\nCluster, ClusterHeader, SvekEdge)" as Q
participant "description-entity-style" as DES
participant "layout / renderer" as R
participant "style-caller-theme\n(D4)" as CT
P -> SP : skinparam and style lines, in order
P -> E : create entity with stereotype and colours
E -> SP : getCurrentStyleBuilder (Entity.java 760-773)
DES -> E : builder, stereotype, colours
DES -> Q : upstream query for the element
Q --> DES : merged Style
DES -> R : node.entityStyle, link.arrowStyle
R -> CT : value and pre-dsq expression
CT --> R : style value, or the caller theme's value when the value is the untouched default
@enduml
```
