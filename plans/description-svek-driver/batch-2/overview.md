# Batch 2: what core lacks

Each task ports one group of gaps ([../gaps.md](../gaps.md)) into core, driven by unit tests that feed the core driver
directly. Description still lays itself out, so the five-engine snapshot must stay at 0 diffs.

| ID | Description | Agent | Writes | Depends On | Done |
|---|---|---|---|---|---|
| [T3](T3-edge-ports.md) | Edge-end ports as seam attributes (`:h`, `:P`, map rows) | orchestrator or `typescript-pro` | `src/core/svek/{svek-edge-dot-line,svek-edge-line,Bibliotekon}.ts` | T2 | [x] |
| [T4](T4-cluster-ports.md) | Clusters holding `portin`/`portout`, and the port node's table | same | `src/core/svek/{cluster-dot-string,SvekNode,svek-edge-line}.ts` | T3 | [x] |
| [T5](T5-together-packed.md) | `together`, packed groups, DOMAIN/REQUIREMENT groups | same | `src/core/svek/{cluster-dot-string,DotStringFactory,GraphvizImageBuilder,SvekNode}.ts` | T4 | [x] |
| [T6](T6-magic-arrows.md) | `StringWithArrow`; the label wrap's style builder | same | `src/core/svek/{string-with-arrow,svek-edge-texts}.ts` | T2 | [x] |
| [T7](T7-degenerate-seam.md) | `leafImageOf` on the degenerate leaf; phantom groups reachable | same | `src/core/svek/GraphvizImageBuilder.ts`, `src/core/cucadiagram/CucaDiagramBase.ts` | T5 | [x] |

T3 to T7 run one at a time: they share files. Close: the task contract's batch close, survey included.
