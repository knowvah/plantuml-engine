# Component map: the engines after this mission

```plantuml
@startuml
package "src/core" {
  [skin/SkinParam.ts] as P
  [klimt/creole/lazy-atom-ops.ts (new)] as L
  [skin/SkinParamFont.ts] as F
  [annotations/blocks-creole.ts] as A
  [style/mindmap-style-builder.ts] as S
  [klimt/sprite (listsprite)] as Q
}
package "src/diagrams" {
  [activity-legacy, board, chart, cheneer,\nebnf, files, gantt, mindmap, nwdiag,\npacketdiag, timing, wbs, wire] as E
  [regex] as R
  [state] as T
  [ClassSkinParam] as C
  [DescriptionSkinParam] as D
}
E --> P : constructs
R --> P : constructs
T --> P : constructs
Q --> P : constructs
C --|> D
D --|> P
P --> L : wraps the atom ops
P --> F : getFont, getFontHtmlColor
P --> S : the style half
P --> A : chromeAtomOps
@enduml
```
