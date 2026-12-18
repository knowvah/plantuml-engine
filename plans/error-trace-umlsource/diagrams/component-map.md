# Component map: what etu touches (proposed)

Green: created. Yellow: modified.

```plantuml
@startuml
title Components touched by etu
package "src/core" {
  [preprocessor and collector] as P #lightyellow
  [stdlib-sprite-compile] as S #lightyellow
  [uml-source-lines] as U #lightyellow
  [BlockUmlBuilder] as B #lightyellow
  [parse-refusal] as R #lightyellow
  [dispatcher, skin and style cuts] as D #lightyellow
  [error-diagrams] as X #lightyellow
}
[src/index.ts] as I #lightyellow
[src/diagrams engines] as E #lightyellow
package "tests/oracle" {
  [error-trace gate] as G #lightgreen
  [object-colour-refusal gate] as O #lightyellow
}
P --> S : folds sprites
B --> P : preprocesses the block
B --> U : builds the located source
E --> R : refuse with trace index
D --> R : merges by trace size
I --> B : builds blocks
I --> D : resolves the engine
I --> X : draws a block's failure
G --> I : render and renderSync
O --> I : renderSync
@enduml
```
