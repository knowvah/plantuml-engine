# Component map: what moved

```plantuml
@startuml
package "src/core/svek and src/core/dot" {
  [CucaDiagramFileMakerSvek] as M
  [CucaDiagramSimplifierState] as S
  [GroupMakerState] as G
  [InnerStateAutonom / ConcurrentStates] as I
  [GraphvizImageBuilder] as B
  [DotStringFactory + kermor solve arm] as F
  [SvekEdge + svek-edge-line (clipping, extremities)] as E
  [svek-edge-texts + svek-edge-note-merge (labels, note on link)] as T
  [svek-driver-seams (leafImageOf, minMaxOf)] as Z
  [cluster-kermor-notes (drawKermorNotes)] as N
}
package "src/diagrams/state" {
  [layout.ts] as L
  [state-leaf-image.ts (adapter)] as A
  [state-svek-composite.ts (layoutCompositeThroughCore)] as C
  [state-svek-pass-read.ts (renamePass, drawnClustersOf)] as R
  [state-svek-lines.ts (draws each pass's lines)] as K
  [renderer (clusters, nodes, notes)] as V
  [state-composite-pass and spec builders] as P
}
L --> C : lays out through
C --> M : getTextBlock
M --> S : STATE arm
S --> G : per autarkic group
G --> I : group image
M --> B : root pass
B --> F : builds and solves
B --> Z : asks leafImageOf, minMaxOf
A ..> Z : answers leafImageOf
C ..> Z : answers minMaxOf
C --> P : builds composite specs
C --> R : reads each pass back
V --> K : draws lines
K --> E : SvekEdge draws path, label, arrowheads
K --> N : KERMOR notes
B --> T : edge texts
E --> T : label blocks
@enduml
```
