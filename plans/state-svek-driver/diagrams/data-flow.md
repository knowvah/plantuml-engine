# Data flow: a state diagram after this step

Layout and the transition lines both go through core. State keeps the read-back of each pass into state ids,
the composite spec builders, and the drawing of clusters, nodes and notes.

```plantuml
@startuml
participant "state layout.ts" as L
participant "state-svek-composite.ts\nlayoutCompositeThroughCore" as C
participant "CucaDiagramFileMakerSvek" as M
participant "CucaDiagramSimplifierState" as S
participant "GroupMakerState" as G
participant "GraphvizImageBuilder" as B
participant "DotStringFactory" as F
participant "layoutGraph (dot-engine)" as D
participant "state-svek-pass-read.ts\nrenamePass, drawnClustersOf" as R
participant "state renderer" as V
participant "state-svek-lines.ts" as K
participant "core SvekEdge" as E

L -> C : layoutCompositeThroughCore(ast)
C -> M : getTextBlock(seams: leafImageOf, minMaxOf)
M -> S : simplify(diagram)
loop each autarkic composite, deepest first
  S -> G : getImage()
  G -> B : buildImage (group pass)
  B -> F : createDotString, getSvg, solve
  F -> D : DotInputGraph
  D --> F : DotLayoutResult
  G --> S : InnerStateAutonom or ConcurrentStates
  B -> C : minMaxOf(pass result)
  C -> R : renamePass, drawnClustersOf
  R --> C : state-id pass, drawn cluster rects
  C -> C : build the composite spec (resolvedAutonom)
  S -> S : overrideImage(group)
end
M -> B : buildImage (root pass)
B -> F : createDotString, getSvg, solve
F -> D : DotInputGraph
D --> F : DotLayoutResult
B --> M : SvekResult
M --> C : SvekResult
C -> R : renamePass, drawnClustersOf (root pass)
C --> L : StateGeometry with lines
L -> V : StateGeometry
V -> V : draw clusters, nodes, notes (state code)
V -> K : draw each pass's lines
K -> E : SvekEdge drawU (path, label, extremities)
@enduml
```
