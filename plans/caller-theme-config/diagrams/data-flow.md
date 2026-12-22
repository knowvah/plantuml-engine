# Data flow

How a caller theme reaches an element after this mission.

```plantuml
@startuml
title ctc data flow
participant "render()" as R
participant "theme-config" as C
participant "BlockUmlBuilder" as B
participant "TContext" as T
participant "engine parse" as P
participant "build-theme" as H
R -> C : options.theme
C --> R : config lines
R -> B : source, config
B -> B : insert after each start line,\nat that line's location
B -> T : block lines
T -> T : run the config,\nthen the document
T --> R : lines, styles, skinparam in order
R -> P : execute declarations in order
P --> R : elements with their style builder
R -> H : preprocessed, unmapped fields only
H --> R : flat theme
@enduml
```
