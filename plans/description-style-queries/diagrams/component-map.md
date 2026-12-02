# Component map

What this mission touches. Grey components keep their theme path (D1).

```plantuml
@startuml
title dsq component map
package "src/core" {
  [style/StyleBuilder + StyleQueries] as SB
  [svek/image/EntityImageDescription\n(query part, T4)] as EID
  [svek/Cluster getStyle (T4)] as CL
  [svek/ClusterHeader (T4)] as CH
  [svek/SvekEdge + style-reads (T4)] as SE
  [style-caller-theme (D4)] as CT
  [style-cascade-description\n(deleted, T8)] as SCD #lightgray
  [theme-element-resolve\n(kept for other engines)] as TER #lightgray
}
package "src/diagrams/description" {
  [description-entity-style (T1, T4)] as DES
  [renderer-entity (T5)] as RE
  [renderer-cluster (T6)] as RC
  [renderer-edge + elk adapter (T7)] as RED
  [renderer-note\n(#304, untouched)] as RN #lightgray
}
EID --> SB : getMergedStyle
CL --> SB : getMergedStyle
CH --> SB : getMergedStyle
SE --> SB : getMergedStyle
DES --> EID : leaf queries
DES --> CL : group query
DES --> CH : header queries
DES --> SE : arrow and cardinality
RE --> DES : entityStyle
RC --> DES : entityStyle cluster
RED --> DES : arrowStyle
RE --> CT : caller tier
RC --> CT : caller tier
RED --> CT : caller tier
RN --> TER : note buckets
@enduml
```
