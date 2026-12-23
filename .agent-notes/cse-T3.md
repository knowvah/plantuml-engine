## Observation: a class document is scaled by its theme more often than by `scale`
- **Context**: cse-T3, moving the class engine to the core `exportTo`.
- **Finding**: 14 of the 17 inputs that changed carry no `scale` line. `!theme cerulean`, `cyborg`, `aws-orange` and
  `C4_united` set `skinparam dpi`, so a themed class diagram takes the export's scale pass.
- **Impact**: a change to `TextBlockExporter.ts#exportTo` or `coord-shift.ts` moves themed class diagrams; test one.
- **Confidence**: High (snapshot of 12,491 inputs).
