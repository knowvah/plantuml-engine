# Component map

Grey components are deleted.

```plantuml
@startuml
title ctc component map
package "src/core" {
  [theme-config (T2)] as TC
  [field tables (T3, T4)] as FT
  [BlockUmlBuilder (T2)] as BB
  [build-theme (T2, T5)] as BT
  [style-caller-theme, tier, class-fields (T9)] as SC #lightgray
  [style/StyledQuery (T9)] as SQ #lightgray
}
package "src/diagrams" {
  [description (T6)] as DE
  [state (T7)] as ST
  [class (T8)] as CL
  [description-caller-links, -note] as DC #lightgray
  [state-svek-caller-theme, state-link-style] as SS #lightgray
}
[merged styles] as MS
TC --> FT
TC --> BB : lines
BB --> MS : declarations in order
BB --> BT
DE --> MS
ST --> MS
CL --> MS
DC ..> SC
SS ..> SC
SC ..> SQ
@enduml
```
