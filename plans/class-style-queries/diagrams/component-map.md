# Component map

What this mission touches. Grey components keep their present path (D1).

```plantuml
@startuml
title csq component map
package "src/core" {
  [style/parse-style (T2)] as PS
  [style/StyleBuilder and StyleQueries] as SB
  [svek/image query ports (T4, T5)] as QP
  [svek/Cluster, ClusterHeader, SvekEdge] as SV
  [style-caller-theme, caller tier (D4)] as CT
  [style-cascade-class files\n(deleted, T15)] as SCC #lightgray
}
package "src/diagrams/class" {
  [parser, class-page-finish (T2)] as PA
  [annotators (T6 to T13)] as AN
  [class box, header, members (T6 to T8)] as CB
  [object, map, json, mixed leaves (T9, T10)] as OB
  [packages (T11)] as PK
  [links, lollipops (T12, T13)] as LK
  [notes\n(#304, untouched)] as NO #lightgray
}
[state name and circles (T14)] as ST
PA --> PS
PS --> SB
AN --> QP
AN --> SV
QP --> SB
SV --> SB
CB --> AN
OB --> AN
PK --> AN
LK --> AN
CB --> CT
OB --> CT
PK --> CT
LK --> CT
ST --> SB
NO --> SCC : noteCascade writer survives
@enduml
```
