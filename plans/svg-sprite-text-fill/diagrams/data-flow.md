# Data flow: a sprite `<text>` fill

```plantuml
@startuml
participant "SvgNanoParser.drawU" as P
participant "drawText\n(svg-nanoparser-shapes.ts)" as T
participant "getFillString" as F
participant "getColorOrWhite" as C
P -> T : text element, group stack
T -> F : text, style, each group
F --> T : fill string, or undefined
alt fill string present
  T -> C : the fill string
  C --> T : parsed colour, or WHITE if unparsable
else no fill anywhere (this mission)
  T -> T : BLACK, as SvgNanoParser.java:310
end
T -> T : UText with that font colour
@enduml
```
