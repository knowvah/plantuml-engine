# Data flow: from the vendored tree to the playground

```plantuml
@startuml
title aws v1 include in the playground
actor User
participant "Playground" as PV
participant "stdlibRegistry" as REG
participant "aws.remote.js\n(lazy chunk)" as CHUNK
participant "GitHub Pages\n/stdlib/aws/" as PAGES
participant "renderSync" as RS

User -> PV : source with three aws includes
PV -> REG : resolveResource("aws", key)
REG -> CHUNK : import() on first use
CHUNK --> REG : awsRemote (key to path)
loop once per include
  REG -> PAGES : GET real-case path
  PAGES --> REG : puml bytes, unmodified
end
REG --> PV : filled include store
PV -> RS : render from the store
RS --> User : SVG
@enduml
```
