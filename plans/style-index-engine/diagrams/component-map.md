# Component map: `src/core/style/` after the mission

Removed by T13: `StyleStorage`, `StyleSignature`, `StyleSignatureBasic`, `StyleKey`, and the old
`parser/StyleParser`, `Context`, `CssVariables`.

```plantuml
@startuml
title src/core/style after step 1 of #222
package "src/core/style/parser" {
  [RawStyleParser] as RSP
  [RawStyleSheet / RawStyleRule / RawSelector] as RM
  [MergedStyleNode] as MSN
  [PrioritizedValue] as PV
  [StyleParsingException] as SPE
}
package "src/core/style" {
  [LegacyStyleFlattener] as LSF
  [StyleIndex] as SI
  [StyleAtomTrie] as SAT
  [StyleQuery] as SQ
  [StyleQueries] as SQS
  [AtomArray / StyleAtom / LevelConstraint] as AT
  [Style / Value* / Specificity] as ST
  [StyleBuilder] as SB
  [StyleLoader] as SL
}
package "src/core/stereo" {
  [Stereogroup] as SG
}
[style-command.ts] as CMD
[engines: svek images, gantt, mindmap, ...] as ENG
[activity commands] as ACT

RSP --> RM : builds
RM --> MSN : merges into
MSN --> PV : holds
RSP --> SPE : throws
LSF --> MSN : walks
LSF --> ST : emits
SI --> SAT : indexes with
SAT --> AT : keys on
SQ --> AT : wraps
SQS --> SQ : constants of
SB --> SI : holds
SL --> RSP : parses skin with
SL --> SB : loads
CMD --> RSP : parses block with
CMD --> SB : muteStyle
ENG --> SQS : queries with
ENG --> SB : getMergedStyle
ACT --> SG : builds
SG --> RSP : parses inner list with
@enduml
```
