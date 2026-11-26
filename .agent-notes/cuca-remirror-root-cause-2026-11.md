## Observation: class, description and state bypass the core cuca model
- **Context**: Root-cause analysis of the 85 open issues on 2026-11-26 (user asked why issues kept opening).
- **Finding**: `src/core/` holds faithful ports of upstream's shared cuca layer (`cucadiagram/CucaDiagram`, `abel/Entity`, `cucadiagram/HideOrShow`, `plasma/Plasma`, `svek/GeneralImageBuilder`, `svek/SvekEdge`, `svek/ClusterHeader`, `svek/image/TextBlockCucaJSon`). Only activity-legacy and cheneer import them; class, description and state keep their own AST, name resolution, hide fold, edge-label pipeline (three of them), cluster titles and JSON sizing. `GraphvizImageBuilder`, `CucaDiagramFileMakerSvek`, `DotStringFactory`, `SvekNode`, `PSystemCommandFactory`, `StyleIndex`, `StyleQueries` and `Stereogroup` have no core port at all; five engines each carry their own graphviz builder.
- **Impact**: One upstream mechanism becomes one issue per engine; a mission fixing one copy files the others (40 of the open issues were mission residuals). User ruling 2026-11-26: re-mirror per upstream layer (umbrellas #222, #299-#305). Before patching any class/description/state behaviour, check whether `src/core/` already ports the upstream class and route through it. `tests/architecture/cuca-forks.test.ts` pins the 267 current engine-local forks and lets the list only shrink.
- **Confidence**: High (import counts from `src/diagrams`, upstream `SvekEdge.java:286-300` read).

## Observation: class, description and state parsers are mostly hand regexes
- **Context**: Same analysis.
- **Finding**: Class has 123 hand-written regex literals against 8 files on the ported `src/core/regex` + `src/core/command` layer; description 75 against 17; state 30 against 1. Over-acceptance (`#284`, `#285`, `#291`, `#295`) and wrong error lines (`#286`) follow from losing `PSystemCommandFactory`'s rules.
- **Impact**: Umbrella #300 ports the commands and `PSystemCommandFactory` into core.
- **Confidence**: High for the counts; per-issue attribution Medium.
