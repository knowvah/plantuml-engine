# Component map

```plantuml
@startuml
component "SpriteSvg" as S
component "SvgNanoParser.ts" as N
component "svg-nanoparser-shapes.ts\n(drawText: changed)" as D #LightYellow
component "SvgSaxParser (unchanged, D4)" as X
component "svg-sprite-text-fill gate (new)" as G #LightYellow
S --> N : nano parser (default)
S --> X : pragma svgparser sax
N --> D : text element
G ..> S : renders six authored rows
@enduml
```
