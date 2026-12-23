# Data flow: a class diagram after this step

Layout and lines go through core. Class keeps its leaf sizers, the read-back, and the string drawing of clusters, leaves
and notes. The ink walk and the draw each run once per pass (D5).

```plantuml
@startuml
participant "class layout.ts" as L
participant "class-svek-pass.ts" as P
participant "CucaDiagramFileMakerSvek" as M
participant "class-leaf-image.ts" as I
participant "DotStringFactory" as F
participant "layoutGraph (dot-engine)" as D
participant "class renderer.ts" as V
participant "core drawEdges" as E

loop each page
  L -> P : core diagram, records by entity
  P -> M : getTextBlock(seams)
  loop each leaf
    M -> I : leafImageOf(entity)
    I --> M : size, shape, shield, ports
  end
  M -> F : createDotString, solve
  F -> D : DotInputGraph
  D --> F : DotLayoutResult
  M -> P : minMaxOf(SvekResult)
  P -> E : ink walk of the lines
  P --> M : ink of leaves, clusters and lines
  M --> P : SvekResult, moved once
  P --> L : page geometry with its live pass
end
L -> L : stack pages, scale leaves and clusters
L -> V : ClassGeometry
V -> V : draw clusters, leaves, notes as strings
V -> E : draw each page's lines at the scale factor
E --> V : klimt fragment
@enduml
```
