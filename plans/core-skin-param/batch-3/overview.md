# Batch 3: engines, first half

Each task deletes its engines' files and moves their consumers to `core/skin/SkinParam.js` (D2). Doc comments elsewhere that
name a deleted file wait for T11.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T5](T5-mindmap-wbs.md) | mindmap, wbs | orchestrator | `src/diagrams/{mindmap,wbs}/` | T4 | [x] |
| [T6](T6-ebnf-files.md) | ebnf, regex, listsprite, files | orchestrator | `src/diagrams/{ebnf,regex,files}/`, `src/core/klimt/sprite/` | T5 | [x] |
| [T7](T7-board-chart-packet.md) | board, chart, packetdiag | orchestrator | `src/diagrams/{board,chart,packetdiag}/` | T6 | [x] |
