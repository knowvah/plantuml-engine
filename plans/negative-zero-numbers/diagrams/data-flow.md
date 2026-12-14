# Data flow: one number, from the renderer to the gate

```plantuml
@startuml
participant "SvgGraphics.format\nsvg.ts attrs, fmt" as emitter
participant "formatDecimal" as format
participant "javaFixedN" as fixed
participant "trimZeros\n(changed)" as trim
participant "refusal sweep\n(new check)" as gate

emitter -> format : x = a tiny negative, 3 decimals
format -> fixed : same value
fixed --> format : minus 0.000
format -> trim : minus 0.000
trim -> trim : drop zeros and dot, then\nminus 0 becomes 0
trim --> emitter : 0
emitter -> gate : the rendered SVG
gate -> gate : no minus 0 in a numeric attribute
@enduml
```
