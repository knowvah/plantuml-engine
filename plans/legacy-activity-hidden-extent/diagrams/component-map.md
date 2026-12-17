# Component map

The mission touches only the `tests` package. The core svek driver is read, never written (D3). `SvekResult#drawAll`
is private (`src/core/svek/SvekResult.ts:201`): the gate reaches it through `calculateDimension` (`:267`, the ink walk)
and `drawU` (`:192`, the render).

```plantuml
@startuml
skinparam componentStyle rectangle
package "src/core/svek (read only)" {
  [SvekResult#calculateDimension and #drawU] as SR
  [SvekResult#drawAll (private)] as DA
  [drawEdges] as DE
}
package "tests (written)" {
  [hidden-note-host.authored.test.ts] as GATE
  [fixtures/hidden-note-host/hnh-lap-*] as FIX
}
[oracle jar (scripts/oracle-render.sh)] as JAR
GATE --> FIX : reads each .puml and .svg
GATE --> SR : renderSync renders through
SR --> DA : respectHidden false (ink walk), true (render)
DA --> DE : draws lines, respectHidden
JAR --> FIX : produced each .svg
@enduml
```
