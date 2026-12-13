# Component map: what moves

```plantuml
@startuml
package "src/core/svek" {
  [CucaDiagramFileMakerSvek] as M
  [GraphvizImageBuilder] as B
  [DotStringFactory] as F
  [cluster-dot-string (ports, together, packed)] as C
  [svek-edge-dot-line (edge-end ports)] as P
  [svek-edge-texts] as T
  [string-with-arrow (new)] as S
  [svek-result-edges] as E
  [svek-driver-seams] as Z
}
package "src/diagrams/description" {
  [layout.ts] as L
  [description-skin-param.ts] as K
  [description-leaf-image.ts (new)] as I
  [description-svek-read.ts (new)] as R
  [description-svek-lines.ts (new)] as N
  [description-node-style.ts (new)] as O
  [renderer (clusters, nodes, notes)] as V
  [description-elk-adapter.ts] as A
}
package "src/core/elk" {
  [CucaDiagramFileMakerElk] as X
}
L --> M : getTextBlock
M --> B
B --> F
F --> C
F --> P
B --> T
T --> S
B --> Z : asks leafImageOf, minMaxOf
I ..> Z : answers leafImageOf
K ..> M : skin param
L --> R : reads the pass back
V --> N : draws lines
N --> E
O ..> L : label entities in the model
A --> X : elk only
A --> I : sizes
@enduml
```
