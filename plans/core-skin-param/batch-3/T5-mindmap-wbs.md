# T5: mindmap and wbs

**Context.** D1 to D3. The simplest two, and two of the issue's six probes.

**Writes:** delete `src/diagrams/mindmap/mindmap-skin-param.ts` and `src/diagrams/wbs/wbs-skin-param.ts`. Move the imports of
`MindMapDiagram.ts`, `MindMapDiagramFactory.ts`, `WBSDiagram.ts`, `WBSDiagramFactory.ts`, and of the ten wbs test files,
`tests/unit/core/svg-dimension-style-skin-param.test.ts`, `tests/unit/chart/chart-skin-param.test.ts`,
`tests/unit/gantt/gantt-skin-param.test.ts` and `tests/unit/sequence/sequence-legacy-params.test.ts` that name either file.

**Read:** [../members.md](../members.md); both files whole; `src/diagrams/mindmap/MindMap.ts:23` (the `MindMapSkinParam` interface stays);
`tests/unit/wbs/wbs-skin-param.test.ts:100-116` (throws to rewrite).

**Interface in:** core `SkinParam`, `SkinParamSource` (T2 to T4).

## Acceptance
- Given `sprite-mindmap`, `sprite-wbs`, `guillemet-mindmap` and `guillemet-wbs`, then 0 diffs, in `ZERO`.
- Given `<:smile:>` in a mindmap node without an emoji store, then the platform glyph is drawn, as `DIVERGENCES.md` says.
- Given the snapshot, then each `DIFF` is a journaled member of [../members.md](../members.md), and none is `AWAY`.

Observability: N/A. Rollback: Reversible.
