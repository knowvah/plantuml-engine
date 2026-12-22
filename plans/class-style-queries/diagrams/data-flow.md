# Data flow after the mission

One class element's style, from source line to SVG attribute. Notes (#304) and skinparam-only settings keep the theme.

```plantuml
@startuml
title csq: where a class element's style comes from
participant "class parser" as P
participant "ClassSkinParam\n(style dispatch)" as SP
participant "core Entity / Link" as E
participant "class annotators\n(layoutSync)" as A
participant "core query ports" as Q
participant "sizer and renderer" as R
participant "style-caller-theme\n(D4)" as CT
P -> SP : skinparam and style lines, in order
P -> E : create, capturing the current builder
A -> E : entity builder, or link builder
A -> SP : diagram builder, where upstream reads that
A -> Q : builder, stereotype, stereostyles
Q --> A : merged Style
A -> R : one Style object, through the geometry
R -> CT : style value and the pre-move theme expression
CT --> R : style value, or the caller theme's over an untouched default
@enduml
```
