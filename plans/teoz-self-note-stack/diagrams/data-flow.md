# Data flow — two right notes on a self message

Upstream's wrapper fold for `A -> A` with two `note right` (`TileBuilder.java:102-121`), and what each wrapper reads.
After T1 the port's `Chain` carries the same three values from step to step.

```plantuml
@startuml
participant "TileBuilder" as tb
participant "CommunicationTileSelf\n(loop)" as loop
participant "SelfNoteRight R1" as r1
participant "SelfNoteRight R2" as r2
tb -> loop : new (msg)
tb -> r1 : new (loop, note 1)
r1 -> loop : getMaxX
loop --> r1 : loopMax
note right of r1 : note 1 starts at loopMax;\ngetMaxX = loopMax + w1;\ngetDrawnMaxX = loopDrawnMax + w1
tb -> r2 : new (R1, note 2)
r2 -> r1 : getMaxX
r1 --> r2 : loopMax + w1
note right of r2 : note 2 starts at loopMax + w1;\ngetMaxX = loopMax + w1 + w2;\nbox margin reads this getMaxX
@enduml
```
