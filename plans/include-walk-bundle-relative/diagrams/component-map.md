# Component map: what the mission touches

```plantuml
@startuml
title Changed parts are orange
skinparam componentStyle rectangle
component "Playground.vue" as PV
component "playground-render.ts" as PR
component "src/index.ts\nrender, renderPages, renderAll" as IDX
component "include-resolver.ts\nprefetch walk" as WALK #FFD9A0
component "stdlib-content.ts" as SC
component "IncludeExecutor.ts" as EXEC
component "stdlib package\narchimate bundle" as PKG
component "playground-stdlib.spec.ts" as E2E #FFD9A0
component "archimate-includes.test.ts\nand jar oracles" as FIX #FFD9A0

PV --> PR : registry, sequencer
PR --> WALK : prepareIncludeStore
IDX --> WALK : prepareIncludeStore
WALK --> SC : bracketed targets
SC --> PKG : key lookup
IDX --> EXEC : filled store
E2E --> PV : drives
FIX --> IDX : renders
@enduml
```
