# Component map

Yellow: changed. The JSON channel runs beside the existing PUML channel through the same stores.

```plantuml
@startuml
component "LoadJson builtin" as L
component "preprocessor env\ngetStdlibJsonResource" as E #LightYellow
component "IncludeStore\ngetJsonResource (optional)" as I #LightYellow
component "stdlibStore / withStdlib\nStdlib.getJsonResource lookup" as S #LightYellow
component "BackedIncludeStore" as B #LightYellow
component "prefetch walk\nload_json literal scan" as W #LightYellow
component "StdlibRegistry" as R
component "RemoteBundle\nasBundleData with json" as M #LightYellow
component "BundleData json channel" as D #LightYellow
component "assets reader\nreadBundleJson" as A #LightYellow
component "package emitters" as P #LightYellow
L --> E : bracket path
E --> I : fullname
I --> S : sync host store
I --> B : after render() prefetch
B --> S : base first, then recorded bundles
W --> R : resolve alias chain
W --> B : record bundles
R --> M : remote bundle
S --> D : reads json map
A --> D : fills from assets/stdlib
P --> D : emits into generated packages
@enduml
```
