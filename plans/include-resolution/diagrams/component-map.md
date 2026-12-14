# Component map

```plantuml
@startuml
package "src/core/nio" {
  [PathSystem.ts\nand NFolder classes] as P #LightGreen
}
package "src/core/tim" {
  [IncludeExecutor.ts] as I #LightYellow
  [DiagramExtractor.ts] as X #LightYellow
  [UncommentReadLine.ts] as U #LightGreen
  [StartUtils.ts] as S #LightYellow
  [ThemeExecutor.ts] as TE #LightYellow
  [EaterTheme.ts] as ET #LightYellow
  [TContext.ts] as T #LightYellow
  [IncludeStore.ts] as ST
}
package "src/core" {
  [include-resolver.ts] as R #LightYellow
  [include-prefetch-walk.ts] as W #LightGreen
  [include-targets.ts] as G #LightYellow
  [backed-include-store.ts] as B
}
T --> I
T --> TE
TE --> ET
I --> P
ET --> P
P --> ST
I --> X
I --> U
U --> S
R --> W
W --> G
W --> P
W --> B
legend
  green: created
  yellow: modified
  plain: read only
endlegend
@enduml
```
