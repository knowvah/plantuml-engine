# Component map (sdc)

Rendered through `scripts/oracle-render.sh` at planning with no error page.

```plantuml
@startuml
title Components touched by sdc
package "src/core/svek (new or extended)" {
  [CucaDiagramFileMakerSvek] as M
  [GraphvizImageBuilder] as G
  [DotStringFactory] as D
  [SvekNode] as N
  [SvekEdge construction] as E
  [Bibliotekon] as B
  [SvekResult] as R
  [GroupMakerActivity] as GM
}
package "src/core/dot (new)" {
  [DotData] as DD
  [CucaDiagramSimplifierActivity] as S
}
package "src/core (unchanged seam)" {
  [graph-layout layoutGraph] as Y
  [graph-layout-svek-read] as RD
  [svek-dot-emit DOT text] as T
}
package "src/diagrams" {
  [activity-legacy] as AL
  [cheneer] as CH
  [state / description / class] as OTHERS
}
AL --> M : lays out through
CH --> M : lays out through
M --> S : simplifies ACTIVITY
S --> GM : one nested pass per group
GM --> G : builds nested image
M --> G : builds image
G --> DD : reads entities and links
G --> B : registers nodes and edges
B --> N : holds
B --> E : holds
G --> D : creates DOT and solves
D --> Y : hands DotInputGraph
D --> RD : reads layout back
T ..> Y : parity gates observe the same graph
G --> R : returns
OTHERS ..> Y : keep own builders until steps 2-4
@enduml
```
