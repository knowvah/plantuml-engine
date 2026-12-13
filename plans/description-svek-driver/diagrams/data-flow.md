# Data flow: a description diagram after this step

Layout and lines go through core. Description keeps its leaf sizers, the read-back, and the drawing of clusters, nodes
and notes.

```plantuml
@startuml
participant "description layout.ts" as L
participant "CucaDiagramFileMakerSvek" as M
participant "GraphvizImageBuilder" as B
participant "description-leaf-image.ts" as I
participant "DotStringFactory" as F
participant "layoutGraph (dot-engine)" as D
participant "description-svek-read.ts" as R
participant "description renderer" as V
participant "core drawEdges" as E

L -> L : build phantom groups, read entity names
L -> M : getTextBlock(seams)
M -> B : buildImage (ordered links)
loop each leaf
  B -> I : leafImageOf(entity)
  I --> B : size, shape, shield, ports
end
B -> F : createDotString, getSvg, solve
F -> D : DotInputGraph
D --> F : DotLayoutResult
B --> M : SvekResult
M --> L : SvekResult
L -> R : read the solved Bibliotekon
R --> L : DescriptionGeometry with the live pass
L -> V : DescriptionGeometry
V -> V : draw clusters, nodes, notes
V -> E : draw the pass's lines
@enduml
```
