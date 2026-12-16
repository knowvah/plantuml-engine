# Component map

Touched components (bold notes) and what each hands the next.

```plantuml
@startuml
component "src/index.ts\nrenderSync / renderPagesSync\nrender / renderPages" as Index
component "BlockUmlBuilder.ts\nsplitRawBlocks\nreadBlockUmls (new)" as Builder
component "error-diagrams.ts\nnoValidStartSvg (new)\ngetNoValidStartMessage (new)" as Err
component "klimt GraphicStrings\ncreateForError" as GS
component "UgDiagram.ts\nexportTo" as Export
component "renderAll" as All

Index --> Builder : source
Builder --> Index : blocks and unclosedDiagramType
Index --> Err : unclosedDiagramType, when no block
Err --> GS : one message line
GS --> Err : text block, black background
Err --> Export : text block, no margin
Export --> Index : SVG string
All --> Builder : rawBlocksOf, unchanged
note right of All : zero blocks still gives an empty list (D4)
@enduml
```
