# Data flow: a line that holds only an unknown sprite

Today the engine's own wrapper has no `isDrawable`, so the sheet keeps the atom and the line has no height.

```plantuml
@startuml
participant "engine" as E
participant "core SkinParam" as P
participant "CreoleParser" as C
participant "SheetBlock1" as B
participant "lazyAtomOps" as L
participant "chromeAtomOps" as A

E -> P : sheet(font, alignment, mode)
P -> C : new, with the atom ops (cached per key)
C --> E : sheet
E -> B : calculateDimension
B -> L : isDrawable(atom)
L -> A : created on first use
A --> L : false, no such sprite
L --> B : false
B -> B : empty stripe becomes one space
B --> E : the height of one blank line
@enduml
```
