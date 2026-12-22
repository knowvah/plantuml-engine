# Component map

Grey components are deleted.

```plantuml
@startuml
title stf component map
package "src/core" {
  [theme-graph-colors a, c (T4)] as TY
  [theme-config-graph (T4)] as TC
  [skinparam-stereo-keys (T3)] as SK
  [skinparam-accumulator, theme-builder (T3)] as AC
  [skinparam-supersedes-cascade (T3)] as SU
  [style-map-simple-fields, theme (T3)] as SM
  [skinparam-arrow-stereo (T3)] as AR #lightgray
  [style-map-state-box (T3)] as SB #lightgray
}
package "src/diagrams/state" {
  [state-render-colors (T2)] as RC
  [state-box-style, sizing (T2)] as BX
  [state-arrow-style, creole-opts (T2)] as AS
  [renderer-json] as RJ
}
SK --> AC
SK ..> AR
SM ..> SB
AC --> TY
SU --> TY
SM --> TY
TC --> TY
RC --> TY
AS --> TY
BX --> RC
RJ --> RC
@enduml
```
