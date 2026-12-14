# Component map: what the mission touches

```plantuml
@startuml
title Changed parts are orange
skinparam componentStyle rectangle
component "assets/stdlib/aws\n(vendored, read-only)" as SRC
component "package-specs.ts" as SPEC #FFD9A0
component "stdlib-aws\ngenerated/aws.remote.js" as MAN #FFD9A0
component "stdlib-aws\nassets/aws" as ASSETS #FFD9A0
component "stdlib-all index" as ALL #FFD9A0
component "all index" as META
component "docs-site/public/stdlib/aws" as SITE #FFD9A0
component "playground-render.ts" as PLAY #FFD9A0
component "remoteStdlib (src/)" as LIB

SRC --> MAN : build-stdlib-packages
SPEC --> MAN
SRC --> ASSETS : copy-assets.mjs
MAN --> ALL
ALL --> META : export all
ASSETS --> SITE : copy-stdlib-assets.mjs
MAN --> PLAY : lazy import
SITE --> PLAY : fetch per include
PLAY --> LIB
@enduml
```
