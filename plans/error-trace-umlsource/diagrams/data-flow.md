# Data flow: one refused block (proposed)

```plantuml
@startuml
title A refused block, after this mission
participant "index.ts" as I
participant "BlockUmlBuilder" as B
participant "preprocessor" as P
participant "dispatcher" as D
participant "engine parse" as E
participant "error-diagrams" as X
I -> B : buildBlockUml(raw)
B -> P : preprocessLinesOrError(raw.lines)
P --> B : interior lines, located result list
B --> I : block: located UmlSource lines, traceIndexes
I -> D : resolve(umlSource, cuts)
loop each candidate
  D -> E : parse(source)
  E --> D : refusal with traceIndex
end
D -> D : merge by trace size * 10 + score
D --> I : winning refusal
I -> X : block and refusal
X -> X : list lines 0 to traceIndex
X --> I : error page SVG
@enduml
```
