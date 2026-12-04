# Data flow (sdc)

Legacy activity and Chen EER after batch 4. Class, description and state keep calling `layoutGraph` from their own builders (D7).

```plantuml
@startuml
title Legacy activity / Chen EER layout after sdc (D2, D5)
participant "engine layout.ts" as L
participant "CucaDiagramFileMakerSvek" as M
participant "CucaDiagramSimplifierActivity" as S
participant "GraphvizImageBuilder" as G
participant "DotStringFactory" as D
participant "layoutGraph seam" as Y
participant "SvekResult" as R
L -> M : getTextBlock(diagram)
M -> S : simplify (ACTIVITY only)
S -> G : nested pass per autarkic group (GroupMakerActivity)
M -> G : buildImage(stringBounder)
G -> G : printGroups / printEntities -> SvekNode, SvekEdge into Bibliotekon
G -> D : createDotString -> DotInputGraph
D -> Y : getSvg: layoutGraph(graph)
Y --> D : DotLayoutResult
D -> D : solve: moveSvek, solveLine, clusters
G --> M : SvekResult
M --> L : TextBlock
L -> R : drawU / calculateDimension
@enduml
```
