# Component map: what moves

```plantuml
@startuml
package "src/core/svek" {
  [CucaDiagramFileMakerSvek] as M
  [GraphvizImageBuilder] as B
  [Kal, LineOfSegments (new)] as K
  [RoleLabels, svek-edge-texts] as T
  [EntityImageProtected (new)] as N
  [ClusterHeader] as H
  [SvekEdge, svek-result-edges] as E
  [svek-driver-seams] as Z
}
package "src/diagrams/class" {
  [layout.ts] as L
  [class-svek-pass.ts (new)] as P
  [class-leaf-image.ts (new)] as I
  [class-svek-read.ts (new)] as R
  [class-svek-lines.ts (new)] as S
  [renderer (clusters, leaves, notes)] as V
  [class-elk-adapter.ts] as A
}
package "src/core/elk" {
  [CucaDiagramFileMakerElk] as X
}
L --> P : one pass per page
P --> M : getTextBlock
M --> B : buildImage
B --> T : room for roles
B --> H : cluster titles
B --> N : wraps inherited leaves
B --> Z : asks leafImageOf, minMaxOf
I ..> Z : answers leafImageOf
P ..> Z : answers minMaxOf
P --> R : reads the pass back
V --> S : draws lines
S --> E : drawEdges
E --> K : draws and moves boxes
A --> X : elk only
A --> I : sizes
@enduml
```
